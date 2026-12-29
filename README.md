# Dino Offline

Un jeu de course sans fin façon dinosaure de navigateur : 5 mondes, un tour du monde, un défi du
jour identique pour tous, des quêtes, des succès, une boutique et des modificateurs de course.
Tout se passe dans le navigateur : pas de serveur, pas de compte, la progression est enregistrée
sur l'appareil.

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

| Action         | Clavier              | Tactile                   |
| -------------- | -------------------- | ------------------------- |
| Sauter         | Espace, ↑ ou W       | Toucher l'écran, « Sauter » |
| Se baisser     | ↓ ou S               | « Baisser »               |
| Pause          | Échap ou P           | Bouton pause              |
| Changer de monde (accueil) | ← → ou A D | Toucher un monde          |

## Organisation du code

- `src/game/engine/` : le moteur, sans React. `state.ts` contient l'état partagé, `simulation.ts`
  l'ordre des étapes d'une image, `render.ts` le dessin. Chaque règle a son fichier (obstacles,
  dangers, frénésie, boss…).
- `src/game/` : le reste des règles, en fonctions pures : records et fin de course (`progress.ts`),
  boutique et récompenses (`shop.ts`), quêtes, titres, sauvegarde, textes FR/EN.
- `src/hooks/` : la progression du joueur (`useProgress`) et le clavier (`useKeyboardControls`).
- `src/components/` : les écrans. `src/App.tsx` relie le tout.

## À savoir avant de modifier

- La simulation avance toujours par pas de 1/60 s, et la caméra montre la même distance devant le
  dino sur tous les écrans : la difficulté ne dépend ni de l'appareil ni de son affichage.
- Dans le moteur, tout hasard qui change le parcours passe par `state.rand(...)`, jamais par
  `Math.random()`. Sinon le défi du jour ne serait plus le même pour tous.
- Ce qui change sans arrêt pendant une course (score, combo, chronos) passe par `game/hud.ts` et
  non par l'état de `App`, pour ne pas redessiner toute l'interface à chaque image.
- La sauvegarde est écrite dans `localStorage` avec une copie dans IndexedDB. Un nouveau champ doit
  avoir une valeur par défaut dans `storage.ts`, pour que les anciennes sauvegardes restent lisibles.
