import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, Plus, Search } from 'lucide-react';
import { adminApi, allPages, internshipApi } from '../../api';
import { roleLabels } from '../../config/app';
import { usePagination } from '../../hooks/usePagination';
import { useAction } from '../../hooks/useAction';
import {
  BackLink,
  Button,
  ConfirmAction,
  EmptyState,
  ErrorState,
  Field,
  FormError,
  LoadingState,
  PageHeader,
  Pagination,
  StatusBadge,
  Table,
} from '../../components/ui';
import { registrationSchema } from '../../utils/validation';
import { routeId } from '../../utils/format';
import type { AccountStatus, Role, User } from '../../types/domain';

export function UsersPage({ supervisorsOnly = false }: { supervisorsOnly?: boolean }) {
  const pagination = usePagination();
  const [search, setSearch] = useState(pagination.params.get('q') ?? '');
  const role = supervisorsOnly
    ? 'SUPERVISOR'
    : ((pagination.params.get('role') || undefined) as Role | undefined);
  const status = (pagination.params.get('statut') || undefined) as AccountStatus | undefined;
  const query = useQuery({
    queryKey: ['admin-users', pagination.page, role, status, pagination.params.get('q')],
    queryFn: () =>
      adminApi.users({
        page: pagination.page,
        size: pagination.size,
        role,
        status,
        q: pagination.params.get('q') || undefined,
      }),
  });
  return (
    <>
      <PageHeader
        eyebrow="UNE COMMUNAUTÉ BIEN ACCOMPAGNÉE"
        title={supervisorsOnly ? 'Les encadrants' : 'Gestion des utilisateurs'}
        description={
          supervisorsOnly
            ? 'Créez les comptes d’encadrement et retrouvez leurs affectations.'
            : 'Consultez les comptes et gardez la maîtrise de leurs accès.'
        }
        action={
          supervisorsOnly ? (
            <Link className="button button-primary" to="/admin/encadrants/nouveau">
              <Plus size={18} />
              Créer un encadrant
            </Link>
          ) : undefined
        }
      />
      <div className="toolbar">
        <form
          className="search-form"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            pagination.setFilter('q', search);
          }}
        >
          <Search size={18} />
          <input
            placeholder="Un nom ou une adresse e-mail…"
            aria-label="Rechercher un utilisateur"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="secondary" type="submit">
            Rechercher
          </Button>
        </form>
        {!supervisorsOnly && (
          <select
            aria-label="Filtrer les utilisateurs par rôle"
            value={role ?? ''}
            onChange={(e) => pagination.setFilter('role', e.target.value)}
          >
            <option value="">Tous les rôles</option>
            {(Object.keys(roleLabels) as Role[]).map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Filtrer les utilisateurs par statut"
          value={status ?? ''}
          onChange={(e) => pagination.setFilter('statut', e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="PENDING">En attente</option>
          <option value="ACTIVE">Actifs</option>
          <option value="REJECTED">Refusés</option>
          <option value="DISABLED">Désactivés</option>
        </select>
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.data.content.length ? (
        <section className="panel">
          <Table
            caption={supervisorsOnly ? 'Comptes encadrants' : 'Comptes utilisateurs'}
            headers={['Utilisateur', 'Rôle', 'Statut', 'Détails']}
          >
            {query.data.content.map((person) => (
              <tr key={person.id}>
                <td>
                  <strong>{person.name}</strong>
                  <small>{person.email}</small>
                </td>
                <td>{roleLabels[person.role]}</td>
                <td>
                  <StatusBadge status={person.status} />
                </td>
                <td>
                  <Link
                    className="table-link"
                    to={`/admin/utilisateurs/${person.id}`}
                    aria-label={`Consulter le compte de ${person.name}`}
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
        <EmptyState title="Aucun compte ne correspond à ces critères" />
      )}
    </>
  );
}
export function UserDetailPage() {
  const { id } = useParams();
  const userId = routeId(id);
  const query = useQuery({
    queryKey: ['admin-directory'],
    queryFn: () => allPages(adminApi.users),
  });
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const person = query.data.find((u) => u.id === userId);
  if (!person) return <EmptyState title="Compte introuvable" />;
  return <UserDetail person={person} />;
}
function UserDetail({ person }: { person: User }) {
  const stages = useQuery({
    queryKey: ['admin-internships-directory'],
    queryFn: () => allPages(internshipApi.list),
    enabled: person.role === 'SUPERVISOR' || person.role === 'STUDENT',
  });
  const directory = useQuery({
    queryKey: ['admin-directory'],
    queryFn: () => allPages(adminApi.users),
    enabled: person.role === 'SUPERVISOR',
  });
  const decision = useAction(
    (status: AccountStatus) => adminApi.accountStatus(person.id, status),
    'Le compte a été mis à jour.',
  );
  return (
    <>
      <BackLink to={person.role === 'SUPERVISOR' ? '/admin/encadrants' : '/admin/utilisateurs'} />
      <PageHeader
        eyebrow={`COMPTE N°${person.id} · ${roleLabels[person.role]}`}
        title={person.name}
        description={person.email}
        action={<StatusBadge status={person.status} />}
      />
      <div className="detail-grid">
        <section className="panel">
          <h2>Informations disponibles</h2>
          <dl className="definition-list">
            <div>
              <dt>Type de compte</dt>
              <dd>{roleLabels[person.role]}</dd>
            </div>
            <div>
              <dt>Adresse e-mail</dt>
              <dd>{person.email}</dd>
            </div>
            <div>
              <dt>État du compte</dt>
              <dd>
                <StatusBadge status={person.status} />
              </dd>
            </div>
          </dl>
          <p className="muted">
            L’API d’administration expose les informations du compte. Les détails du profil ne sont
            pas inclus dans cette réponse.
          </p>
          {(person.role === 'SUPERVISOR' || person.role === 'STUDENT') && (
            <>
              <h2>
                {person.role === 'SUPERVISOR'
                  ? 'Étudiants et stages affectés'
                  : 'Stages de l’étudiant'}
              </h2>
              {stages.isPending ? (
                <LoadingState />
              ) : stages.isError ? (
                <ErrorState error={stages.error} />
              ) : (
                <>
                  {stages.data
                    ?.filter((stage) =>
                      person.role === 'SUPERVISOR'
                        ? stage.supervisorId === person.id
                        : stage.studentId === person.id,
                    )
                    .map((stage) => (
                      <div className="student-stage" key={stage.id}>
                        <strong>
                          {directory.data?.find((u) => u.id === stage.studentId)?.name ??
                            `Étudiant n°${stage.studentId}`}
                        </strong>
                        <StatusBadge status={stage.status} />
                        <Link className="text-link" to={`/admin/stages/${stage.id}`}>
                          Stage n°{stage.id}
                          <ArrowUpRight size={16} />
                        </Link>
                      </div>
                    ))}
                  {!stages.data?.some((stage) =>
                    person.role === 'SUPERVISOR'
                      ? stage.supervisorId === person.id
                      : stage.studentId === person.id,
                  ) && <p className="muted">Aucun stage associé pour le moment.</p>}
                </>
              )}
            </>
          )}
        </section>
        <aside className="panel">
          <h2>Accès à la plateforme</h2>
          {person.role === 'ADMIN' ? (
            <p className="muted">
              Les comptes administrateurs sont protégés par le serveur contre les changements de
              statut.
            </p>
          ) : (
            <div className="stack">
              {person.status === 'PENDING' && (
                <>
                  <ConfirmAction
                    title="Valider ce compte ?"
                    description="L’utilisateur pourra se connecter et accéder aux fonctionnalités de son rôle."
                    label="Valider le compte"
                    variant="primary"
                    onConfirm={() => decision.mutateAsync('ACTIVE')}
                  />
                  <ConfirmAction
                    title="Refuser ce compte ?"
                    description="Le refus est définitif dans le fonctionnement actuel du service."
                    label="Refuser le compte"
                    variant="danger"
                    onConfirm={() => decision.mutateAsync('REJECTED')}
                  />
                </>
              )}
              {person.status === 'ACTIVE' && (
                <ConfirmAction
                  title="Désactiver ce compte ?"
                  description="Ses sessions deviendront immédiatement inutilisables. Le compte pourra être réactivé ultérieurement."
                  label="Désactiver le compte"
                  variant="danger"
                  onConfirm={() => decision.mutateAsync('DISABLED')}
                />
              )}{' '}
              {person.status === 'DISABLED' && (
                <ConfirmAction
                  title="Réactiver ce compte ?"
                  description="L’utilisateur pourra se reconnecter avec ses identifiants."
                  label="Activer le compte"
                  variant="primary"
                  onConfirm={() => decision.mutateAsync('ACTIVE')}
                />
              )}{' '}
              {person.status === 'REJECTED' && (
                <p className="muted">
                  Ce compte a été refusé. Aucune transition supplémentaire n’est disponible.
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
export function CreateSupervisorPage() {
  const navigate = useNavigate();
  const form = useForm<z.infer<typeof registrationSchema>>({
    resolver: zodResolver(registrationSchema),
  });
  const create = useAction(adminApi.createSupervisor, 'Le compte encadrant a été créé.', (person) =>
    navigate(`/admin/utilisateurs/${person.id}`),
  );
  return (
    <>
      <BackLink to="/admin/encadrants" />
      <PageHeader
        eyebrow="DONNER UNE PLACE À L’ACCOMPAGNEMENT"
        title="Créer un compte encadrant"
        description="Ce compte sera actif immédiatement après sa création."
      />
      <section className="panel form-panel">
        <form
          noValidate
          onSubmit={form.handleSubmit(async ({ confirmation: _confirmation, ...data }) => {
            void _confirmation;
            try {
              await create.mutateAsync(data);
            } catch {
              /* Error displayed below. */
            }
          })}
        >
          <div className="form-grid">
            <Field
              label="Nom complet"
              required
              autoComplete="name"
              {...form.register('name')}
              error={form.formState.errors.name?.message}
            />
            <Field
              label="Adresse e-mail"
              type="email"
              required
              autoComplete="email"
              {...form.register('email')}
              error={form.formState.errors.email?.message}
            />
            <Field
              label="Mot de passe initial"
              type="password"
              required
              autoComplete="new-password"
              hint="12 caractères minimum, 72 octets maximum."
              {...form.register('password')}
              error={form.formState.errors.password?.message}
            />
            <Field
              label="Confirmer le mot de passe"
              type="password"
              required
              autoComplete="new-password"
              {...form.register('confirmation')}
              error={form.formState.errors.confirmation?.message}
            />
          </div>
          <p className="info-banner">
            Transmettez les identifiants à l’encadrant par votre canal sécurisé habituel. Il pourra
            modifier son mot de passe depuis son profil.
          </p>
          <FormError error={create.error} />
          <div className="form-footer">
            <Button type="submit" pending={create.isPending}>
              Créer le compte encadrant
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
