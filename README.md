This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Faire l'appel

Onglet « Faire l’appel » entre Table et Entraînement (`/appel`, `src/components/FaireAppel.tsx`). On choisit les équipes de l’entraînement (choix gardé sur l’appareil, clé `ffg:appel-equipes`) et la date (aujourd’hui par défaut, choisie dans un calendrier aux couleurs de l’application, `src/components/ChoixDate.tsx`, où un point marque les jours déjà notés), puis chaque gymnaste est notée Présente, En retard, Absente ou Excusée ; un second clic sur le même bouton efface la note. Tout est enregistré au fur et à mesure. Une gymnaste membre de plusieurs équipes appelées ensemble est notée dans chacune. « Toutes présentes » complète seulement les gymnastes pas encore notées. Le bilan donne, par équipe, le nombre de chaque note et l’assiduité (présente ou en retard ÷ entraînements notés) ; les dates passées rouvrent l’appel, le « × » l’efface (second clic pour confirmer).

Deux onglets : **Appel** (la note du jour) et **Bilan** (`src/components/BilanPresences.tsx`). Le bilan se fait par semaine (lundi à dimanche), mois, semestre, saison ou dates libres (`src/lib/periodes.ts`) ; les flèches ‹ › passent à la période précédente ou suivante. La saison va du 1er septembre au 31 août ; 1er semestre de septembre à février, 2e de mars à août. Pour chaque équipe sélectionnée : détail par gymnaste (nombre de chaque note, assiduité), assiduité de l’équipe, barres d’évolution (par semaine pour un mois, par mois pour un semestre ou une saison) et les entraînements de la période (un clic rouvre l’appel dans l’onglet Appel, « × » l’efface en deux clics). L’échelle choisie est gardée sur l’appareil (`ffg:bilan-echelle`).

Export PDF (`src/components/ExportAppelPdf.tsx`, bouton « Télécharger en PDF » du bilan) : exporte la période affichée. Feuille de présence A4 paysage par équipe sélectionnée, gymnastes en lignes et entraînements en colonnes (16 par page, au-delà la feuille continue sur une autre page), cases colorées P / R / A / E, totaux et assiduité sur toute la période. Même méthode que le PDF des mouvements (pages capturées en images, `src/lib/pdf-mouvements.ts`).

Données : `appels` dans le stockage (`{ equipeId, date, presences: { idGymnaste: "present" | "retard" | "absent" | "excuse" } }`), une fiche par équipe et par date, synchronisée dans Firestore (`users/{uid}/donnees/appels`) et incluse dans la sauvegarde. Les appels d’une équipe supprimée disparaissent avec elle.

## Résultats

Sous-onglet Résultats de Compétition (`src/components/ResultatsDocuments.tsx`) : on choisit une équipe (toute l’équipe ou une gymnaste) ou une individuelle, puis on dépose des documents datés (PDF, Word, tableurs, images). Les PDF et les images ont un bouton « Afficher » (le nom du fichier fait de même) qui les ouvre dans un nouvel onglet du navigateur. Les autres formats (Word, tableurs) se téléchargent. Les fichiers sont gardés sur l’appareil (IndexedDB, magasin `resultats`), partent dans la Sauvegarde et sont **synchronisés entre appareils** (`src/lib/sync-resultats.ts`), sans Firebase Storage (formule payante) : chaque fichier est découpé en morceaux de 900 Ko dans Firestore, `users/{uid}/resultats/{id}` (nom, type, taille, date, cible, nombre de morceaux, `modifieLe`) et `users/{uid}/resultats/{id}/morceaux/{n}` (octets). Les morceaux sont écrits avant la fiche, si bien qu’un autre appareil ne voit un document qu’une fois complet. Sur l’appareil, `synchro: true` marque un document connu du cloud : s’il en disparaît, il a été supprimé ailleurs et part aussi. Les suppressions faites sans réseau attendent dans localStorage (`ffg:resultats-supprimes`) et sont rejouées à la connexion suivante ; pour une date changée des deux côtés, la plus récente l’emporte. Les documents déjà présents sur un appareil sont envoyés à sa première connexion, ceux d’une Sauvegarde importée aussi. Limite : 10 Mo par fichier (au-delà, le document reste sur l’appareil) ; l’offre gratuite de Firestore donne environ 1 Go en tout. Sous chaque document : « synchronisé », « en attente de synchronisation » ou « reste sur cet appareil (plus de 10 Mo) ».

