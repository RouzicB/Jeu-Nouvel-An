# C'est qui ? — le jeu des photos en gros pixels

Une photo s'affiche à l'écran en énormes carrés, puis devient nette petit à petit. Chacun scanne le QR code, entre son prénom,
et son téléphone devient un buzzer. Le premier qui buzze bloque tous les autres et donne sa réponse à voix haute.
Juste : un point. Faux : la photo reprend et les autres peuvent buzzer ; la personne qui s'est trompée attend 3 secondes avant de retenter.

Un des deux jeux du site : installation, pare-feu, mise en ligne et structure sont dans la [notice du site](../../README.md).

## Préparer les photos et les vidéos

1. `npm run build` une fois, puis `npm start`, et ouvrir http://localhost:3000/cest-qui.
2. « Choisir les photos » : déposer dans la page les photos, les vidéos ou tout un dossier, ou coller une image copiée sur le web (Ctrl + V).
3. Écrire le nom sur chaque polaroid (Entrée passe au suivant). Un fichier nommé `Emma Watson.jpg` remplit le nom tout seul.
4. D'une vidéo, on devine une seule image. Elle est prise au tiers de la vidéo ; « choisir l'image », sous le polaroid, permet d'en prendre une autre.

Après la réponse, la vidéo se lance à la place de l'image, en entier et avec le son. Un clic dessus la met en pause ou la rejoue ; → passe à la suite.
Les téléphones récents filment souvent en HEVC (H.265) : Chrome et Edge le lisent si l'ordinateur sait le faire, Firefox pas toujours.
Préparer l'album suffit à le vérifier : une vidéo illisible y est refusée.

### Où sont les photos ?

- **En ligne**, si le site est réglé pour (voir « Mettre en ligne » dans la [notice du site](../../README.md)) : dans Vercel Blob, en privé.
  La page des photos demande alors le mot de passe `ALBUM_PASSWORD`, une fois par navigateur : sans lui, un invité curieux verrait les réponses.
  L'album se prépare sur un ordinateur et se joue sur un autre. Celui qui lance la partie télécharge tout pendant que les gens s'inscrivent :
  attendre que « Les photos arrivent… » disparaisse, et plus rien ne dépend du réseau.
- **Sinon, dans ce navigateur, à cette adresse** : rien n'est envoyé, et il faut rouvrir le même navigateur, sur le même ordinateur, à la même adresse.
  Une fois le site réglé, la page propose de mettre en ligne les photos qui n'étaient que là.

Les photos d'iPhone en `.HEIC` sont à enregistrer en JPEG d'abord.

« Essayer avec des mèmes » lance une partie de huit images, sans rien préparer.

## Le soir même

1. Sur l'ordinateur branché à la télé : `npm start`, http://localhost:3000, « C'est qui ? », puis « Lancer la partie ».
2. Tout le monde scanne le QR code. Les téléphones doivent être **sur le même Wi-Fi** que l'ordinateur.
3. La personne qui présente connaît les réponses : c'est elle qui dit « juste » ou « faux ».

| Touche | Pendant la photo | Quand quelqu'un a buzzé |
| --- | --- | --- |
| → ↓ Espace Entrée Page↓ | Voir la réponse, puis photo suivante | **Juste** : un point, et la réponse s'affiche |
| ← ↑ Page↑ | Revenir en arrière, ou annuler le dernier « faux » | **Faux** : la photo reprend, 3 secondes d'attente pour la personne qui s'est trompée |
| F | Plein écran | Plein écran |

Une télécommande de présentation marche aussi. « Juste » donné par erreur : ← depuis la réponse rend la parole à la personne.

**Écrans qui s'éteignent** : en ligne (https), les téléphones restent allumés tout seuls. Sur le Wi-Fi (http), les navigateurs l'interdisent :
allonger la mise en veille du téléphone, ou toucher l'écran de temps en temps. Un téléphone qui se rallume retrouve sa place.

La partie est dans la mémoire du serveur : **ne pas couper `npm start` pendant le jeu**. Recharger une page (écran ou téléphone) ne perd rien.

## Personnaliser

| Fichier | Contenu |
| --- | --- |
| `data/site.ts` | Nom du jeu, titre du podium, durées proposées, attente après une erreur |
| `data/remarks.ts` | Les blagues affichées avec la réponse |
| `data/essai.ts` | La série d'essai |
| `data/decor.ts` | L'ordre des papiers et des scotchs |
| `lib/pixels.ts` | Difficulté : taille des premiers carrés, nombre de paliers |
| `lib/sounds.ts` | Les sons du buzzer, de « juste » et de « faux » |

Après une modification, relancer `npm run build` puis `npm start`.
Les mèmes appartiennent à leurs auteurs : garder le dépôt et le site privés, pour une soirée entre amis.

## Comment ça marche

- **Un seul buzz peut gagner** : chaque essai a un champ que le serveur n'écrit que s'il est libre. Le premier arrivé le prend,
  les autres sont refusés, même à une milliseconde près.
- Un buzz porte le numéro de l'essai affiché par le téléphone : parti trop tard, il ne compte pas pour l'essai suivant.
- Le temps de jeu est tenu par le serveur : la photo s'arrête à l'instant du buzz et reprend au même endroit après un « faux », même si on recharge l'écran.
- Les téléphones ne reçoivent ni la photo, ni son nom avant la réponse : impossible de tricher.
- Chaque appareil laisse une requête ouverte, et le serveur y répond dès que quelque chose change (`lib/watch.ts` et `lib/useRoom.ts`).
- Les fichiers de l'album ne passent pas par le serveur du site : il signe des liens temporaires, et le navigateur envoie ou lit directement chez Vercel
  (`lib/album-serveur.ts` et `lib/en-ligne.ts`). La liste des noms est dans la base Redis.
- Une partie s'efface toute seule au bout de 24 heures, photos de profil comprises. L'album, lui, reste jusqu'à « Tout retirer ».
