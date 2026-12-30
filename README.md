# Les jeux du Nouvel An

Deux jeux sur un seul site. La page d'accueil (http://localhost:3000) demande auquel on joue :

| Jeu | Adresse | Dossier |
| --- | --- | --- |
| **Qui est le… ?** : on vote pour la personne la plus… | `/qui-est-le` | `app/` (cette notice) |
| **C'est qui ?** : une photo en gros pixels, un buzzer par téléphone | `/cest-qui` | `app/cest-qui/` ([sa notice](app/cest-qui/README.md)) |

Ils partagent le style, les images et l'inscription (photo ou émoji), mais ni les parties, ni les codes, ni les joueurs :
on s'inscrit une fois par jeu, en scannant son QR code.

## Qui est le… ?

Une présentation à l'écran, une question par slide (« Qui est le plus susceptible de… ? »). Chacun scanne le QR code,
entre son prénom (avec une photo ou un émoji, si on veut) et vote depuis son téléphone, sans compte. Le résultat arrive sur la slide suivante, avec une blague.

## Le soir même

1. Sur l'ordinateur branché à la télé : `npm run build` une fois, puis `npm start`.
2. Ouvrir http://localhost:3000, choisir « Qui est le… ? » et cliquer sur « Lancer la soirée ».
3. Tout le monde scanne le QR code. Les téléphones doivent être **sur le même Wi-Fi** que l'ordinateur.

Windows bloque par défaut les téléphones. Au premier lancement, s'il demande si Node.js peut utiliser le réseau, cocher aussi
**Réseaux publics** et autoriser. S'il ne demande rien, ouvrir le port à la main, dans PowerShell lancé en administrateur :

```powershell
New-NetFirewallRule -DisplayName "Jeu Nouvel An" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
# Après la soirée :
Remove-NetFirewallRule -DisplayName "Jeu Nouvel An"
```

À tester avant la fête avec un vrai téléphone. Le Wi-Fi « invité » de certaines box isole les appareils entre eux : utiliser le Wi-Fi normal.

| Touche | Action |
| --- | --- |
| → ↓ Espace Entrée Page↓ | Slide suivante (une télécommande de présentation marche aussi) |
| ← ↑ Page↑ | Slide précédente ; revenir sur une question rouvre son vote |
| F | Plein écran |

La croix à côté d'un prénom, sur la première slide, retire la personne de la partie.
En local, les votes sont dans la mémoire du serveur : **ne pas couper `npm start` pendant la soirée**.
Recharger une page (écran ou téléphone) ne perd rien.

## Personnaliser

| Fichier | Contenu |
| --- | --- |
| `app/data/questions.ts` | Les questions, le prix décerné au palmarès et les blagues (`{nom}` = le ou les prénoms élus, `{dort\|dorment}` = singulier ou pluriel) |
| `app/data/remarks.ts` | Les commentaires communs : égalité, unanimité, aucun vote, vote pour soi, une voix d'écart |
| `app/data/emojis.ts` | Les treize émojis proposés à l'inscription ; le « + » ouvre tous les autres (`palette.ts`) |
| `app/data/site.ts` | Nom du jeu et mot de la fin |
| `app/globals.css` | Le style : encres, polices, tailles de texte |
| `app/data/collages.ts` | Les images de chaque question et leurs légendes, la couleur du fond, la mise en page et l'image du résultat |
| `app/data/formes.ts` | Les mises en page du côté images : affiche, photomaton, téléphone, mosaïque, totem… |
| `app/data/credits.ts` | La provenance des images (page `/credits`) |

Ajouter une image : la mettre en `.webp` dans `public/scrap/` puis noter sa largeur et sa hauteur dans `app/data/scrap-sizes.json`.
Pour un GIF, le convertir en `.webp` animé, ajouter une version fixe `nom-fixe.webp` et un `1` en troisième valeur.
Les papiers et les scotchs sont libres de droits ; les mèmes appartiennent à leurs auteurs :
garder le dépôt et le site privés, pour une soirée entre amis.

Après une modification, relancer `npm run build` puis `npm start`.

## Mettre en ligne (Vercel)