## Licences

Sous-onglet « Licences » du menu Compétition (`/competition/licences`, `src/components/Licences.tsx`). Chaque gymnaste a deux cases : **Licence** et **Certificat médical**. On y dépose des photos (JPEG, PNG, HEIC, WebP…) ou des PDF, un ou plusieurs fichiers par case, avec le bouton « + Ajouter » ou en glissant les fichiers sur la case ; une case vide porte le badge « Manquante » / « Manquant ». Les compteurs (en haut et sur chaque équipe) donnent les licences et les certificats ; le filtre montre les gymnastes à qui il manque l’un ou l’autre. Le défilement de l’aperçu passe par la licence puis le certificat de chaque gymnaste. Deux onglets : **Par équipe** (un panneau dépliable par équipe à sa couleur, fermé par défaut : un clic sur sa barre l’ouvre ou le ferme, et les équipes ouvertes sont gardées sur l’appareil, `ffg:licences-depliees` ; pendant une recherche ou avec le filtre des manquantes, les équipes concernées s’ouvrent d’elles-mêmes. Dedans : ses gymnastes, le compte « x / y licences » et une ligne « Toute l’équipe » pour un fichier groupé) et **Individuelles** (gymnastes sans équipe). Recherche par nom et filtre « Licences manquantes seulement ». La croix en coin d’une vignette la supprime après confirmation (« Supprimer ? Oui / Non »). Un clic sur une vignette ouvre l’aperçu (photo ou PDF) avec Ouvrir, Télécharger, Partager et Supprimer. L’aperçu fait défiler les documents de l’équipe de la licence ouverte (ou de toutes les individuelles), dans l’ordre de la page, et s’arrête à son dernier document : pour une autre équipe, on ferme et on ouvre une licence de cette équipe. Les documents sont posés côte à côte comme une galerie photo : défilement horizontal natif du navigateur (la licence suit le doigt, avec l’élan et l’aimantation du téléphone), flèches ‹ › (sur ordinateur) ou flèches du clavier, compteur « 3 / 12 ». Seules les licences proches de celle affichée chargent leur image. Le bouton retour du téléphone ferme l’aperçu et laisse sur la page Licences (l’aperçu ajoute une étape à l’historique, retirée s’il est fermé autrement) ; après une suppression, il passe à la suivante. Sur écran tactile, le PDF n’est pas affiché dans l’aperçu (il capterait le doigt) : « Ouvrir » le lit ; le HEIC n’a pas d’aperçu dans la plupart des navigateurs mais s’ouvre ou se télécharge. L’onglet choisi est gardé sur l’appareil (`ffg:licences-vue`).

Export PDF (`src/lib/pdf-licences.ts`, bibliothèque `pdf-lib` chargée seulement à l’export) : dans chaque équipe ouverte et dans Individuelles, une barre « Exporter en PDF : Licences · Certificats · Les deux ». Un document par page, dans l’ordre de la page : chaque photo sur une page A4 (en paysage si elle est plus large que haute) sous un titre « Gymnaste » et « Équipe · Licence / Certificat médical » ; les PDF déposés sont repris tels quels, page par page. Tous les membres de l’équipe sont exportés, sans tenir compte de la recherche ni du filtre. Un fichier illisible (PDF protégé ou abîmé, photo HEIC hors Safari) est remplacé par une page d’avertissement et signalé à la fin. Fichier : « Licences - Équipe 1 (Club).pdf », « Certificats médicaux - … », « Licences et certificats - … ».

Données : les fichiers restent sur l’appareil (IndexedDB `ffg-medias`, magasin `licences`, version 4 de la base, `src/lib/licences.ts` ; champ `sorte` : `licence`, valeur par défaut, ou `certificat`), comme les documents de résultats, et partent dans la Sauvegarde (champ `licences`). Une licence d’une gymnaste membre de plusieurs équipes apparaît dans chacune. Les licences d’une gymnaste ou d’une équipe supprimée disparaissent avec elle.

## Calendrier de l'application

