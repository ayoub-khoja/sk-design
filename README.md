# SK Design — Site vitrine & espace admin

Site Next.js de **SK Design** (impression & publicité, Tunisie) avec un espace
d'administration pour gérer les réalisations, la vidéo d'accueil, les logos
partenaires, les avis clients et les codes QR.

## Codes QR dynamiques

Chaque code QR contient une adresse permanente `https://www.skdesign.tn/q/<code>`
(le `<code>` est définitif). La route `src/app/q/[code]` redirige vers la
destination choisie dans `/admin/qr`, modifiable à tout moment sans réimprimer.
Code inconnu, désactivé ou base injoignable → page d'accueil (jamais d'erreur).

## Stack

- **Next.js 16** (App Router) + TypeScript, **Tailwind CSS 4**, Framer Motion
- **MongoDB Atlas** : réalisations, catégories, compte admin et photos (GridFS)
- Photos compressées automatiquement en WebP (sharp)

## Démarrer

```bash
npm install
npm run dev
```

Site : <http://localhost:3000> — Admin : <http://localhost:3000/admin>

La configuration de la base (fichier `.env.local`, import du catalogue) est
expliquée dans [docs/mongodb.md](docs/mongodb.md). Sans base configurée, le site
affiche le catalogue par défaut de `src/constants/services.ts`.

## Structure

```
src/
  app/(site)/        pages publiques : accueil, réalisations, pages légales
  app/admin/         espace admin (connexion, réalisations, catégories, compte)
  app/media/[id]/    photos et vidéos servies depuis MongoDB (requêtes Range)
  app/q/[code]/      redirection permanente des codes QR
  components/        sections, mise en page, UI, admin
  constants/         textes, catégories, catalogue par défaut, photos
  lib/               accès aux données, MongoDB, session
scripts/seed.mjs     import du catalogue et des photos dans MongoDB
public/realisations/ photos d'origine du catalogue par défaut
```

## Scripts

- `npm run dev` — développement
- `npm run build` / `npm run start` — production
- `npm run lint` — vérification du code
- `node --env-file=.env.local scripts/seed.mjs` — importer / synchroniser le catalogue
