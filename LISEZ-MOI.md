# Site FI HVAC

Site statique en français, en anglais et en arabe, fait avec Astro. Une version d'essai est sur GitHub Pages ; le vrai domaine n'est pas encore branché.

## Voir le site sur l'ordinateur

```powershell
npm install
npm run dev
```

Puis ouvrir http://localhost:4321/fr/

## Où modifier quoi

| Pour changer | Fichier |
|---|---|
| Téléphone, adresse, e-mail, WhatsApp, hébergeur, directeur de la publication | `src/config/site.json` |
| Puissances, cotes, brides, poids, courbes | `src/data/products.ts` |
| Textes français | `src/i18n/fr.ts` |
| Textes arabes | `src/i18n/ar.ts` |
| Photos d'origine | `assets-source/`, puis `npm run images` |

Un champ à `null` dans `site.json` reste masqué (WhatsApp, catalogue).

Pour publier un catalogue corrigé : placer le PDF dans `public/telechargements/`, puis indiquer son adresse dans `catalogue`, par exemple `"fr": "/telechargements/catalogue-fr.pdf"`.

## Après une modification

```powershell
npm run pdf
npm run build
npm run check:site
```

1. `pdf` refait les 15 fiches PDF (Chrome ou Edge nécessaire).
2. `build` crée le site complet dans `dist/`.
3. `check:site` contrôle les liens, les débordements, les erreurs et les mentions interdites.

`npm run relecture` refait `relecture-arabe.md`, les textes français et arabes côte à côte.

## Comment le site est construit

| Élément | Fichier |
|---|---|
| Présentation à l'entrée du site | `src/components/Entree.astro` |
| Traversée des séries sur l'accueil | `src/components/Crossing.astro`, `src/scripts/crossing.ts` |
| Une seule flamme, de la maison à l'usine | `src/components/Flamme.astro`, `src/scripts/foyer.ts` (flamme et défilement), `src/scripts/batiments.ts` (dessins) |
| Règle de puissance | `src/components/Ruler.astro`, `src/scripts/ruler.ts` |
| Quatre lumières de la page Société | `src/components/Reach.astro` |
| Horizon bleu, blanc, rouge | `src/components/Horizon.astro` |
| Brûleurs dans l'ombre de l'accueil | `node scripts/images.mjs nuit` |
| Page Produits | `src/pages/[lang]/produits/index.astro`, `src/components/BurnerCard.astro` |
| Fiche d'un brûleur, avec ses capacités | `src/components/Sheet.astro`, `src/scripts/sheet.ts` |
| Page noire Nouveautés | `src/pages/[lang]/nouveautes.astro`, `src/scripts/nuit.ts`, `src/scripts/flamme.ts` (dessin), `src/styles/nuit.css` |
| Textes des trois langues | `src/i18n/fr.ts`, `en.ts`, `ar.ts` |
| Fiches PDF | `src/pages/fiche/[lang]/[slug].astro`, puis `npm run pdf` |
| Anciennes adresses | `src/components/Moved.astro`, `public/.htaccess` |
| Mouvements partagés, sans bibliothèque externe | `src/scripts/motion.ts` |

`node scripts/inventaire.mjs --comparer` vérifie qu'aucune information n'a disparu par rapport à `controle/inventaire.json`.

## Version d'essai à partager

https://laadjalbeker-a11y.github.io/fi-hvac-site/ (GitHub Pages, branche `gh-pages`). Elle se prépare avec `npm run build` puis `node scripts/apercu.mjs`. Les formulaires n'y envoient pas d'e-mail.

## Mettre en ligne (hébergement cPanel avec PHP)

1. Compléter `directeurPublication` et `hebergeur` dans `src/config/site.json`, puis refaire `npm run build`.
2. Dans cPanel, créer l'adresse `site@france-hvac.com` : elle sert d'expéditeur aux formulaires.
3. Vérifier dans cPanel, rubrique « Email Deliverability », que SPF et DKIM sont valides. Sinon les demandes peuvent arriver dans les indésirables.
4. Envoyer tout le contenu de `dist/` dans `public_html/`, y compris le fichier caché `.htaccess`.
5. Activer le certificat HTTPS.
6. Envoyer une vraie demande depuis chacun des trois formulaires et vérifier qu'elle arrive à `bs@france-hvac.com`.

Les formulaires passent par `public/api/envoi.php`. Sur l'ordinateur, sans PHP, ils affichent « La demande n'est pas partie » : c'est normal. Le message de succès n'apparaît que si le serveur confirme l'envoi.
