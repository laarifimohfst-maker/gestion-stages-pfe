import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, GraduationCap, MessageSquarePlus } from 'lucide-react';
import {
  adminApi,
  allPages,
  applicationApi,
  internshipApi,
  offerApi,
  supervisorApi,
} from '../../api';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';
import { useAction } from '../../hooks/useAction';
import { usePagination } from '../../hooks/usePagination';
import {
  BackLink,
  Button,
  ConfirmAction,
  EmptyState,
  ErrorState,
  FormError,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  Table,
} from '../../components/ui';
import { ResumeActions } from '../../components/ResumeActions';
import { formatDate, routeId } from '../../utils/format';
import { observationSchema } from '../../utils/validation';
import type { InternshipStatus } from '../../types/domain';

export function InternshipsPage() {
  const { user } = useAuth();
  const pagination = usePagination();
  const root = rolePaths[user!.role];
  const status = (pagination.params.get('statut') || undefined) as InternshipStatus | undefined;
  const query = useQuery({
    queryKey: ['internships', user!.id, pagination.page, status],
    queryFn: () => internshipApi.list({ page: pagination.page, size: pagination.size, status }),
  });
  return (
    <>
      <PageHeader
        eyebrow="LES PROJETS PRENNENT VIE"
        title={
          user!.role === 'STUDENT'
            ? 'Mon parcours de stage'
            : user!.role === 'ADMIN'
              ? 'Stages & affectations'
              : 'Suivi des stages'
        }
        description={
          user!.role === 'STUDENT'
            ? 'Retrouvez votre stage et les observations de votre encadrant.'
            : 'Accompagnez les étudiants et gardez le fil de leur progression.'
        }
      />
      <div className="toolbar">
        <select
          aria-label="Filtrer les stages par statut"
          value={status ?? ''}
          onChange={(e) => pagination.setFilter('statut', e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="NOT_STARTED">À démarrer</option>
          <option value="IN_PROGRESS">En cours</option>
          <option value="COMPLETED">Terminés</option>
        </select>
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.data.content.length ? (
        <section className="panel">
          <Table
            caption="Liste des stages"
            headers={['Stage', 'Étudiant', 'Encadrant', 'Statut', 'Détails']}
          >
            {query.data.content.map((stage) => (
              <tr key={stage.id}>
                <td>
                  <strong>Stage n°{stage.id}</strong>
                </td>
                <td>Étudiant n°{stage.studentId}</td>
                <td>{stage.supervisorId ? `Encadrant n°${stage.supervisorId}` : 'Non affecté'}</td>
                <td>
                  <StatusBadge status={stage.status} />
                </td>
                <td>
                  <Link
                    className="table-link"
                    to={`${root}/stages/${stage.id}`}
                    aria-label={`Consulter le stage ${stage.id}`}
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
          title={
            user!.role === 'STUDENT' ? 'Votre stage se prépare encore.' : 'Aucun stage à afficher.'
          }
          description={
            user!.role === 'STUDENT'
              ? 'L’acceptation d’une candidature créera automatiquement votre stage.'
              : 'Les stages correspondant à votre rôle et à vos critères apparaîtront ici.'
          }
        />
      )}
    </>
  );
}
export function InternshipDetailPage() {
  const { id } = useParams();
  const stageId = routeId(id);
  const { user } = useAuth();
  const root = rolePaths[user!.role];
  const pagination = usePagination();
  const stage = useQuery({
    queryKey: ['internship', stageId],
    queryFn: () => internshipApi.get(stageId),
    enabled: !!stageId,
  });
  const observations = useQuery({
    queryKey: ['follow-ups', stageId, pagination.page],
    queryFn: () => internshipApi.followUps(stageId, { page: pagination.page, size: 8 }),
    enabled: !!stage.data,
  });
  const application = useQuery({
    queryKey: ['stage-application', stage.data?.applicationId],
    queryFn: () => applicationApi.get(stage.data!.applicationId),
    enabled: !!stage.data && user!.role !== 'SUPERVISOR',
    retry: false,
  });
  const offer = useQuery({
    queryKey: ['offer', application.data?.offerId],
    queryFn: () => offerApi.get(application.data!.offerId),
    enabled: !!application.data,
    retry: false,
  });
  const people = useQuery({
    queryKey: ['stage-people', user!.role],
    queryFn: () =>
      user!.role === 'ADMIN'
        ? allPages((params) => adminApi.users(params))
        : allPages(supervisorApi.students),
    enabled: user!.role === 'ADMIN' || user!.role === 'SUPERVISOR',
  });
  const form = useForm<z.infer<typeof observationSchema>>({
    resolver: zodResolver(observationSchema),
    defaultValues: { observation: '' },
  });
  const observe = useAction(
    ({ observation }: { observation: string }) => internshipApi.observe(stageId, observation),
    'Votre observation a été ajoutée.',
    () => form.reset(),
  );
  const update = useAction(
    (status: InternshipStatus) => internshipApi.status(stageId, status),
    'Le statut du stage a été mis à jour.',
  );
  const [selectedSupervisor, setSelectedSupervisor] = useState('');
  const assign = useAction(
    (supervisorId: number) => adminApi.assign(stageId, supervisorId),
    'L’encadrant a été affecté au stage.',
  );
  if (!stageId) return <EmptyState title="Stage introuvable" />;
  if (stage.isPending) return <LoadingState />;
  if (stage.isError) return <ErrorState error={stage.error} retry={() => void stage.refetch()} />;
  const record = stage.data;
  const student = people.data?.find((p) => p.id === record.studentId);
  const supervisor = people.data?.find((p) => p.id === record.supervisorId);
  const next =
    record.status === 'NOT_STARTED'
      ? 'IN_PROGRESS'
      : record.status === 'IN_PROGRESS'
        ? 'COMPLETED'
        : null;
  return (
    <>
      <BackLink to={`${root}/stages`} />
      <PageHeader
        eyebrow={`STAGE N°${record.id}`}
        title={
          offer.data?.title ??
          `Le parcours de ${student?.name ?? `l’étudiant n°${record.studentId}`}`
        }
        action={<StatusBadge status={record.status} />}
      />
      <div className="detail-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-heading">
              <GraduationCap size={21} />
              <h2>Informations du stage</h2>
            </div>
            <dl className="definition-list">
              <div>
                <dt>Étudiant</dt>
                <dd>
                  {student?.name ??
                    (user!.role === 'STUDENT' ? user!.name : `Étudiant n°${record.studentId}`)}
                </dd>
              </div>
              <div>
                <dt>Entreprise d’accueil</dt>
                <dd>
                  {offer.data?.companyName ??
                    'Information non exposée à votre rôle ou offre inaccessible'}
                </dd>
              </div>
              <div>
                <dt>Encadrant</dt>
                <dd>
                  {supervisor?.name ??
                    (record.supervisorId
                      ? `Encadrant n°${record.supervisorId}`
                      : 'Affectation à venir')}
                </dd>
              </div>
              <div>
                <dt>Dates de stage</dt>
                <dd>Non communiquées par le service</dd>
              </div>
              <div>
                <dt>Candidature d’origine</dt>
                <dd>
                  {user!.role === 'SUPERVISOR' ? (
                    `N°${record.applicationId}`
                  ) : (
                    <Link to={`${root}/candidatures/${record.applicationId}`}>
                      Candidature n°{record.applicationId}
                    </Link>
                  )}
                </dd>
              </div>
            </dl>
            {user!.role !== 'STUDENT' && <ResumeActions studentId={record.studentId} />}
          </section>
          <section className="panel">
            <div className="panel-heading">
              <h2>Le fil du suivi</h2>
              <span className="muted">Observations de l’encadrant</span>
            </div>
            {observations.isPending ? (
              <LoadingState />
            ) : observations.isError ? (
              <ErrorState error={observations.error} retry={() => void observations.refetch()} />
            ) : observations.data.content.length ? (
              <>
                <ol className="timeline">
                  {observations.data.content.map((observation) => (
                    <li key={observation.id}>
                      <span className="timeline-dot" />
                      <div>
                        <header>
                          <strong>
                            {people.data?.find((p) => p.id === observation.authorId)?.name ??
                              `Encadrant n°${observation.authorId}`}
                          </strong>
                          <time dateTime={observation.createdAt}>
                            {formatDate(observation.createdAt)}
                          </time>
                        </header>
                        <p className="preserve-lines">{observation.observation}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Pagination data={observations.data} onPage={pagination.setPage} />
              </>
            ) : (
              <EmptyState
                title="Le suivi commence ici."
                description="Les observations de votre encadrant apparaîtront au fil du projet."
              />
            )}
          </section>
        </div>
        <aside className="stack">
          {user!.role === 'ADMIN' && record.status !== 'COMPLETED' && (
            <section className="panel">
              <h2>Affecter un encadrant</h2>
              <p className="muted">L’affectation est liée à ce stage et à son étudiant.</p>
              {people.isPending ? (
                <LoadingState />
              ) : people.isError ? (
                <ErrorState error={people.error} />
              ) : (
                <>
                  <div className="field">
                    <label htmlFor="supervisor-select">Encadrant actif</label>
                    <select
                      id="supervisor-select"
                      value={selectedSupervisor}
                      onChange={(e) => setSelectedSupervisor(e.target.value)}
                    >
                      <option value="">Choisir un encadrant</option>
                      {people.data
                        ?.filter((p) => p.role === 'SUPERVISOR' && p.status === 'ACTIVE')
                        .map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.name} — {person.email}
                          </option>
                        ))}
                    </select>
                  </div>
                  <ConfirmAction
                    title="Confirmer cette affectation ?"
                    description="L’encadrant choisi pourra consulter et suivre le stage de cet étudiant."
                    label={
                      record.supervisorId ? 'Modifier l’affectation' : 'Affecter cet encadrant'
                    }
                    variant="primary"
                    disabled={!selectedSupervisor}
                    onConfirm={() => assign.mutateAsync(Number(selectedSupervisor))}
                  />
                </>
              )}
            </section>
          )}
          {(user!.role === 'SUPERVISOR' || user!.role === 'ADMIN') && next && (
            <section className="panel">
              <h2>Faire avancer le stage</h2>
              {!record.supervisorId ? (
                <p className="info-banner">
                  Un encadrant doit être affecté avant de démarrer le stage.
                </p>
              ) : (
                <ConfirmAction
                  title={
                    next === 'IN_PROGRESS'
                      ? 'Démarrer ce stage ?'
                      : 'Marquer ce stage comme terminé ?'
                  }
                  description={
                    next === 'COMPLETED'
                      ? 'Les nouvelles observations et les changements de statut ne seront plus possibles.'
                      : 'Le stage passera à l’état « En cours ».'
                  }
                  label={next === 'IN_PROGRESS' ? 'Démarrer le stage' : 'Terminer le stage'}
                  variant="primary"
                  onConfirm={() => update.mutateAsync(next)}
                />
              )}
            </section>
          )}
          {user!.role === 'SUPERVISOR' && record.status !== 'COMPLETED' && (
            <section className="panel">
              <div className="panel-heading">
                <MessageSquarePlus size={20} />
                <h2>Ajouter une observation</h2>
              </div>
              <form
                noValidate
                onSubmit={form.handleSubmit(async (data) => {
                  try {
                    await observe.mutateAsync(data);
                  } catch {
                    /* Error displayed below. */
                  }
                })}
              >
                <div className="field">
                  <label htmlFor="observation">Votre observation *</label>
                  <textarea
                    id="observation"
                    rows={7}
                    {...form.register('observation')}
                    aria-invalid={!!form.formState.errors.observation}
                  />
                  {form.formState.errors.observation && (
                    <span className="field-error" role="alert">
                      {form.formState.errors.observation.message}
                    </span>
                  )}
                </div>
                <FormError error={observe.error} />
                <Button type="submit" pending={observe.isPending}>
                  Enregistrer l’observation
                </Button>
              </form>
            </section>
          )}{' '}
          {user!.role === 'STUDENT' && (
            <section className="panel">
              <h2>Un parcours accompagné</h2>
              <p className="muted">
                Retrouvez ici les observations de votre encadrant. Le suivi et les changements de
                statut sont réservés à l’encadrement.
              </p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