Toutes les dates se choisissent avec `src/components/ChoixDate.tsx`, un calendrier aux couleurs de l'application (le calendrier natif du navigateur ne se laisse pas styler) : Faire l'appel, journaux d'entraînement (programmes technique et physique), documents de résultats. Options : `marques` (jours signalés par un point), `optionnel` (date vide possible, bouton « Effacer »), `petit` (version compacte). Le calendrier se décale pour rester dans l'écran, mobile compris. Ne plus utiliser `<input type="date">`.

## Liens extérieurs dans les menus

Dans la barre de navigation (`src/components/NavBar.tsx`), le menu « Média » contient « Salto-clip ↗ » (`https://saltoclip.app/#/`) et le menu « Entraînement » « Coach Studio ↗ » (`https://coach-studio.app/?accueil`). Ce sont des sites extérieurs : ils s'ouvrent dans un nouvel onglet (`externe: true` dans la liste du menu).

## Généralités : onglet « Matériel (Fédéral) »

`src/components/MaterielFederal.tsx`, affiché par `ReglementationRegionale.tsx` : hauteurs des agrès du niveau de pratique Fédéral (saut : table à 1,25 m ; barres asymétriques : barre supérieure 2,55 m, inférieure 1,75 m, écartement 1,81 m ; poutre : 1,25 m ; tolérance ± 1 cm), tapis et aires, tremplins. Source : règlement technique GAM-GAF 2026-2027 p. 68 (valeurs lues sur un schéma, qui ne distingue pas A, A2, A3 et B) et brochure des programmes FFGym 2026-2027 (qui renvoie à ce règlement pour le Fédéral A). La brochure technique régionale CRIFGYM ne contient aucune mesure.

## Anciens navigateurs (Safari d'un vieux Mac)

Tailwind v4 écrit tout son CSS dans des `@layer`, que les Safari d'avant 15.4 ignorent : sur un vieux Mac (Safari 12 à 14), le texte s'affichait sans aucune mise en forme. `postcss.config.mjs` passe donc le CSS dans `postcss-preset-env` après Tailwind (cibles : Safari et iOS ≥ 12, Chrome, Firefox et Edge ≥ 90), qui aplatit les couches. Le résultat n'a plus de `@layer`. Vérifié : le CSS généré et l'affichage dans Edge. Non vérifié sur un vrai vieux Safari ; le JavaScript (Next 16, React 19) vise des navigateurs récents et peut encore poser problème sur un Safari très ancien.

## Impression des mouvements

