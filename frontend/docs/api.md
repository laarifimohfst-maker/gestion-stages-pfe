# Contrat d’intégration React / Spring Boot

Les contrats proviennent des controllers, `Requests`, `Responses`, enums et services lus dans le backend, ainsi que de son README et de sa collection Postman. Base commune : `VITE_API_BASE_URL`, incluant `/api`. Les paramètres inutilisés sont omis plutôt que transformés en valeurs fictives.

| Service        | Méthodes et routes (après `/api`)                                                                                   | Usage                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| authApi        | POST `/auth/register`, POST `/auth/login`                                                                           | Inscription STUDENT/COMPANY, session JWT                          |
| userApi        | GET/PUT `/users/me`, PUT `/users/me/password`                                                                       | Profil canonique, actualisation de session, mot de passe          |
| studentApi     | GET/PUT `/students/me`                                                                                              | Alias du profil étudiant ; mise à jour utilisée par le formulaire |
| companyApi     | GET/PUT `/companies/me`                                                                                             | Profil entreprise                                                 |
| supervisorApi  | GET/PUT `/supervisors/me`, GET `/supervisors/me/students`                                                           | Profil et étudiants affectés                                      |
| offerApi       | GET/POST `/offers`, GET/PUT/DELETE `/offers/:id`, POST `/offers/:id/submit`, PATCH `/offers/:id/status`             | Recherche et gestion des offres                                   |
| applicationApi | GET/POST `/applications`, GET `/applications/:id`, PATCH `/applications/:id/status`                                 | Dépôt, détail, retrait et décisions                               |
| internshipApi  | GET `/internships`, GET `/internships/:id`, PATCH `/internships/:id/status`, GET/POST `/internships/:id/follow-ups` | Stages et observations                                            |
| resumeApi      | PUT/DELETE `/resumes/me`, GET `/resumes/students/:id`, GET `/resumes/students/:id/download`                         | Fichier multipart `file`, métadonnées et Blob privé               |
| adminApi       | GET `/admin/users`, PATCH `/admin/users/:id/status`, POST `/admin/supervisors`                                      | Comptes et encadrants                                             |
| adminApi       | GET `/admin/offers`, PATCH `/admin/offers/:id/status`, GET `/admin/applications`                                    | Comptages et modération                                           |
| adminApi       | PATCH `/admin/internships/:id/supervisor`, GET `/admin/statistics`                                                  | Affectations et statistiques                                      |

Les GET de profils spécialisés restent disponibles dans les services, mais l’authentification charge le profil canonique `/users/me`, qui retourne le même `UserView`. Il n’est pas nécessaire de dupliquer ces lectures pour afficher le profil. Les pages administratives d’offres utilisent également `/offers` avec le rôle ADMIN pour bénéficier de la recherche disponible sur cette route ; `/admin/offers` sert notamment au comptage global.

## Requêtes

- Register : `{name,email,password,role}` ; aucune confirmation de mot de passe dans le JSON.
- Login : `{email,password}`.
- Profile : `{name,school?,specialization?,sector?,website?,address?,department?}` ; ni email, ni rôle, ni statut modifiables.
- Password : `{currentPassword,newPassword}` ; réponse 204.
- Offer : `{title,description,location,specialization,deadline}` ; `deadline` au format `YYYY-MM-DD`.
- Apply : `{offerId,motivation}`.
- Transitions : `{status}` avec les enums exacts du serveur.
- Affectation : `{supervisorId}` ; la ressource visée est le stage, pas une route fictive d’étudiant.
- Observation : `{observation}`.
- CV : `FormData` avec une partie `file`, sans imposer un boundary multipart manuellement.

## Pagination et filtres

Réponse : `{content,page,size,totalElements,totalPages}`. L’interface envoie `page` à partir de 0 et `size` entre 1 et 100. Les champs de tri autorisés côté serveur sont `id`, `createdAt`, `updatedAt` avec ASC/DESC.

Offres : `q`, `location`, `specialization`, `status`, `mine`. Les listes entreprise envoient `mine=true`. Utilisateurs ADMIN : `q`, `role`, `status`. Candidatures : `status`, `offerId` (le filtre d’offre n’existe pas sur l’alias ADMIN). Stages : `status`. Les observations sont paginées par stage.

## États et permissions

| Domaine     | Valeurs échangées                      |
| ----------- | -------------------------------------- |
| Compte      | PENDING, ACTIVE, REJECTED, DISABLED    |
| Offre       | PENDING, PUBLISHED, REJECTED, CLOSED   |
| Candidature | PENDING, ACCEPTED, REJECTED, WITHDRAWN |
| Stage       | NOT_STARTED, IN_PROGRESS, COMPLETED    |

Les libellés visibles sont français ; les valeurs envoyées restent inchangées. Les comptes non actifs n’obtiennent pas de session utilisable. La signature et les autorisations sont contrôlées par Spring Security. Une acceptation crée le stage côté serveur, sans appel de création de stage inventé par le frontend.

## Erreurs et fichiers

Les erreurs JSON sont normalisées en `ApiError(status,message,fields)`. Une erreur réseau affiche une invitation à vérifier le service. Les erreurs 400/409 expliquent la demande ou la transition refusée ; 401 protégée ferme la session ; 403 conserve la session et affiche le refus ; 404 affiche l’absence ; 413 indique la taille PDF ; les erreurs 5xx masquent les messages internes. Les champs Bean Validation sont signalés avec des libellés français sans reprendre de valeurs sensibles.

Les réponses 204 ne sont pas interprétées comme des objets JSON. Les téléchargements utilisent `responseType: 'blob'`, une vérification MIME et une URL Blob temporaire. Les erreurs de téléchargement ne publient aucun lien externe. Le contenu complet du PDF reste validé par PDFBox côté backend.

Les données non exposées (dates du stage, nom d’encadrant pour l’étudiant, identité privée des candidats, entreprise du stage côté encadrant) sont décrites explicitement dans le README. Aucun endpoint n’a été ajouté ou modifié dans le backend.
