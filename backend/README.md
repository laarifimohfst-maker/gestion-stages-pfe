# Gestion des stages PFE — backend

API REST Java 21 / Spring Boot **4.2.1** de PFE Campus. Le frontend React est disponible dans le dossier voisin `frontend/`.

## Architecture et modele

`controller → service → repository → MySQL`, DTO et mappers explicites, transactions aux services, exceptions centralisees. Package principal `com.gestionstages.backend`. Les entites JPA ne sont jamais renvoyees par les controllers. Diagramme : [docs/classes.mmd](docs/classes.mmd).

Un User possede un profil selon son role. Une entreprise possede ses offres. Une candidature relie un etudiant et une offre (paire unique). Son acceptation cree un stage unique. Un stage a un etudiant, un encadrant facultatif avant affectation et des observations. Un CV appartient a un seul etudiant ; seuls ses metadonnees et sa cle privee sont stockees en base.

```text
backend/
  pom.xml, mvnw, mvnw.cmd, .mvn/
  src/main/java/com/gestionstages/backend/
    config/ controller/ dto/ entity/ enums/ exception/
    mapper/ repository/ security/ service/ storage/
  src/main/resources/
    application.properties, application*.yml
    db/migration/V1__initial_schema.sql
  src/test/java/com/gestionstages/backend/
  postman/ docs/ scripts/
  .env.example, .gitignore, README.md
```

Dependances existantes conservees : Web MVC, Security, JPA/Hibernate, Validation, Lombok, Actuator, MySQL Connector et starters de tests. Ajouts : Flyway et support MySQL, OAuth2 Resource Server (JWT Nimbus), AWS SDK v2 S3 + STS (IAM web identity EKS), PDFBox, Mockito/JUnit, Testcontainers MySQL, H2 pour tests rapides. Plugins JaCoCo, Failsafe et Spotless (formatage Java). Ni Swagger ni OpenAPI.

Les tests utilisent les versions gerees par Spring Boot : JUnit Jupiter **6.1.3** et Testcontainers **2.0.5**.

## Prerequis et installation locale

Java 21, MySQL **8.4**, PowerShell (ou variables exportees par votre shell). Maven Wrapper inclus. Docker doit fonctionner pour `clean verify` (tests MySQL Testcontainers). Aucun compte AWS n'est requis en local.

Depuis MySQL, avec un compte d'administration de la base :

```sql
CREATE DATABASE gestion_stages CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
-- Remplacer ce marqueur par un mot de passe choisi hors du depot avant execution.
CREATE USER 'gestion_stages_app'@'localhost' IDENTIFIED BY '<MOT_DE_PASSE_A_CHOISIR>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP
  ON gestion_stages.* TO 'gestion_stages_app'@'localhost';
```

Depuis la racine du depot :

```powershell
cd backend
Copy-Item .env.example .env
# Renseigner DB_USERNAME, DB_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD dans .env.
# Configurer aussi MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD pour Docker.
# MYSQL_USER et MYSQL_PASSWORD doivent correspondre a DB_USERNAME et DB_PASSWORD.
# Generer un secret JWT aleatoire et copier sa valeur dans JWT_SECRET :
$jwtBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($jwtBytes)
[Convert]::ToBase64String($jwtBytes)
$rng.Dispose()
. .\scripts\load-env.ps1
.\mvnw.cmd spring-boot:run
```

**Spring Boot ne charge pas automatiquement `.env`.** Le script lit des affectations `NOM=valeur` et les place dans l'environnement du processus PowerShell courant ; il n'execute pas leur contenu. Sous Linux/macOS : exporter les variables du tableau ci-dessous dans votre shell ou gestionnaire de secrets, puis `./mvnw spring-boot:run`. Ne jamais committer `.env`. Aucun secret n'est fourni par defaut.

## Variables et profils

| Variable                     | Usage                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| SPRING_PROFILES_ACTIVE       | dev (defaut), test, staging ou prod ; un profil par environnement                                                 |
| DB_URL                       | URL JDBC locale ou RDS ; en staging/prod utiliser TLS avec verification (`sslMode=VERIFY_IDENTITY`)               |
| DB_USERNAME / DB_PASSWORD    | Identifiants MySQL obligatoires                                                                                   |
| JWT_SECRET                   | Secret Base64 d'au moins 32 octets aleatoires obligatoire                                                         |
| JWT_EXPIRATION               | Duree strictement positive en secondes, 3600 par defaut                                                           |
| STORAGE_TYPE                 | local ou s3 ; staging/prod imposent s3                                                                            |
| STORAGE_LOCAL_PATH           | ./var/resumes par defaut, repertoire prive                                                                        |
| AWS_REGION / AWS_S3_BUCKET   | Region et bucket S3 existant prive                                                                                |
| CORS_ALLOWED_ORIGINS         | Origines separees par virgules, localhost:5173 par defaut en dev                                                  |
| SERVER_PORT                  | 8081 par defaut                                                                                                   |
| ADMIN_EMAIL / ADMIN_PASSWORD | Initialisation facultative du premier administrateur ; mot de passe de 12 caracteres minimum et 72 octets maximum |

