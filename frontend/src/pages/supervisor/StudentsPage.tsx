import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Search } from 'lucide-react';
import { allPages, internshipApi, supervisorApi } from '../../api';
import { usePagination } from '../../hooks/usePagination';
import {
  BackLink,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  Table,
} from '../../components/ui';
import { ResumeActions } from '../../components/ResumeActions';
import { routeId } from '../../utils/format';

export function StudentsPage() {
  const pagination = usePagination();
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['assigned-students'],
    queryFn: () => allPages(supervisorApi.students),
  });
  const filtered = query.data?.filter((s) =>
    `${s.name} ${s.email} ${s.profile.school ?? ''}`
      .toLocaleLowerCase('fr')
      .includes(search.toLocaleLowerCase('fr')),
  );
  const rows = filtered?.slice(
    pagination.page * pagination.size,
    (pagination.page + 1) * pagination.size,
  );
  return (
    <>
      <PageHeader
        eyebrow="L’ACCOMPAGNEMENT AU QUOTIDIEN"
        title="Mes étudiants"
        description="Les parcours qui vous sont confiés, au même endroit."
      />
      <div className="toolbar">
        <div className="search-form">
          <Search size={18} />
          <input
            aria-label="Rechercher un étudiant affecté"
            placeholder="Un nom, une adresse e-mail, un établissement…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              pagination.setPage(0);
            }}
          />
        </div>
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : rows?.length ? (
        <section className="panel">
          <Table
            caption="Étudiants affectés"
            headers={['Étudiant', 'Établissement', 'Spécialisation', 'Détails']}
          >
            {rows.map((student) => (
              <tr key={student.id}>
                <td>
                  <strong>{student.name}</strong>
                  <small>{student.email}</small>
                </td>
                <td>{student.profile.school || 'Non renseigné'}</td>
                <td>{student.profile.specialization || 'Non renseignée'}</td>
                <td>
                  <Link
                    className="table-link"
                    aria-label={`Consulter le parcours de ${student.name}`}
                    to={`/encadrant/etudiants/${student.id}`}
                  >
                    <ArrowUpRight size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
          <Pagination
            data={{
              page: pagination.page,
              size: pagination.size,
              totalElements: filtered!.length,
              totalPages: Math.ceil(filtered!.length / pagination.size),
            }}
            onPage={pagination.setPage}
          />
        </section>
      ) : (
        <EmptyState
          title="Aucun étudiant à afficher"
          description="Seuls les étudiants qui vous sont affectés apparaissent ici."
        />
      )}
    </>
  );
}
export function StudentDetailPage() {
  const { id } = useParams();
  const studentId = routeId(id);
  const people = useQuery({
    queryKey: ['assigned-students'],
    queryFn: () => allPages(supervisorApi.students),
  });
  const stages = useQuery({
    queryKey: ['assigned-stages'],
    queryFn: () => allPages(internshipApi.list),
  });
  if (people.isPending || stages.isPending) return <LoadingState />;
  if (people.isError || stages.isError) return <ErrorState error={people.error || stages.error} />;
  const student = people.data.find((p) => p.id === studentId);
  if (!student) return <EmptyState title="Étudiant non affecté ou introuvable" />;
  return (
    <>
      <BackLink to="/encadrant/etudiants" />
      <PageHeader eyebrow="PARCOURS ÉTUDIANT" title={student.name} description={student.email} />
      <div className="detail-grid">
        <section className="panel">
          <h2>Les stages affectés</h2>
          {stages.data
            .filter((stage) => stage.studentId === studentId)
            .map((stage) => (
              <div className="student-stage" key={stage.id}>
                <strong>Stage n°{stage.id}</strong>
                <StatusBadge status={stage.status} />
                <Link className="button button-secondary" to={`/encadrant/stages/${stage.id}`}>
                  Consulter le suivi <ArrowUpRight size={16} />
                </Link>
              </div>
            ))}
        </section>
        <aside className="panel">
          <h2>Profil et documents</h2>
          <dl className="definition-list">
            <div>
              <dt>Établissement</dt>
              <dd>{student.profile.school || 'Non renseigné'}</dd>
            </div>
            <div>
              <dt>Spécialisation</dt>
              <dd>{student.profile.specialization || 'Non renseignée'}</dd>
            </div>
          </dl>
          <ResumeActions studentId={studentId} />
        </aside>
      </div>
    </>
  );
}
