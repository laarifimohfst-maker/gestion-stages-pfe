import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi, applicationApi, internshipApi, offerApi, supervisorApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
  Table,
} from '../../components/ui';
import { formatDate } from '../../utils/format';
import type { Application, Internship, Role } from '../../types/domain';

interface DashboardData {
  stats: { label: string; value: number; hint?: string }[];
  recent: Application[];
  stages: Internship[];
  chart?: { name: string; value: number }[];
}
async function loadDashboard(role: Role): Promise<DashboardData> {
  if (role === 'ADMIN') {
    const [stats, offers, stages, pending, recent] = await Promise.all([
      adminApi.statistics(),
      adminApi.offers({ size: 1 }),
      internshipApi.list({ size: 4 }),
      adminApi.users({ status: 'PENDING', size: 1 }),
      adminApi.applications({ size: 5 }),
    ]);
    return {
      stats: [
        { label: 'Étudiants', value: stats.students },
        { label: 'Entreprises', value: stats.companies },
        { label: 'Encadrants', value: stats.supervisors },
        {
          label: 'Offres de stage',
          value: offers.totalElements,
          hint: `${stats.publishedOffers} publiées`,
        },
        { label: 'Candidatures', value: stats.applications },
        {
          label: 'Stages',
          value: stages.totalElements,
          hint: `${stats.ongoingInternships} en cours · ${stats.completedInternships} terminés`,
        },
        { label: 'Comptes à valider', value: pending.totalElements },
      ],
      recent: recent.content,
      stages: stages.content,
      chart: [
        { name: 'Acceptées', value: stats.acceptedApplications },
        { name: 'Refusées', value: stats.rejectedApplications },
      ],
    };
  }
  if (role === 'SUPERVISOR') {
    const [students, ongoing, completed, stages] = await Promise.all([
      supervisorApi.students({ size: 1 }),
      internshipApi.list({ status: 'IN_PROGRESS', size: 1 }),
      internshipApi.list({ status: 'COMPLETED', size: 1 }),
      internshipApi.list({ size: 4 }),
    ]);
    return {
      stats: [
        { label: 'Étudiants affectés', value: students.totalElements },
        { label: 'Stages en cours', value: ongoing.totalElements },
        { label: 'Stages terminés', value: completed.totalElements },
      ],
      recent: [],
      stages: stages.content,
    };
  }
  const [all, pending, accepted, rejected] = await Promise.all([
    applicationApi.list({ size: 5 }),
    applicationApi.list({ status: 'PENDING', size: 1 }),
    applicationApi.list({ status: 'ACCEPTED', size: 1 }),
    applicationApi.list({ status: 'REJECTED', size: 1 }),
  ]);
  if (role === 'COMPANY') {
    const [offers, published, waiting, declined] = await Promise.all([
      offerApi.list({ mine: true, size: 1 }),
      offerApi.list({ mine: true, status: 'PUBLISHED', size: 1 }),
      offerApi.list({ mine: true, status: 'PENDING', size: 1 }),
      offerApi.list({ mine: true, status: 'REJECTED', size: 1 }),
    ]);
    return {
      stats: [
        { label: 'Offres créées', value: offers.totalElements },
        { label: 'Offres publiées', value: published.totalElements },
        { label: 'Offres à valider', value: waiting.totalElements },
        { label: 'Offres refusées', value: declined.totalElements },
        { label: 'Candidatures reçues', value: all.totalElements },
        { label: 'Candidatures en attente', value: pending.totalElements },
        { label: 'Candidatures acceptées', value: accepted.totalElements },
        { label: 'Candidatures refusées', value: rejected.totalElements },
      ],
      recent: all.content,
      stages: [],
    };
  }
  const [ongoing, upcoming] = await Promise.all([
    internshipApi.list({ status: 'IN_PROGRESS', size: 1 }),
    internshipApi.list({ status: 'NOT_STARTED', size: 1 }),
  ]);
  return {
    stats: [
      { label: 'Mes candidatures', value: all.totalElements },
      { label: 'En attente', value: pending.totalElements },
      { label: 'Acceptées', value: accepted.totalElements },
      { label: 'Refusées', value: rejected.totalElements },
    ],
    recent: all.content,
    stages: [...ongoing.content, ...upcoming.content],
  };
}
export function DashboardPage() {
  const { user } = useAuth();
  const root = rolePaths[user!.role];
  const query = useQuery({
    queryKey: ['dashboard', user!.id, user!.role],
    queryFn: () => loadDashboard(user!.role),
  });
  const descriptions: Record<Role, string> = {
    STUDENT: 'Chaque candidature est une nouvelle possibilité. Faisons avancer votre projet.',
    COMPANY:
      'Vos projets rencontrent les talents de demain. Retrouvez l’essentiel de votre activité.',
    SUPERVISOR: 'Accompagnez chaque étudiant, du démarrage à la réussite de son projet.',
    ADMIN: 'Un regard d’ensemble pour accompagner les parcours et les opportunités.',
  };
  if (query.isPending)
    return (
      <>
        <PageHeader title={`Bonjour, ${user!.name}.`} description="Votre espace se prépare." />
        <LoadingState />
      </>
    );
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const data = query.data;
  return (
    <>
      <PageHeader
        eyebrow="VOTRE PARCOURS EN UN COUP D’ŒIL"
        title={`Bonjour, ${user!.name}.`}
        description={descriptions[user!.role]}
        action={
          <span className="today-date">
            {new Intl.DateTimeFormat('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(new Date())}
          </span>
        }
      />
      <section className="dashboard-banner">
        <div>
          <span className="eyebrow">VOTRE PROCHAIN CHAPITRE</span>
          <h2>
            {user!.role === 'STUDENT'
              ? 'L’opportunité qui vous ressemble vous attend.'
              : user!.role === 'COMPANY'
                ? 'Un nouveau regard pour vos projets.'
                : 'De beaux parcours se construisent ensemble.'}
          </h2>
          <p>
            {user!.role === 'STUDENT'
              ? 'Explorez les offres et donnez une direction à vos ambitions.'
              : 'Retrouvez vos actions et les informations qui comptent, au même endroit.'}
          </p>
          <Link
            className="button button-white"
            to={`${root}/${user!.role === 'SUPERVISOR' ? 'stages' : user!.role === 'ADMIN' ? 'utilisateurs' : 'offres'}`}
          >
            {user!.role === 'STUDENT'
              ? 'Explorer les offres'
              : user!.role === 'COMPANY'
                ? 'Gérer mes offres'
                : user!.role === 'ADMIN'
                  ? 'Gérer les comptes'
                  : 'Suivre mes stages'}
            <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="banner-symbol" aria-hidden="true">
          <GraduationCap size={100} strokeWidth={0.8} />
          <span>
            PFE
            <br />
            CAMPUS
          </span>
        </div>
      </section>
      <div className="stats-grid">
        {data.stats.map((stat, index) => (
          <StatCard
            key={stat.label}
            {...stat}
            icon={
              index % 3 === 0 ? (
                <BriefcaseBusiness size={18} />
              ) : index % 3 === 1 ? (
                <ClipboardCheck size={18} />
              ) : (
                <Users size={18} />
              )
            }
          />
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>
              {user!.role === 'SUPERVISOR' ? 'Les stages à suivre' : 'Dernières candidatures'}
            </h2>
            <Link
              className="text-link"
              to={`${root}/${user!.role === 'SUPERVISOR' ? 'stages' : 'candidatures'}`}
            >
              Tout voir <ArrowRight size={15} />
            </Link>
          </div>
          {user!.role === 'SUPERVISOR' ? (
            data.stages.length ? (
              <div className="stage-preview-list">
                {data.stages.map((stage) => (
                  <Link key={stage.id} to={`${root}/stages/${stage.id}`}>
                    <span className="soft-icon">
                      <GraduationCap size={20} />
                    </span>
                    <div>
                      <strong>Stage n°{stage.id}</strong>
                      <small>Étudiant n°{stage.studentId}</small>
                    </div>
                    <StatusBadge status={stage.status} />
                    <ArrowRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucun stage affecté" />
            )
          ) : data.recent.length ? (
            <Table caption="Dernières candidatures" headers={['Candidature', 'Date', 'Statut', '']}>
              {data.recent.map((application) => (
                <tr key={application.id}>
                  <td>
                    <Link to={`${root}/candidatures/${application.id}`}>
                      <strong>Offre n°{application.offerId}</strong>
                      <small>Candidature n°{application.id}</small>
                    </Link>
                  </td>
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
          ) : (
            <EmptyState
              title="L’histoire reste à écrire"
              description="Vos premières candidatures apparaîtront ici."
            />
          )}
        </section>
        <aside className="panel quick-links">
          <p className="eyebrow">LE BON RÉFLEXE</p>
          <h2>
            {user!.role === 'STUDENT'
              ? 'Un profil prêt pour la prochaine occasion.'
              : 'Gardez le fil de vos projets.'}
          </h2>
          <p>
            {user!.role === 'STUDENT'
              ? 'Un CV à jour et un profil complet aident les entreprises à découvrir votre parcours.'
              : 'Un suivi régulier permet de faire avancer les candidatures et les projets au bon moment.'}
          </p>
          {user!.role === 'STUDENT' ? (
            <>
              <Link to={`${root}/cv`}>
                <FileText size={18} />
                Mettre mon CV à jour <ArrowRight size={16} />
              </Link>
              <Link to={`${root}/profil`}>
                <Users size={18} />
                Compléter mon profil <ArrowRight size={16} />
              </Link>
              {data.stages[0] && (
                <div className="active-stage">
                  <strong>Mon stage actuel</strong>
                  <StatusBadge status={data.stages[0].status} />
                  <p>
                    Encadrant :{' '}
                    {data.stages[0].supervisorId
                      ? `n°${data.stages[0].supervisorId}`
                      : 'affectation à venir'}
                  </p>
                  <Link to={`${root}/stages/${data.stages[0].id}`}>
                    Consulter mon stage <ArrowRight size={15} />
                  </Link>
                </div>
              )}
            </>
          ) : (
            <Link
              to={`${root}/${user!.role === 'ADMIN' ? 'encadrants' : user!.role === 'SUPERVISOR' ? 'etudiants' : 'candidatures'}`}
            >
              <Users size={18} />
              {user!.role === 'ADMIN'
                ? 'Gérer les encadrants'
                : user!.role === 'SUPERVISOR'
                  ? 'Retrouver mes étudiants'
                  : 'Traiter les candidatures'}
              <ArrowRight size={16} />
            </Link>
          )}
        </aside>
      </div>
      {data.chart && (
        <section className="panel">
          <div className="panel-heading">
            <h2>Les décisions sur les candidatures</h2>
            <span className="muted">Comptages réels de la plateforme</span>
          </div>
          <div
            className="chart-container"
            role="img"
            aria-label={data.chart.map((item) => `${item.name} : ${item.value}`).join(', ')}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.chart} margin={{ top: 10, right: 25, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [value, 'Candidatures']} />
                <Bar dataKey="value" fill="#73263b" radius={[3, 3, 0, 0]} maxBarSize={72} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </>
  );
}