Les fichiers `application-staging.yml` et `application-prod.yml` sont independants. Fournir leurs variables via l'environnement du processus. Hibernate valide le schema ; Flyway applique les migrations versionnees. Ne pas modifier une migration deja appliquee : ajouter V2, V3, etc. Pour les futures mises a jour progressives, preferer les migrations additives et separer les suppressions de colonnes des changements de code.

Le premier administrateur est cree uniquement si aucun ADMIN n'existe et si les deux variables ADMIN sont valides. Des variables partielles/invalides provoquent un echec de demarrage. Retirer ces variables apres initialisation. Les redemarrages ne reinitialisent pas les mots de passe. Lors du tout premier demarrage, lancer une seule instance pour cette initialisation ; une collision concurrente est bloquee par l'unicite de l'email. Les inscriptions publiques ADMIN et SUPERVISOR sont refusees.

## Roles et regles

Les comptes publics sont PENDING. Seuls ACTIVE peuvent se connecter et utiliser un token. L'etat du compte et la version de session sont relus en base a chaque requete ; desactivation et changement de mot de passe invalident immediatement les anciens tokens, y compris apres reactivation. BCrypt coute 12. Il n'y a pas de refresh token ; se reconnecter apres expiration ou changement de mot de passe.

Comptes : PENDING → ACTIVE / REJECTED ; ACTIVE → DISABLED ; DISABLED → ACTIVE ; REJECTED terminal. Les comptes administrateurs sont proteges des changements de statut par cette API.

Offres : creation et modification impliquent PENDING ; ADMIN choisit PUBLISHED ou REJECTED ; une offre REJECTED peut etre resoumise. Une offre PUBLISHED peut etre fermee par son entreprise ou ADMIN. Toute modification d'une offre non fermee impose une nouvelle validation. Suppression par son entreprise seulement si non publiee et sans candidatures. Les listes etudiantes excluent les offres expirees ; une offre publiee expiree reste consultable individuellement, mais ne permet plus de candidature ni d'acceptation.

Candidatures : PENDING → ACCEPTED / REJECTED par l'entreprise proprietaire ; PENDING → WITHDRAWN par l'etudiant. Le CV est obligatoire pour postuler. Une paire etudiant/offre ne peut jamais etre reutilisee, meme apres retrait. Acceptation uniquement pour une offre publiee non expiree et un etudiant actif. Un stage NOT_STARTED ou IN_PROGRESS bloque un autre stage actif ; COMPLETED libere cette contrainte. Aucun rejet automatique des autres candidatures : une acceptation incompatible renvoie 409.

Stages : NOT_STARTED → IN_PROGRESS → COMPLETED, par l'encadrant affecte ou ADMIN. Encadrant actif obligatoire pour l'affectation et affectation obligatoire avant demarrage. Seul l'encadrant affecte ajoute des observations, avant completion. L'etudiant lit ses stages et observations ; l'encadrant lit seulement ceux qui lui sont affectes.

Concurrence : verrous pessimistes sur etudiant/offre/candidature et stage, versions JPA, contraintes uniques email, candidature, stage par candidature, stage actif par etudiant. L'ordre etudiant → offre → candidature serialise les acceptations concurrentes et les doubles candidatures ; les autres conflits SQL renvoient 409. Les FK empechent les suppressions orphelines.

## API REST

Toutes les routes `/api` requierent `Authorization: Bearer <token>`, sauf register/login. Pagination : `page=0&size=20&sort=id&direction=DESC`, taille 1..100 ; tri autorise sur id, createdAt, updatedAt. Pages : `{content,page,size,totalElements,totalPages}`. Erreurs : `{timestamp,status,message,errors}` pour les erreurs applicatives ; les erreurs du filtre JWT utilisent la meme enveloppe. 400 validation, 401 authentification, 403 autorisation, 404 absent, 409 conflit, 413 taille multipart.

