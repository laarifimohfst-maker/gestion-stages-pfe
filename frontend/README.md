# PFE Campus — frontend

Application React en français pour la gestion des stages de fin d’études. L’interface utilise exclusivement les API du backend Spring Boot existant. Les composants, fonctions et types sont nommés en anglais.

L’identité visuelle associe blanc cassé, anthracite et bordeaux, avec une illustration SVG originale du campus, des bordures fines et des espaces adaptés aux écrans desktop, tablette et mobile. Aucune statistique, offre ou identité n’est simulée dans l’application.

## Installation et démarrage

Prérequis : **Node.js 22.13 minimum** (vérifié avec **22.14.0**), npm (vérifié avec **10.9.2**) et le backend Spring Boot démarré sur le port 8081. La création de la base, les migrations et l’initialisation du premier administrateur restent du ressort du backend existant.

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Ouvrir **http://localhost:5173**. Le nom `localhost` correspond à l’origine autorisée par défaut par le backend. Le port 5173 est strict : Vite ne choisit pas silencieusement un autre port.

Configuration dans `.env` :

```dotenv
VITE_API_BASE_URL=/api
```

En développement, les requêtes `/api` sont relayées vers `http://127.0.0.1:8081` par le proxy Vite. Pour appeler directement un autre backend : `VITE_API_BASE_URL=https://votre-api.example.invalid/api`. Dans ce cas, l’origine de l’interface doit être autorisée par la configuration CORS du serveur. Redémarrer Vite après un changement de `.env`.

Les variables `VITE_*` sont publiques et intégrées au JavaScript construit : **ne jamais y placer de secret**, de mot de passe, de secret JWT ou de clé AWS. `.env` est ignoré par Git. En dehors du serveur de développement, une valeur relative `/api` suppose que le même domaine relaie ces routes vers le backend ; une URL absolue nécessite CORS. Aucun déploiement n’est inclus.

## Technologies et dépendances

React 19, TypeScript strict, Vite 8, Tailwind CSS 4 (plugin Vite), React Router 7, Axios, TanStack Query 5, React Hook Form, Zod 4, Lucide React et Recharts. Les tests utilisent Vitest, React Testing Library et Playwright pour les essais sur le vrai backend. ESLint et Prettier assurent les vérifications statiques et le formatage. Les versions exactes sont verrouillées dans `package-lock.json`.

ESLint 10 est conservé avec ses correctifs de sécurité. Des `overrides` de ses caches transitifs sélectionnent des versions appartenant aux plages déclarées par leurs parents et compatibles avec Node 22.14 : `file-entry-cache`, `flat-cache`, `cacheable`, `@cacheable/memory` et `@cacheable/utils`. Cela évite les versions de cache qui exigent Node 22.18 ; ces dépendances ne font pas partie de l’application livrée au navigateur.

## Architecture

```text
frontend/
├── public/favicon.svg
├── src/
│   ├── api/                 # Axios, session mémoire, services REST typés
│   ├── assets/              # Illustration SVG du campus
│   ├── components/          # Formulaires, tableaux, statuts, modales, CV
│   ├── config/              # URL API, rôles, QueryClient
│   ├── context/             # Authentification et notifications
│   ├── hooks/               # Mutations, pagination et media queries
│   ├── layouts/             # Accueil et espaces avec sidebar
│   ├── pages/
│   │   ├── public/          # Accueil et pages d’état
│   │   ├── auth/            # Connexion et inscriptions publiques
│   │   ├── student/         # Dépôt et gestion du CV
│   │   ├── supervisor/      # Étudiants affectés
│   │   ├── admin/           # Comptes et encadrants
│   │   └── shared/          # Tableaux de bord, profils, offres, stages, candidatures
│   ├── routes/             # Protection par session et rôle
│   ├── test/               # Fixtures exclusivement réservées aux tests
│   ├── types/              # Contrats des DTO Spring Boot
│   ├── utils/              # Dates, validation Zod, fichiers
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   └── feature-styles.css
├── e2e/live-backend.mjs     # Parcours navigateur sur le JAR Spring Boot réel
├── docs/                   # Bilan, API et résultats mesurés
├── .env.example
├── package.json
└── package-lock.json
```

Les pages communes aux rôles réutilisent une même implémentation dans `pages/shared`, notamment les candidatures, les stages et les offres. Aucun dossier `company` vide ni copie de ces pages n’est nécessaire. Les routes métier et les graphiques sont chargés à la demande pour réduire le JavaScript initial. Le cache est invalidé après les mutations et entièrement effacé à la déconnexion.

