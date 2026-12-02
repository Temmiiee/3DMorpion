# Morpion 3D

Un morpion sur un cube de **27 cases** réparties sur trois niveaux. Jouez à deux sur le même appareil ou affrontez l’ordinateur.

**[Jouer en ligne sur GitHub Pages](https://temmiiee.github.io/3DMorpion/)**

## Comment jouer

- **Classique** · Alignez trois pions de votre symbole sur l’une des 49 lignes du cube. Une ligne peut traverser plusieurs niveaux.
- **Misère** · Le premier joueur qui aligne trois de ses pions perd.
- En début de manche, le tirage attribue le centre au gagnant en Classique et à son adversaire en Misère. Le symbole qui n’occupe pas le centre joue en premier.
- Sélectionnez une case libre, puis choisissez **Valider le coup** ou activez de nouveau la même case.

Faites glisser le **Cube 3D** à la souris ou au doigt pour le tourner, ou utilisez **Pivoter la vue**. Choisissez un niveau, puis cliquez ou touchez la face d’une case pour la sélectionner. La vue **Étages** permet de jouer directement sur les trois niveaux séparés. Un alignement final reste visible sur le plateau à la fin de la manche.

## Jouer au clavier

| Touche | Action |
| --- | --- |
| Tab | Entrer sur le plateau ou passer à la commande suivante |
| Flèches | Explorer les cases du niveau |
| Maj + ↑ / ↓ ou Page précédente / Page suivante | Monter ou descendre d’un niveau |
| Entrée / Espace | Sélectionner la case puis valider |
| Échap | Annuler la sélection |

Les boutons **Niveau 1** à **Niveau 3** placent aussi le focus sur l’étage choisi dans les deux vues.

Contre l’ordinateur, **Facile** joue au hasard, **Intermédiaire** réagit aux menaces immédiates et **Difficile** anticipe plusieurs coups. En Classique, Intermédiaire et Difficile jouent une victoire immédiate ou bloquent une menace immédiate quand c’est possible. En Misère, ils évitent de compléter leur propre ligne tant qu’un autre coup est disponible.

Les cases indiquent leur niveau, leur ligne, leur colonne et leur contenu. Les tours, les derniers coups et le résultat sont annoncés aux lecteurs d’écran.

## Développement

Prérequis · Node.js 22.12+ recommandé. Node.js 20.19+ est également compatible.

```sh
git clone https://github.com/Temmiiee/3DMorpion.git
cd 3DMorpion
npm ci
npm run dev
```

Ouvrez l’adresse indiquée par Vite, généralement `http://localhost:5173/`.

```sh
npm test        # Règles, alignements et bot
npm run lint    # Vérification du code
npm run build   # Version statique dans dist/
npm run preview # Aperçu de la version compilée
```

Le projet utilise React, Vite et une projection CSS du plateau. Les règles et les décisions du bot sont indépendantes de l’interface dans `src/game.js`.

GitHub Actions teste et compile le projet à chaque mise à jour de `master`, puis publie `dist/` sur GitHub Pages.

Direction graphique inspirée de [la vidéo de Hydrios sur le morpion](https://www.youtube.com/watch?v=mobgug1O-SU).
