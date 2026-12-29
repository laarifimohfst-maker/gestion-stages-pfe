# PFE Campus — gestion des stages de fin d’études

Plateforme de suivi des stages PFE pour les étudiants, les entreprises, les encadrants et l’administration. Un seul dépôt contient le backend Spring Boot et le frontend React.

```text
backend/   API Java, migrations MySQL, tests et configuration
frontend/  Interface React / TypeScript et tests
```

## Prérequis

- Java 21 et Node.js 22.13 ou supérieur.
- Docker Desktop pour MySQL 8.4.
- Le Maven Wrapper et le verrou npm sont fournis dans le dépôt.

## Configuration locale

Les commandes suivantes sont destinées à PowerShell, depuis la racine du projet. Sur une nouvelle installation, copier les modèles puis renseigner leurs valeurs privées :

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Le fichier `backend/.env` contient la configuration du backend et du conteneur MySQL. Renseigner la connexion MySQL, `JWT_SECRET`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`, ainsi que les variables `MYSQL_*`. Utiliser les mêmes valeurs pour `DB_USERNAME` / `MYSQL_USER` et `DB_PASSWORD` / `MYSQL_PASSWORD`. Le nom dans `DB_URL` doit correspondre à `MYSQL_DATABASE`. Le secret JWT doit contenir au moins 32 octets aléatoires encodés en Base64 ; le README du backend explique sa génération.

La création du premier administrateur reste disponible lorsqu’aucun administrateur n’existe. Aucun compte ni aucune offre de démonstration ne sont générés au démarrage.

## MySQL

Pour une première installation, après avoir configuré `backend/.env`, charger ce fichier puis transmettre les quatre variables MySQL au conteneur :

```powershell
. ./backend/scripts/load-env.ps1
docker run -d --name pfe-mysql --restart unless-stopped --env MYSQL_DATABASE --env MYSQL_USER --env MYSQL_PASSWORD --env MYSQL_ROOT_PASSWORD -p 127.0.0.1:3306:3306 -v pfe-mysql-data:/var/lib/mysql mysql:8.4
```

Si le conteneur existe déjà :

```powershell
docker start pfe-mysql
```

Les données sont conservées dans le volume `pfe-mysql-data`. Les migrations Flyway créent et mettent à jour le schéma au démarrage du backend.

## Démarrer le backend

Dans un premier terminal :

```powershell
cd backend
. ./scripts/load-env.ps1
./mvnw.cmd spring-boot:run
```

API : `http://localhost:8081`. Le fichier `.env` doit être chargé une fois dans chaque nouveau terminal.

## Démarrer le frontend

Dans un deuxième terminal ouvert à la racine :

```powershell
cd frontend
npm ci
npm run dev
```

Interface : `http://localhost:5173`. La configuration par défaut relaie `/api` vers le backend sur le port 8081. Utiliser `Ctrl + C` dans chaque terminal pour arrêter les services.

## Vérifications

```powershell
cd backend
./mvnw.cmd verify
```

Docker Desktop doit être disponible pour les tests MySQL. Depuis le dossier `frontend` :

```powershell
npm run build
npm run lint
npm test
```

Les tests navigateur et les détails techniques sont décrits dans les README de [backend](backend/README.md) et [frontend](frontend/README.md).

Les fichiers privés `.env`, les CV et les identifiants locaux dans `backend/var/`, ainsi que les dépendances, journaux et résultats de compilation, sont exclus de Git. Seuls les modèles de configuration sans secret sont fournis.
