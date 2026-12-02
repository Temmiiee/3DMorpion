# Morpion 3D

Un morpion sur un cube de 27 cases, jouable à deux sur le même appareil ou contre l’ordinateur.

[Jouer en ligne](https://3d-morpion.pages.dev/)

## Règles

- **Classique** : alignez trois de vos pions sur l’une des 49 lignes du cube.
- **Misère** : le premier joueur qui aligne trois de ses pions perd.
- Un tirage au sort attribue le centre au gagnant en Classique et à son adversaire en Misère. Le symbole absent du centre joue en premier.
- Sélectionnez une case libre, puis utilisez **Valider le coup** ou activez de nouveau la même case.

Les boutons du plateau fonctionnent en vue Volume et À plat. Avec le clavier, utilisez Tab pour entrer dans le plateau, les flèches pour naviguer, Page précédente et Page suivante pour changer de niveau, et Entrée ou Espace pour jouer. Échap annule la sélection.

## Développement

Node.js 20.19+ ou 22.12+.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

Le projet utilise React, Vite et une projection CSS du plateau. Les règles et les décisions du bot sont indépendantes de l’interface dans `src/game.js`.

Inspiration : [Il n’existe qu’une seule partie de Morpion, par Hydrios](https://www.youtube.com/watch?v=mobgug1O-SU).