| Methode     | Route                                                                                   | Acces / action                                        |
| ----------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| POST        | /api/auth/register                                                                      | Public : STUDENT ou COMPANY, retourne 201             |
| POST        | /api/auth/login                                                                         | Public : email/password → accessToken                 |
| GET, PUT    | /api/users/me                                                                           | Profil connecte                                       |
| PUT         | /api/users/me/password                                                                  | currentPassword/newPassword, 204                      |
| GET, PUT    | /api/students/me                                                                        | Profil etudiant                                       |
| GET, PUT    | /api/companies/me                                                                       | Profil entreprise                                     |
| GET, PUT    | /api/supervisors/me                                                                     | Profil encadrant                                      |
| GET         | /api/supervisors/me/students                                                            | Etudiants affectes pagines                            |
| GET         | /api/offers                                                                             | Recherche q, location, specialization, status, mine   |
| GET         | /api/offers/{id}                                                                        | Offre publiee ou proprietaire/admin                   |
| POST        | /api/offers                                                                             | Entreprise, creation 201                              |
| PUT, DELETE | /api/offers/{id}                                                                        | Entreprise proprietaire, DELETE 204                   |
| POST        | /api/offers/{id}/submit                                                                 | Resoumission apres refus                              |
| PATCH       | /api/offers/{id}/status                                                                 | Fermer (proprietaire) ou moderation ADMIN             |
| GET, POST   | /api/applications                                                                       | Liste selon role (status, offerId) ou candidature 201 |
| GET         | /api/applications/{id}                                                                  | Etudiant proprietaire, entreprise de l'offre, ADMIN   |
| PATCH       | /api/applications/{id}/status                                                           | Retrait ou decision entreprise                        |
| GET         | /api/internships                                                                        | Liste selon role, filtre status                       |
| GET         | /api/internships/{id}                                                                   | Etudiant, encadrant affecte, ADMIN                    |
| PATCH       | /api/internships/{id}/status                                                            | Encadrant affecte ou ADMIN                            |
| GET, POST   | /api/internships/{id}/follow-ups                                                        | Lecture autorisee, ajout par encadrant 201            |
| PUT, DELETE | /api/resumes/me                                                                         | Etudiant, multipart file ; DELETE 204                 |
| GET         | /api/resumes/students/{studentId}                                                       | Metadonnees avec autorisation                         |
| GET         | /api/resumes/students/{studentId}/download                                              | PDF prive en piece jointe                             |
| GET         | /api/admin/users                                                                        | q, role, status, pagination                           |
| PATCH       | /api/admin/users/{id}/status                                                            | Validation/refus/activation/desactivation             |
| POST        | /api/admin/supervisors                                                                  | Creation encadrant actif 201                          |
| GET         | /api/admin/offers                                                                       | Toutes les offres, filtre status                      |
| PATCH       | /api/admin/offers/{id}/status                                                           | Validation/refus                                      |
| GET         | /api/admin/applications                                                                 | Toutes les candidatures, filtre status                |
| PATCH       | /api/admin/internships/{id}/supervisor                                                  | Affectation via supervisorId                          |
| GET         | /api/admin/statistics                                                                   | Comptages globaux                                     |
| GET         | /actuator/health, /actuator/health/liveness, /actuator/health/readiness, /actuator/info | Sondes publiques sans details internes                |

## CV et stockage

Limite 5 Mio, MIME `application/pdf`, signature PDF et parsing PDFBox obligatoires. Les liens HTTP(S), e-mail, telephone et la navigation interne sont acceptes. Les documents chiffres, vides, avec scripts, actions automatiques externes, actions chainees, pieces jointes, formulaires ou annotations autres que les liens sont refuses. Les actions sont aussi recherchees dans les objets accessibles du document, dont les signets. Un message precise le motif du refus. Les noms d'origine ne sont pas utilises : `cv.pdf` pour l'affichage et UUID.pdf pour le stockage. Les chemins arbitraires et liens symboliques vers les fichiers sont refuses en local. Proteger le repertoire configure contre les ecritures par des tiers.

Le telechargement passe toujours par l'API. L'etudiant consulte son CV, ADMIN tous les CV, une entreprise seulement les CV des etudiants ayant postule a ses offres, un encadrant seulement ceux des etudiants affectes. Le CV consulte est le CV courant ; il n'y a pas de copie figee par candidature. Reponse `attachment`, `Cache-Control: no-store`. Pas d'URL publique ni de stockage binaire en base.

Remplacement : nouveau fichier unique, metadonnees modifiees dans la transaction ; apres commit, suppression de l'ancien fichier ; apres rollback, suppression du nouveau. Suppression : retrait des metadonnees puis effacement du fichier apres commit. Une panne du stockage pendant ce nettoyage laisse un objet orphelin prive et un avertissement sans identifiants dans les logs ; prevoir un nettoyage operationnel des objets orphelins. Pas de transaction distribuee entre MySQL et S3.

