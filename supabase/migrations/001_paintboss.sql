create extension if not exists pgcrypto;

create type public.user_role as enum ('owner','painter');
create type public.job_status as enum ('scheduled','en_route','started','paused','completed','cancelled');
create type public.photo_type as enum ('before','after','progress');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role public.user_role not null default 'painter',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text,
  customer_address text not null,
  latitude double precision not null,
  longitude double precision not null,
  geofence_radius integer not null default 100 check (geofence_radius between 20 and 1000),
  status public.job_status not null default 'scheduled',
  scheduled_date date not null,
  scheduled_start_time time,
  notes text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.job_assignments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  painter_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique(job_id,painter_id)
);

create table public.time_logs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  painter_id uuid not null references public.profiles(id) on delete cascade,
  clock_in timestamptz,
  clock_out timestamptz,
  total_minutes integer not null default 0,
  check_in_latitude double precision,
  check_in_longitude double precision,
  check_in_distance integer,
  check_out_latitude double precision,
  check_out_longitude double precision,
  check_out_distance integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index one_open_time_log_per_painter on public.time_logs(painter_id) where clock_out is null;

create table public.break_logs (
  id uuid primary key default gen_random_uuid(),
  time_log_id uuid not null references public.time_logs(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  total_minutes integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index one_open_break_per_log on public.break_logs(time_log_id) where ended_at is null;

create table public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  painter_id uuid not null references public.profiles(id),
  photo_type public.photo_type not null,
  storage_path text not null unique,
  public_url text,
  latitude double precision,
  longitude double precision,
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.job_status_history (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  changed_by uuid not null references public.profiles(id),
  previous_status public.job_status,
  new_status public.job_status not null,
  latitude double precision,
  longitude double precision,
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='owner' and is_active) $$;

create or replace function public.is_assigned(p_job_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.job_assignments where job_id=p_job_id and painter_id=auth.uid()) $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger jobs_updated before update on public.jobs for each row execute function public.set_updated_at();
create trigger time_logs_updated before update on public.time_logs for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.profiles(id,full_name,email,role)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1)),new.email,'painter')
  on conflict(id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.record_job_status()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if old.status is distinct from new.status then
    insert into public.job_status_history(job_id,changed_by,previous_status,new_status)
    values(new.id,auth.uid(),old.status,new.status);
  end if;
  return new;
end $$;
create trigger job_status_audit after update of status on public.jobs for each row execute function public.record_job_status();

create or replace function public.transition_job(p_job_id uuid,p_new_status public.job_status,p_latitude double precision default null,p_longitude double precision default null)
returns void language plpgsql security definer set search_path=public
as $$
declare current_status public.job_status;
begin
  if not public.is_assigned(p_job_id) and not public.is_owner() then raise exception 'غير مصرح'; end if;
  select status into current_status from public.jobs where id=p_job_id for update;
  if p_new_status='en_route' and current_status<>'scheduled' then raise exception 'انتقال حالة غير صالح'; end if;
  update public.jobs set status=p_new_status where id=p_job_id;
  update public.job_status_history set latitude=p_latitude,longitude=p_longitude
    where id=(select id from public.job_status_history where job_id=p_job_id order by created_at desc limit 1);
end $$;

create or replace function public.start_job(p_job_id uuid,p_latitude double precision,p_longitude double precision,p_distance integer)
returns void language plpgsql security definer set search_path=public
as $$
declare radius integer; current_status public.job_status;
begin
  if not public.is_assigned(p_job_id) then raise exception 'هذه المهمة غير مسندة إليك'; end if;
  select geofence_radius,status into radius,current_status from public.jobs where id=p_job_id for update;
  if current_status not in ('scheduled','en_route') then raise exception 'لا يمكن بدء المهمة في حالتها الحالية'; end if;
  if p_distance>radius then raise exception 'أنت خارج نطاق موقع العمل'; end if;
  if not exists(select 1 from public.job_photos where job_id=p_job_id and painter_id=auth.uid() and photo_type='before') then raise exception 'صورة قبل العمل مطلوبة'; end if;
  insert into public.time_logs(job_id,painter_id,clock_in,check_in_latitude,check_in_longitude,check_in_distance)
  values(p_job_id,auth.uid(),now(),p_latitude,p_longitude,p_distance);
  update public.jobs set status='started' where id=p_job_id;
end $$;

create or replace function public.pause_job(p_job_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
declare log_id uuid;
begin
  if not public.is_assigned(p_job_id) then raise exception 'غير مصرح'; end if;
  select id into log_id from public.time_logs where job_id=p_job_id and painter_id=auth.uid() and clock_out is null for update;
  if log_id is null then raise exception 'لا يوجد تسجيل وقت نشط'; end if;
  insert into public.break_logs(time_log_id) values(log_id);
  update public.jobs set status='paused' where id=p_job_id;
end $$;

create or replace function public.resume_job(p_job_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
declare log_id uuid;
begin
  if not public.is_assigned(p_job_id) then raise exception 'غير مصرح'; end if;
  select id into log_id from public.time_logs where job_id=p_job_id and painter_id=auth.uid() and clock_out is null for update;
  update public.break_logs set ended_at=now(),total_minutes=greatest(0,floor(extract(epoch from(now()-started_at))/60)::int)
    where time_log_id=log_id and ended_at is null;
  update public.jobs set status='started' where id=p_job_id;
end $$;

create or replace function public.complete_job(p_job_id uuid,p_latitude double precision,p_longitude double precision,p_distance integer)
returns void language plpgsql security definer set search_path=public
as $$
declare log_record public.time_logs%rowtype; breaks integer;
begin
  if not public.is_assigned(p_job_id) then raise exception 'غير مصرح'; end if;
  if not exists(select 1 from public.job_photos where job_id=p_job_id and painter_id=auth.uid() and photo_type='after') then raise exception 'صورة بعد العمل مطلوبة'; end if;
  select * into log_record from public.time_logs where job_id=p_job_id and painter_id=auth.uid() and clock_out is null for update;
  if log_record.id is null then raise exception 'لا يوجد تسجيل وقت نشط'; end if;
  update public.break_logs set ended_at=now(),total_minutes=greatest(0,floor(extract(epoch from(now()-started_at))/60)::int)
    where time_log_id=log_record.id and ended_at is null;
  select coalesce(sum(total_minutes),0) into breaks from public.break_logs where time_log_id=log_record.id;
  update public.time_logs set clock_out=now(),check_out_latitude=p_latitude,check_out_longitude=p_longitude,
    check_out_distance=p_distance,total_minutes=greatest(0,floor(extract(epoch from(now()-clock_in))/60)::int-breaks)
    where id=log_record.id;
  update public.jobs set status='completed' where id=p_job_id;
end $$;

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.job_assignments enable row level security;
alter table public.time_logs enable row level security;
alter table public.break_logs enable row level security;
alter table public.job_photos enable row level security;
alter table public.job_status_history enable row level security;

create policy "owners read profiles" on public.profiles for select using(public.is_owner());
create policy "user reads own profile" on public.profiles for select using(id=auth.uid());
create policy "owners update profiles" on public.profiles for update using(public.is_owner()) with check(public.is_owner());

create policy "owners manage jobs" on public.jobs for all using(public.is_owner()) with check(public.is_owner());
create policy "painters read assigned jobs" on public.jobs for select using(public.is_assigned(id));

create policy "owners manage assignments" on public.job_assignments for all using(public.is_owner()) with check(public.is_owner());
create policy "painters read own assignments" on public.job_assignments for select using(painter_id=auth.uid());

create policy "owners read time logs" on public.time_logs for select using(public.is_owner());
create policy "painters read own time logs" on public.time_logs for select using(painter_id=auth.uid());

create policy "owners read breaks" on public.break_logs for select using(public.is_owner());
create policy "painters read own breaks" on public.break_logs for select using(exists(select 1 from public.time_logs t where t.id=time_log_id and t.painter_id=auth.uid()));

create policy "owners read photos" on public.job_photos for select using(public.is_owner());
create policy "painters read assigned photos" on public.job_photos for select using(public.is_assigned(job_id));
create policy "painters add own photos" on public.job_photos for insert with check(painter_id=auth.uid() and public.is_assigned(job_id));
create policy "owners delete photos" on public.job_photos for delete using(public.is_owner());

create policy "owners read history" on public.job_status_history for select using(public.is_owner());
create policy "painters read assigned history" on public.job_status_history for select using(public.is_assigned(job_id));

grant execute on function public.transition_job(uuid,public.job_status,double precision,double precision) to authenticated;
grant execute on function public.start_job(uuid,double precision,double precision,integer) to authenticated;
grant execute on function public.pause_job(uuid) to authenticated;
grant execute on function public.resume_job(uuid) to authenticated;
grant execute on function public.complete_job(uuid,double precision,double precision,integer) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('job-photos','job-photos',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy "assigned painters upload job photos" on storage.objects for insert to authenticated
with check(bucket_id='job-photos' and (storage.foldername(name))[1]='jobs'
  and (storage.foldername(name))[3]=auth.uid()::text
  and public.is_assigned(((storage.foldername(name))[2])::uuid));
create policy "owners view all stored photos" on storage.objects for select to authenticated
using(bucket_id='job-photos' and public.is_owner());
create policy "painters view assigned stored photos" on storage.objects for select to authenticated
using(bucket_id='job-photos' and public.is_assigned(((storage.foldername(name))[2])::uuid));
create policy "owners delete stored photos" on storage.objects for delete to authenticated
using(bucket_id='job-photos' and public.is_owner());