Bouton « Imprimer » dans le constructeur de mouvement (le mouvement ouvert) et « Imprimer les mouvements » sur la fiche d'une gymnaste (tous ses mouvements, dans l'ordre Saut, Barres, Poutre, Sol). `src/components/FeuilleImpression.tsx` monte une feuille au clic, une page par mouvement : nom de la gymnaste, date, puis les panneaux « Mon mouvement » et « Analyse » (ceux de la page de partage, `Panneaux` dans `PartageMouvements.tsx`), sur fond blanc. `globals.css` (`@media print`) remplace les couleurs du thème sombre par des couleurs de papier dans `.feuille-impression` ; le reste de la page, dont la barre de navigation, est masqué par `print:hidden`. Le bouton est un menu déroulant : « Imprimer ▾ » propose, sous « Imprimer » puis sous « Télécharger en PDF », « Portrait » et « Paysage » (la dernière orientation utilisée est cochée, mémorisée sur l'appareil) et un clic sur un choix lance l'impression ou le téléchargement. **PDF** : `src/lib/pdf-mouvements.ts` capture chaque page de la feuille en image (bibliothèque `html-to-image`, chargée à la demande) et assemble les images dans un PDF A4 écrit à la main, une page par mouvement, nommé « Prénom Nom - nom du mouvement.pdf » (ou « … - Mouvements.pdf » pour plusieurs) ; le PDF est fidèle à l'écran mais son texte n'est pas sélectionnable. Le format A4 est donné par un `<style>` avec une seule règle `@page` ajouté avec la feuille (pas de pages nommées : elles forçaient un saut de page, donc une page blanche, avant la feuille ; le reste de l'application s'imprime en paysage). La feuille est montée dans `document.body` au clic, hors écran à la largeur utile de la page : le composant mesure la hauteur de chaque mouvement et le réduit (zoom, jamais sous 55 %) pour qu'il tienne sur une seule page, puis lance `window.print()`. Les deux panneaux restent côte à côte. `body` n'a plus de hauteur minimale à l'impression.

## Aide « Faire ces musiques »

Convertir un lien YouTube (ou autre plateforme) en MP3 demande une aide installée sur l'ordinateur : `tools/aide-musique.mjs`, un petit serveur local (port 47615) qui utilise yt-dlp et ffmpeg. Un site web ne peut rien installer lui-même : l'utilisateur télécharge un fichier et l'ouvre une fois.

- **Dans l'appli** : sur l'onglet « Lien web » de « Faire ces musiques », si l'aide ne répond pas (Windows ou Linux de bureau), une boîte de dialogue (`src/components/InstallerAide.tsx`) explique ce qui sera installé, détaille les étapes, fait télécharger l'installeur en un clic et détecte l'aide toute seule. « Plus tard » l'empêche de s'ouvrir seule sur cet appareil ; elle revient par le lien « Installer l'aide » de « Aide locale », ou quand on tente de convertir un lien sans aide. La page ne lance jamais l'aide par le lien `ffg-aide://` si elle n'a pas déjà vu l'aide répondre sur l'appareil (sinon Windows ouvre une fenêtre « Microsoft Store » vide).
- **Windows** : `public/aide/Installer-aide-musique.cmd`, un seul fichier. Au double-clic il se relance sans fenêtre noire et affiche une seule fenêtre d'avancement (25 petits carrés bleus qui s'ajoutent, pourcentage, texte de l'étape en cours, bouton « Fermer » à la fin ; le PowerShell de cette fenêtre est à la fin du fichier `.cmd`, et l'installeur lui passe l'état par `etat.txt`, au format `ETAT:début %:fin %:message` : la jauge monte doucement entre les deux pourcentages pendant une étape longue), installe Node.js, yt-dlp et ffmpeg avec `winget` s'ils manquent, copie l'aide dans `%LOCALAPPDATA%\ffg-aide`, la lance au démarrage de Windows et enregistre le lien `ffg-aide://`. Le détail est dans `%LOCALAPPDATA%\ffg-aide\installation.log` ; avec l'option `/visible` il garde la fenêtre noire (pour comprendre un problème). Après une réinstallation de Windows, il suffit de le relancer. Pour enlever l'aide : `%LOCALAPPDATA%\ffg-aide\aide.cmd /desinstaller`.
- **Mac** (jamais essayé sur un vrai Mac) : `public/aide/Installer-aide-musique-mac.zip`, fabriqué à chaque build par `scripts/build-mac.mjs` à partir de `scripts/aide-mac/Installer-aide-musique.command` (le zip garde le droit d'exécution, qu'un `.command` téléchargé perdrait). Il installe Homebrew s'il manque (mot de passe de la session demandé), puis Node.js, yt-dlp, ffmpeg et Deno, copie l'aide dans `~/Library/Application Support/ffg-aide`, et la fait démarrer à l'ouverture de la session par un LaunchAgent (pas de lien `ffg-aide://` sur Mac). Pour l'enlever : `bash "$HOME/Library/Application Support/ffg-aide/installeur.command" desinstaller`. Incertitude : Safari peut refuser que le site parle à l'aide (`http` local depuis une page `https`) ; Chrome et Firefox ne devraient pas. La page ne propose l'installation que sur un vrai Mac (un iPad en mode « site pour ordinateur » est écarté par son écran tactile).
- **Linux** : `public/aide/ffg-aide-musique.deb` (Deepin, Ubuntu, Kubuntu, Debian, Mint ; double-clic, le gestionnaire de paquets installe Node.js, ffmpeg, python3 et curl, puis yt-dlp est téléchargé) ou `Installer-aide-musique-linux.sh`. Le paquet est refabriqué à chaque build par `scripts/build-deb.mjs` (sans Python) : il contient toujours l'aide actuelle.
- **Build** : `scripts/copie-aide.mjs` (lancé par `npm run build`) copie `tools/aide-musique.mjs` dans `public/aide/` et garde l'installeur Windows en fins de ligne CRLF, sans accent.
- L'aide garde la version de yt-dlp en mémoire : la page n'attend sa réponse que 1,5 seconde.
