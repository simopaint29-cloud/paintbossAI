# PaintBoss — Next.js + Supabase + Vercel

Application arabe RTL pour gérer des projets de peinture, les équipes, le
pointage GPS, les pauses, les photos avant/après et les feuilles de temps.

## 1. Prérequis

- Node.js 22+
- un compte GitHub
- un projet Supabase
- un compte Vercel

## 2. Installation locale

```bash
npm install
cp .env.example .env.local
npm run dev
```

Complétez `.env.local` avec les valeurs du panneau **Connect** de Supabase.
La clé `SUPABASE_SERVICE_ROLE_KEY` reste strictement côté serveur.

## 3. Préparer Supabase

1. Créez un projet sur https://supabase.com.
2. Ouvrez **SQL Editor**.
3. Copiez et exécutez `supabase/migrations/001_paintboss.sql`.
4. Dans **Authentication > Users**, créez votre premier utilisateur.
5. Copiez son UUID.
6. Exécutez dans SQL Editor :

```sql
update public.profiles
set role='owner', full_name='Nom du propriétaire'
where id='UUID_UTILISATEUR';
```

La migration crée aussi le bucket privé `job-photos`, ses restrictions et les
politiques RLS.

## 4. Variables d’environnement

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
SUPABASE_SERVICE_ROLE_KEY=xxxx
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Ne committez jamais `.env.local`.

## 5. Déployer avec GitHub et Vercel

```bash
git init
git add .
git commit -m "Initial PaintBoss"
git branch -M main
git remote add origin https://github.com/VOTRE_COMPTE/paintboss.git
git push -u origin main
```

Dans Vercel :

1. **Add New > Project**
2. Importez `paintboss`
3. Framework : **Next.js**
4. Ajoutez les quatre variables d’environnement
5. Cliquez sur **Deploy**

Après le déploiement, remplacez `NEXT_PUBLIC_APP_URL` par l’URL Vercel et
ajoutez dans Supabase **Authentication > URL Configuration** :

```text
Site URL: https://votre-projet.vercel.app
Redirect URL: https://votre-projet.vercel.app/**
```

## Fonctions incluses

- authentification Supabase SSR ;
- routage selon le rôle `owner` ou `painter` ;
- dashboard propriétaire ;
- création des projets et affectation ;
- création sécurisée des comptes peintres ;
- pointage GPS avec contrôle du rayon ;
- photos avant/après dans un bucket privé ;
- pause, reprise et calcul du temps net ;
- galerie avec URL signée ;
- feuilles de temps ;
- RLS et fonctions PostgreSQL atomiques.