## Routes et espaces

| Espace          | Routes                                                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public          | `/`, `/connexion`, `/inscription`, `/inscription/etudiant`, `/inscription/entreprise`                                                                                                                                                                       |
| États du compte | `/compte-en-attente`, `/compte-indisponible`, `/acces-refuse`, page 404                                                                                                                                                                                     |
| Étudiant        | `/etudiant`, `/etudiant/profil`, `/etudiant/cv`, `/etudiant/offres`, `/etudiant/offres/:id`, `/etudiant/candidatures`, `/etudiant/candidatures/:id`, `/etudiant/stages`, `/etudiant/stages/:id`                                                             |
| Entreprise      | `/entreprise`, `/entreprise/profil`, `/entreprise/offres`, `/entreprise/offres/nouvelle`, `/entreprise/offres/:id`, `/entreprise/offres/:id/modifier`, `/entreprise/candidatures`, `/entreprise/candidatures/:id`                                           |
| Encadrant       | `/encadrant`, `/encadrant/profil`, `/encadrant/etudiants`, `/encadrant/etudiants/:id`, `/encadrant/stages`, `/encadrant/stages/:id`                                                                                                                         |
| Administration  | `/admin`, `/admin/profil`, `/admin/utilisateurs`, `/admin/utilisateurs/:id`, `/admin/encadrants`, `/admin/encadrants/nouveau`, `/admin/offres`, `/admin/offres/:id`, `/admin/candidatures`, `/admin/candidatures/:id`, `/admin/stages`, `/admin/stages/:id` |

Étudiant : compteurs de candidatures, CV, recherche et candidature aux offres, retrait confirmé d’une candidature en attente, stage actuel et historique des observations. Entreprise : compteurs de ses offres et candidatures, création/modification et resoumission des offres, fermeture/suppression conditionnelles, CV autorisés et décisions confirmées. Encadrant : étudiants affectés, recherche, consultation des stages, observations et avancement. Administrateur : statistiques réelles et graphique, comptes et accès, création d’encadrants, modération des offres, affectation par stage et consultation des candidatures/stages.

## Authentification et sécurité

Le JWT est conservé **uniquement en mémoire**, jamais dans `localStorage`, `sessionStorage`, un cookie JavaScript, une URL ou un fichier. Après un rechargement ou dans un nouvel onglet, une nouvelle connexion est nécessaire. Cette décision limite la persistance d’un token volé mais ne protège pas un onglet actif d’un script malveillant ; React échappe les textes et aucun HTML utilisateur n’est injecté.

La réponse de connexion est vérifiée par `GET /api/users/me` avant d’ouvrir l’espace. Le rôle provient de cette réponse serveur. L’expiration prend la borne la plus courte entre `expiresIn` et `exp` du JWT. Le décodage client de `exp` sert uniquement au minuteur : **il ne valide pas la signature**, qui reste contrôlée par Spring Security.

À l’expiration ou à une réponse 401 protégée, la session et le cache sont supprimés. Le profil est également vérifié au retour sur l’onglet et toutes les 60 secondes. Une réponse 403 est présentée comme un refus d’accès sans confondre ce refus avec une expiration. Les requêtes de connexion/inscription n’envoient pas de JWT. L’instance Axios refuse les destinations absolues ou les changements de base URL fournis par un appel ; le token est envoyé uniquement au serveur configuré.

Il n’existe pas de refresh token dans le backend. Aucun renouvellement fictif n’est implémenté. Les inscriptions publiques n’envoient que STUDENT ou COMPANY. Les contrôles du navigateur facilitent le parcours ; **le backend reste responsable des autorisations et de la propriété des ressources**.

## API et règles métier

Les services `authApi`, `userApi`, `studentApi`, `companyApi`, `supervisorApi`, `offerApi`, `applicationApi`, `internshipApi`, `resumeApi` et `adminApi` sont centralisés dans `src/api`. Le [contrat d’intégration](docs/api.md) liste les routes utilisées et les limites des DTO.

Pagination : `page` commence à zéro ; 12 éléments par page dans les listes, toujours sous la limite serveur de 100. Les recherches d’offres et d’utilisateurs utilisent les filtres serveur. Pour rechercher parmi les étudiants affectés, ou construire les sélecteurs d’affectation, l’application parcourt les pages autorisées de l’API avant de filtrer localement. Cette méthode est exacte pour les données retournées mais peut demander plusieurs requêtes pour de grands répertoires.

