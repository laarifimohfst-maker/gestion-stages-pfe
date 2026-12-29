# Direction visuelle de PFE Campus

La refonte suit les consignes du skill Redesign fourni pour le projet : améliorer l’interface existante, conserver ses fonctionnalités et vérifier le résultat dans le navigateur.

Le carnet de parcours devient le fil conducteur : papier clair, encre bordeaux, étapes numérotées et titres éditoriaux. L’illustration du campus existante reste utilisée. Aucun témoignage, chiffre commercial ou partenaire fictif n’a été ajouté.

- Couleur principale : `#73263b` ; fond : `#faf8f4` ; texte : `#302c2a`.
- Typographie : Segoe UI Variable / Segoe UI pour l’interface, Georgia pour les titres éditoriaux. Aucune police externe à télécharger.
- Styles de la refonte : `src/design-system.css`, chargé après les styles existants.
- Accueil : présentation du parcours, choix interactif étudiant / entreprise / encadrant et liens vers les formulaires correspondants. Le compte encadrant reste créé par l’administration.
- Composants communs : navigation, formulaires, tableaux, statistiques, cartes d’offres, états vides et boutons.
- Accessibilité : focus visible, choix du profil avec `aria-pressed`, annonce de son contenu, cibles tactiles agrandies et respect de la réduction des animations.

La compilation, ESLint, Prettier et les 36 tests Vitest réussissent. Les 15 scénarios navigateur existants passent contre le backend Spring Boot réel avec une base H2 de test isolée, pour les quatre rôles. L’accueil et les quatre pages d’accès / inscription ont également été contrôlés à 320, 390, 768, 1024 et 1440 pixels, sans débordement horizontal. Le choix des trois profils au clavier, les liens associés et la préférence de réduction des animations ont été vérifiés dans Chrome.

Le serveur Vite des tests utilise un port distinct avec `--bypass-lock` pour permettre les vérifications pendant que le frontend local reste ouvert. Les tests ne changent pas la base MySQL de l’application.