Pour S3, renseigner STORAGE_TYPE=s3 et les variables AWS, utiliser un bucket **preexistant prive**, Block Public Access, chiffrement et une politique IAM limitee a GetObject/PutObject/DeleteObject sur le prefixe/bucket approprie. Le SDK utilise sa chaine standard, dont les roles IAM EKS via STS. Aucun identifiant AWS dans le depot et aucune ressource AWS creee. Les fichiers sont transferes via le backend ; les URL presignees ne sont pas necessaires ici.

## Tests et couverture

```powershell
.\mvnw.cmd test          # tests unitaires, stockage et MockMvc/H2 + migrations
.\mvnw.cmd clean verify  # ajoute les memes parcours sur MySQL 8.4 Testcontainers
```

Les tests utilisent des secrets JWT aleatoires ephemeres, jamais des identifiants reels. Les parcours verifient authentification, validation de compte, profils, roles, moderation d'offres, candidatures, transitions, affectation, stages, CV et acces croises. Tests unitaires Mockito pour les regles sensibles. Les tests MySQL ne sont pas silencieusement ignores sans Docker : le build echoue si Docker n'est pas disponible. H2 accelere les tests courants, MySQL reste la reference.

JaCoCo : `target/site/jacoco/index.html`, rapports XML/CSV, seuil de 80 % des lignes du package service impose pendant verify. Une couverture insuffisante fait echouer le build. Les rapports XML JUnit et JaCoCo sont exploitables par une future analyse SonarQube. Aucun service SonarQube configure.

Pour lancer le JAR apres verification :

```powershell
. .\scripts\load-env.ps1
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

## Postman

Importer `postman/gestion-stages.postman_collection.json` et `postman/local.postman_environment.json`. Renseigner localement `password`, `adminEmail`, une date future `offerDeadline`, puis les IDs utiles. Les connexions memorisent automatiquement accessToken et l'ID du role. La liste des stages memorise internshipId et la date limite d'exemple est initialisee a un mois dans le futur. Chaque requete a une assertion de statut et un exemple de reponse indicatif ; les DTO Java constituent la reference. La collection propose des operations alternatives (accepter/refuser, retirer/accepter) : elle se teste manuellement selon l'etat, pas par un lancement aveugle de toutes les requetes dans l'ordre.

Parcours conseille : inscrire entreprise et etudiant ; connecter ADMIN et valider les comptes ; creer un encadrant ; connecter entreprise et creer une offre ; connecter ADMIN et la publier ; connecter etudiant et choisir un PDF via form-data `file`, postuler ; connecter entreprise et accepter ; lister les stages avec ADMIN pour relever internshipId ; affecter supervisorId ; connecter encadrant, ajouter une observation puis faire avancer le stage. Reconnecter chaque role avant ses operations ; ne pas exporter les valeurs sensibles de l'environnement Postman.

## Exploitation et limites

API stateless, tokens controles en base pour revocation immediate, pas de session HTTP. S3 requis en staging/prod pour plusieurs replicas. Port configurable, arret gracieux 30 s, pool MySQL maximum 10 connexions par replica ; dimensionner le total avec RDS. Logs console seulement. Liveness depend uniquement de l'etat interne ; readiness inclut la connectivite MySQL. Readiness ne sonde pas S3 : une panne stockage affecte les routes CV ; l'etat MySQL et l'initialisation Spring determinent la disponibilite globale.

Terminer TLS et limiter les tentatives de connexion au niveau de l'entree reseau lors de l'industrialisation. Cette livraison n'inclut ni recuperation de mot de passe par email, ni verification d'adresse email, ni antivirus externe, ni infrastructure/deploiement, car ces services ne figurent pas dans le perimetre. Aucune validation S3 avec un vrai compte AWS n'est effectuee.

## Certificats Maven sous Windows

Si Maven echoue avec `PKIX path building failed` alors que Windows fait confiance au certificat de votre reseau, utiliser le magasin Windows sans desactiver TLS :

```powershell
$env:MAVEN_OPTS = "$env:MAVEN_OPTS -Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE"
.\mvnw.cmd clean verify
```

Cette option concerne Windows uniquement. Sur un autre OS, configurer un truststore approuve par votre organisation. Ne pas desactiver la verification des certificats. Certains depots optionnels declares par Flyway peuvent retourner 401 lors de la recherche de metadonnees ; les artefacts necessaires sont resolves depuis Maven Central.
