import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { adminApi, applicationApi, offerApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';
import { useAction } from '../../hooks/useAction';
import { usePagination } from '../../hooks/usePagination';
import {
  BackLink,
  ConfirmAction,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  Table,
} from '../../components/ui';
import { ResumeActions } from '../../components/ResumeActions';
import { formatDate, routeId } from '../../utils/format';
import type { ApplicationStatus } from '../../types/domain';

export function ApplicationsPage() {
  const { user } = useAuth();
  const root = rolePaths[user!.role];
  const pagination = usePagination();
  const status = (pagination.params.get('statut') || undefined) as ApplicationStatus | undefined;
  const offerId = routeId(pagination.params.get('offre') || undefined) || undefined;
  const query = useQuery({
    queryKey: ['applications', user!.id, pagination.page, status, offerId],
    queryFn: () =>
      user!.role === 'ADMIN'
        ? adminApi.applications({ page: pagination.page, size: pagination.size, status })
        : applicationApi.list({ page: pagination.page, size: pagination.size, status, offerId }),
  });
  return (
    <>
      <PageHeader
        eyebrow="CHAQUE RENCONTRE COMPTE"
        title={
          user!.role === 'STUDENT'
            ? 'Mes candidatures'
            : user!.role === 'COMPANY'
              ? 'Candidatures reçues'
              : 'Candidatures'
        }
        description={
          user!.role === 'STUDENT'
            ? 'Gardez une vue claire sur vos démarches et leurs prochaines étapes.'
            : 'Retrouvez les candidatures et les décisions associées.'
        }
      />
      <div className="toolbar">
        <select
          aria-label="Filtrer les candidatures par statut"
          value={status ?? ''}
          onChange={(e) => pagination.setFilter('statut', e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="PENDING">En attente</option>
          <option value="ACCEPTED">Acceptées</option>
          <option value="REJECTED">Refusées</option>
          <option value="WITHDRAWN">Retirées</option>
        </select>
        {user!.role !== 'ADMIN' && (
          <input
            type="number"
            min={1}
            aria-label="Filtrer par numéro d’offre"
            placeholder="N° de l’offre"
            value={pagination.params.get('offre') ?? ''}
            onChange={(e) => pagination.setFilter('offre', e.target.value)}
          />
        )}
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.data.content.length ? (
        <section className="panel">
          <Table
            caption="Liste des candidatures"
            headers={[
              'Candidature',
              'Offre',
              ...(user!.role === 'STUDENT' ? [] : ['Étudiant']),
              'Date de dépôt',
              'Statut',
              'Détails',
            ]}
          >
            {query.data.content.map((application) => (
              <tr key={application.id}>
                <td>
                  <strong>N°{application.id}</strong>
                </td>
                <td>
                  <Link to={`${root}/offres/${application.offerId}`}>
                    Offre n°{application.offerId}
                  </Link>
                </td>
                {user!.role !== 'STUDENT' && <td>Étudiant n°{application.studentId}</td>}
                <td>{formatDate(application.createdAt)}</td>
                <td>
                  <StatusBadge status={application.status} />
                </td>
                <td>
                  <Link
                    className="table-link"
                    aria-label={`Consulter la candidature ${application.id}`}
                    to={`${root}/candidatures/${application.id}`}
                  >
                    <ArrowUpRight size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination data={query.data} onPage={pagination.setPage} />
        </section>
      ) : (
        <EmptyState
          title="Aucune candidature à afficher"
          description={
            user!.role === 'STUDENT'
              ? 'Explorez les offres et envoyez votre première candidature.'
              : 'Les candidatures correspondant à vos critères apparaîtront ici.'
          }
          action={
            user!.role === 'STUDENT' ? (
              <Link className="button button-primary" to={`${root}/offres`}>
                Explorer les offres
              </Link>
            ) : undefined
          }
        />
      )}
    </>
  );
}
export function ApplicationDetailPage() {
  const { id } = useParams();
  const applicationId = routeId(id);
  const { user } = useAuth();
  const root = rolePaths[user!.role];
  const query = useQuery({
    queryKey: ['application', applicationId],
    queryFn: () => applicationApi.get(applicationId),
    enabled: !!applicationId,
  });
  const offer = useQuery({
    queryKey: ['offer', query.data?.offerId],
    queryFn: () => offerApi.get(query.data!.offerId),
    enabled: !!query.data?.offerId,
    retry: false,
  });
  const decision = useAction(
    (status: ApplicationStatus) => applicationApi.status(applicationId, status),
    'La candidature a été mise à jour.',
  );
  if (!applicationId) return <EmptyState title="Candidature introuvable" />;
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const application = query.data;
  return (
    <>
      <BackLink to={`${root}/candidatures`} />
      <PageHeader
        eyebrow={`CANDIDATURE N°${application.id}`}
        title={offer.data?.title ?? `Candidature à l’offre n°${application.offerId}`}
        description={`Déposée le ${formatDate(application.createdAt)}`}
        action={<StatusBadge status={application.status} />}
      />
      <div className="detail-grid">
        <section className="panel">
          <h2>La candidature</h2>
          {user!.role !== 'STUDENT' && (
            <p className="muted">
              Étudiant n°{application.studentId}. Le nom et les coordonnées du candidat ne sont pas
              exposés à l’entreprise par cette API.
            </p>
          )}
          <h3 className="small-heading">Motivation</h3>
          <p className="preserve-lines">
            {application.motivation || 'Aucun message de motivation joint.'}
          </p>
          {offer.data && (
            <div className="detail-facts">
              <div>
                <span>
                  Entreprise<strong>{offer.data.companyName}</strong>
                </span>
              </div>
              <div>
                <span>
                  Lieu<strong>{offer.data.location}</strong>
                </span>
              </div>
              <div>
                <span>
                  Offre
                  <strong>
                    <Link to={`${root}/offres/${offer.data.id}`}>Consulter le projet</Link>
                  </strong>
                </span>
              </div>
            </div>
          )}
          {offer.isError && (
            <p className="muted">
              Le détail de l’offre n’est plus accessible à votre compte ; la candidature reste
              consultable.
            </p>
          )}
        </section>
        <aside className="panel">
          <h2>{user!.role === 'STUDENT' ? 'Suivre ma démarche' : 'Documents et décision'}</h2>
          {(user!.role === 'COMPANY' || user!.role === 'ADMIN') && (
            <ResumeActions studentId={application.studentId} />
          )}{' '}
          {application.status === 'PENDING' && user!.role === 'STUDENT' && (
            <ConfirmAction
              title="Retirer cette candidature ?"
              description="Cette décision est définitive : vous ne pourrez pas postuler à nouveau à cette même offre."
              label="Retirer ma candidature"
              variant="danger"
              onConfirm={() => decision.mutateAsync('WITHDRAWN')}
            />
          )}{' '}
          {application.status === 'PENDING' && user!.role === 'COMPANY' && (
            <div className="stack">
              <ConfirmAction
                title="Accepter cette candidature ?"
                description="Un stage sera créé pour cet étudiant. L’offre doit être publiée et non expirée ; un stage actif incompatible bloquera la décision."
                label="Accepter la candidature"
                variant="primary"
                onConfirm={() => decision.mutateAsync('ACCEPTED')}
              />
              <ConfirmAction
                title="Refuser cette candidature ?"
                description="Cette décision est définitive et sera visible par l’étudiant."
                label="Refuser la candidature"
                variant="danger"
                onConfirm={() => decision.mutateAsync('REJECTED')}
              />
            </div>
          )}
          {application.status !== 'PENDING' && (
            <p className="muted">
              Cette candidature a déjà été traitée. Son statut ne peut plus être modifié.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
