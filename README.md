# Dino Offline

Un jeu de course sans fin façon dinosaure de navigateur : 7 mondes, un tour du monde, un défi du
jour identique pour tous, des quêtes, des succès, une boutique, de la musique et des modificateurs de course.
Tout se passe dans le navigateur : pas de serveur, pas de compte, la progression est enregistrée
sur l'appareil. Après une première visite, le jeu se lance sans connexion.

**[Jouer](https://ericbmy-dev.github.io/dino-offline/)**

![Courses dans le désert, le volcan, Kyoto, la Lune et le récif](docs/course.gif)

- La première course apprend à sauter et à se baisser (à revoir dans Réglages).
- Chaque monde a trois étoiles à gagner en Biome Libre.
- Le premier défi du jour rapporte des pièces, et davantage chaque jour de suite.
- En course, des bulles donnent un bouclier, un ralenti ou des pièces doublées.
- « Partager » crée une image du score, et un lien pour défier un ami sur le même parcours.
- L'entraînement fait courir à vitesse constante et relance la course après chaque chute.
- Réglages > Accessibilité : obstacles contrastés, et moins d'effets à l'écran.
- Volumes de la musique et des bruitages, et vibrations (Android) dans Réglages ou en pause.

## En images

| Accueil | Étoiles à gagner |
| --- | --- |
| ![Accueil avec les 7 mondes](docs/accueil.png) | ![Les trois objectifs de chaque monde](docs/etoiles.png) |

Sur téléphone :

<p>
  <img src="docs/mobile-accueil.png" width="230" alt="Accueil sur téléphone" />
  <img src="docs/tutoriel.gif" width="230" alt="Tutoriel : sauter puis se baisser" />
  <img src="docs/mobile-fin.png" width="230" alt="Écran de fin avec les prochains objectifs" />
  <img src="docs/score.png" width="230" alt="Image de score à partager" />
</p>

## Installer le jeu

- Chrome ou Edge : bouton « Installer » de l'accueil.
- iPhone ou iPad : dans Safari, Partager puis « Sur l'écran d'accueil ».

## Lancer le jeu

Il faut Node.js 22 ou plus récent.

```bash
npm install
npm run dev
```

| Commande          | Effet                                             |
| ----------------- | ------------------------------------------------- |
| `npm run dev`     | Lance le jeu en local avec rechargement           |
| `npm test`        | Lance les tests                                   |
| `npm run lint`    | Vérifie les types                                 |
| `npm run build`   | Prépare la version à publier dans `dist/`         |
| `npm run preview` | Sert la version de `dist/`                        |

## Commandes en jeu

| Action | Clavier | Tactile | Manette |
| --- | --- | --- | --- |
| Sauter | Espace, ↑ ou W | Toucher l'écran, « Sauter » | A ou haut |
| Se baisser | ↓ ou S | « Baisser » | B, gâchette ou bas |
| Pause | Échap ou P | Bouton pause | Start |
| Lancer, rejouer | Espace ou Entrée | Bouton | A |
| Changer de monde (accueil) | ← → ou A D | Toucher un monde | Gauche, droite |

À la manette, B ferme une fenêtre ou ramène à l'accueil. Les fenêtres (boutique, réglages…) se
parcourent au clavier, à la souris ou au doigt.

## Publier

À chaque arrivée sur `main`, GitHub vérifie le jeu puis publie `dist/` sur GitHub Pages
(`.github/workflows/ci.yml`). Réglage à faire une seule fois : Settings > Pages > Source :
« GitHub Actions ».

Chez les joueurs, la nouvelle version se télécharge en arrière-plan. L'accueil propose alors
« Mettre à jour » ; une course en cours n'est jamais interrompue.

## Organisation du code

- `src/game/engine/` : le moteur, sans React. `state.ts` contient l'état partagé, `simulation.ts`
  l'ordre des étapes d'une image, `render.ts` le dessin. Chaque règle a son fichier (obstacles,
  dangers, frénésie, boss…).
- `src/game/` : le reste des règles, en fonctions pures : records et fin de course (`progress.ts`),
  étoiles (`stars.ts`), série et historique du défi du jour (`daily.ts`), objectifs de l'écran de fin
  (`nextGoals.ts`), liens de défi (`challenge.ts`), entraînement et défi en cours (`session.ts`),
  image de score (`scoreImage.ts`), boutique et récompenses (`shop.ts`), quêtes, titres, sauvegarde, textes FR/EN.
- `src/hooks/` : la progression du joueur (`useProgress`), le clavier (`useKeyboardControls`) et la
  manette (`useGamepadControls`).
- `pwa/` : le mode hors ligne (`sw.js` est généré au build) ; `src/pwa.ts` gère l'installation et les
  mises à jour.
- `src/components/` : les écrans. `src/App.tsx` relie le tout.

## À savoir avant de modifier

- Un nouveau monde se déclare dans `types.ts` (`WorldId`), puis TypeScript indique tout ce qui lui
  manque : couleurs, textes, musique, emblème, étoiles. Restent son décor et ses obstacles (`sprites.ts`),
  et son danger (`engine/hazards.ts`).
- La musique est jouée note par note par `game/music.ts`, sans fichier audio.
- Dans le moteur, les hauteurs se mesurent depuis la surface où court le dino. En gravité inversée,
  seul le dessin sait si c'est le sol ou le plafond (`engine/gravity.ts`).
- La simulation avance toujours par pas de 1/60 s, et la caméra montre la même distance devant le
  dino sur tous les écrans : la difficulté ne dépend ni de l'appareil ni de son affichage.
- Dans le moteur, tout hasard qui change le parcours passe par `state.rand(...)`, jamais par
  `Math.random()`. Sinon le défi du jour ne serait plus le même pour tous, ni celui envoyé à un ami.
  Pour la même raison, le parcours ne dépend jamais de ce que fait le joueur : le ralenti, par
  exemple, ralentit l'horloge de toute la simulation.
- Si une modification change le parcours obtenu avec une même graine, augmenter `COURSE_VERSION`
  dans `challenge.ts` : les anciens liens sont alors refusés au lieu d'être faussés.
- Ce qui change sans arrêt pendant une course (score, combo, chronos) passe par `game/hud.ts` et
  non par l'état de `App`, pour ne pas redessiner toute l'interface à chaque image.
- Rien ne doit être chargé depuis un autre site, sinon le jeu ne marche plus hors ligne. L'adresse
  publique du site n'apparaît que dans `index.html`, pour l'image de partage.
- La sauvegarde est écrite dans `localStorage` avec une copie dans IndexedDB. Un nouveau champ doit
  avoir une valeur par défaut dans `storage.ts`, pour que les anciennes sauvegardes restent lisibles.