Utile si les invités ne sont pas tous sur le même Wi-Fi. Vercel répartit les requêtes entre plusieurs serveurs :
il faut une base Redis commune. Dans le projet Vercel, *Storage* → *Upstash for Redis* (offre gratuite), qui remplit
`KV_REST_API_URL` et `KV_REST_API_TOKEN`. Sans elles, le site en ligne refuse de lancer une soirée.
Relancer un déploiement après avoir ajouté la base.

Pour garder aussi **les photos et les vidéos de « C'est qui ? » en ligne**, et les retrouver sur n'importe quel ordinateur :

1. *Storage* → *Create Storage* → *Blob*, accès **Private**, relié au projet ;
2. *Settings* → *Environment Variables* → ajouter `ALBUM_PASSWORD`, un mot de passe à choisir ;
3. relancer un déploiement, ouvrir `/cest-qui/photos` et donner le mot de passe.

L'offre gratuite comprend 1 Go de fichiers et 10 Go de téléchargements par mois ; au-delà, Vercel bloque le stockage pendant 30 jours.
Le jeu refuse donc les vidéos quand l'album atteint 900 Mo.

`vercel.json` impose deux réglages :

- **Next.js** : sur « Other », Vercel ne publie que le dossier `public`, et toutes les pages répondent 404 ;
- **Fluid compute** : les téléphones d'une même soirée partagent un serveur, et sont prévenus sans passer par la base.

Le site et la base doivent rester dans la même région, car chaque vote fait deux allers-retours entre eux. Les deux sont à Washington (`iad1`).
Pour gagner encore un peu : une base en Europe, et `"regions": ["cdg1"]` dans `vercel.json`.

## Stack

La même que Portfolio Gris : **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript** strict,
**Tailwind CSS v4** (jetons dans `app/globals.css`), **framer-motion**, polices Fontsource, **Jest 30** + Testing Library,
**ESLint 9**, **Docker**. En plus : `qrcode` pour le QR code.

```bash
npm install
npm run dev        # http://localhost:3000, ouvert aussi aux téléphones du Wi-Fi
npm test
npm run lint
npm run typecheck
```

## Structure

```
app/
├── page.tsx                  # Accueil du site : choisir un jeu
├── cest-qui/                 # Tout le jeu « C'est qui ? » : pages, api, components, data, lib, types
├── qui-est-le/               # Accueil de « Qui est le… ? » : lancer une soirée
├── presentation/[code]/      # L'écran du salon
├── jouer/[code]/             # Le téléphone (page ouverte par le QR code)
├── credits/                  # D'où viennent les images
├── api/salles/               # Créer, lire, changer de slide, rejoindre, voter
├── components/
│   ├── presentation/         # Presentation (clavier, transitions), Controls
│   ├── slides/               # SlideLayout, LobbySlide, QuestionSlide, ResultSlide, WinnerNames, FinalSlide
│   ├── jouer/                # PhoneGame, JoinForm, AvatarPicker (photo ou émoji), VotePanel
│   ├── accueil/              # CreateRoom
│   ├── scrap/                # Scrap : feuille déchirée, polaroids, grille d'images
│   └── ui/                   # Avatar, Button, QrCode
├── data/                     # Contenu à modifier
├── lib/                      # room (règles du jeu), store (mémoire ou Redis), watch (prévient les appareils), deck, tally, remarks, useRoom…
└── types/
__tests__/
```

## Comment ça marche

- Une présentation est une suite de slides numérotées : QR code, question 1, résultat 1, question 2… palmarès. Le serveur
  ne retient que le numéro en cours ; chaque appareil laisse une requête ouverte, et le serveur y répond
  dès que quelque chose change (`lib/watch.ts` et `lib/useRoom.ts`).
- Pendant le vote, le serveur n'envoie que le nombre de votants : personne ne peut voir la tendance.
- Personne ne voit qui a voté pour qui, pas même l'écran.
- Les photos sont réduites en carrés de 320 px sur le téléphone (`lib/photo.ts`), sans le lieu de la prise de vue, puis rangées
  à part de la soirée : les appareils ne les chargent qu'une fois.
- Une soirée s'efface toute seule au bout de 24 heures, photos comprises. Retirer quelqu'un efface sa photo tout de suite.