Offres : création/modification implique une validation ; modification interdite sur une offre fermée ou appartenant à une autre entreprise. Resoumission réservée aux offres refusées non expirées. La suppression reste soumise au contrôle des candidatures par le serveur. Candidatures : le CV est requis ; une candidature déjà déposée ne peut pas être recréée, y compris après retrait. Les décisions irréversibles demandent confirmation. Les réponses 409 dues à une concurrence ou à une transition invalide sont affichées sans simuler de succès.

CV : PDF, signature `%PDF-`, extension et MIME contrôlés avant l’envoi ; taille maximale de 5 Mio. Le serveur effectue la validation complète du contenu. L’aperçu et le téléchargement utilisent un Blob obtenu après authentification ; aucune URL S3 ni clé de stockage n’est exposée. Les URL Blob sont révoquées lors de la fermeture ou du démontage de l’aperçu.

Validation : React Hook Form et Zod contrôlent les règles DTO, les mots de passe (12 caractères minimum et 72 octets UTF-8 maximum), les confirmations, les dates et les longueurs. Les erreurs et les champs signalés par le serveur sont présentés en français. Les boutons se désactivent pendant leurs requêtes. Les modales natives, libellés de champs, focus visibles, lien d’évitement, gestion clavier du menu mobile et préférence de mouvement réduit sont pris en charge.

## Informations absentes du backend

- Les dates de stage ne figurent pas dans `InternshipView` : elles sont indiquées comme non communiquées.
- L’étudiant reçoit un `supervisorId`, mais aucune route ne lui permet de résoudre le nom et les coordonnées de son encadrant : l’identifiant est affiché, sans appel administratif interdit.
- L’entreprise reçoit les identifiants de candidats et leurs candidatures, pas leurs noms ni leurs profils privés : l’interface utilise « Étudiant n°… » et les CV autorisés.
- Un encadrant peut consulter son étudiant et son stage, mais ne peut pas récupérer la candidature d’origine. L’entreprise et le détail de l’offre d’un stage ne sont donc pas reconstruits à partir de routes interdites.
- Le statut exact d’un compte qui ne peut pas se connecter est volontairement masqué par le backend. Une inscription réussie mène à la page d’attente ; un échec de connexion explique les causes possibles sans prétendre connaître ce statut.
- Il n’existe pas de route administrative de détail utilisateur ni d’étudiants par encadrant. Le détail est construit depuis les listes autorisées et les affectations réelles des stages. Les profils privés ne sont pas inventés.

## Vérifications

```powershell
npm run typecheck
npm run lint
npm run test
npm run test:coverage
npm run build
npm run format:check
```

Les fixtures et mocks Vitest sont réservés à `src/test`. Ils ne sont pas intégrés au site. Les tests portent sur l’authentification, les rôles, les redirections, les formulaires, les offres, les candidatures, les CV, les actions administratives et les erreurs API. La couverture Vitest est mesurée dans `coverage/` et n’inclut pas les parcours Playwright.

### Parcours sur le vrai backend

```powershell
npm run test:e2e
```

Ce script exige Java 21, le **JAR déjà construit** `../backend/target/backend-0.0.1-SNAPSHOT.jar`, un pilote H2 déjà présent dans le cache Maven et Chrome installé. Les chemins peuvent être adaptés via `H2_JAR` et `BROWSER_PATH`. Il utilise le vrai Spring Boot, Spring Security, Flyway et les controllers existants, avec le profil test H2 en mémoire. Il ne crée pas de faux serveur et ne modifie aucun fichier backend.

Les ports **18080** (backend de test) et **5174** (frontend de test) doivent être disponibles. Les secrets et les comptes `example.invalid` sont générés pour cette exécution et restent en mémoire. Le stockage des CV et les captures sont sous `.cache/live`, ignoré par Git. Les processus créés sont arrêtés à la fin. Le script ne se connecte à aucune base MySQL existante et ne crée aucune ressource AWS.

## Git et périmètre

Le répertoire parent ne contenait pas de dépôt Git exploitable dans l’espace de travail. Un dépôt local indépendant a donc été initialisé **dans `frontend/.git`**. Les commits Conventional Commits portent uniquement sur le frontend. Aucun historique existant n’a été modifié et aucun push n’a été effectué. La liste des commits est consultable avec `git -C frontend log --oneline` depuis la racine du projet.

`node_modules`, `dist`, `coverage`, `.cache`, les résultats de navigateur et les fichiers d’environnement sensibles sont ignorés. Le backend Spring Boot est fourni dans le dossier voisin `backend/`.
