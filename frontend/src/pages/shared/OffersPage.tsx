import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, BriefcaseBusiness, CalendarDays, MapPin, Plus, Search } from 'lucide-react';
import { adminApi, applicationApi, offerApi, resumeApi } from '../../api';
import { ApiError } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';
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
} from '../../components/ui';
import { applicationSchema, offerSchema } from '../../utils/validation';
import { formatDate, localDate, routeId } from '../../utils/format';
import type { Offer, OfferInput, OfferStatus } from '../../types/domain';

export function OffersPage() {
  const { user } = useAuth();
  const pagination = usePagination();
  const company = user?.role === 'COMPANY';
  const admin = user?.role === 'ADMIN';
  const root = rolePaths[user!.role];
  const [search, setSearch] = useState(pagination.params.get('q') ?? '');
  const status = (pagination.params.get('statut') || undefined) as OfferStatus | undefined;
  const filters = {
    page: pagination.page,
    size: pagination.size,
    status,
    q: pagination.params.get('q') || undefined,
    location: pagination.params.get('lieu') || undefined,
    specialization: pagination.params.get('specialisation') || undefined,
    mine: company,
    direction: (pagination.params.get('ordre') || 'DESC') as 'ASC' | 'DESC',
  };
  const query = useQuery({
    queryKey: ['offers', user!.id, filters],
    queryFn: () => offerApi.list(filters),
  });
  return (
    <>
      <PageHeader
        eyebrow={
          company
            ? 'VOS OPPORTUNITÉS'
            : admin
              ? 'MODÉRATION DES OFFRES'
              : 'LE PROJET QUI VOUS RESSEMBLE'
        }
        title={
          company ? 'Mes offres de stage' : admin ? 'Offres de stage' : 'Explorez les opportunités'
        }
        description={
          company
            ? 'Proposez un projet, rencontrez les talents qui le feront grandir.'
            : admin
              ? 'Consultez, validez et suivez les offres de la plateforme.'
              : 'Trouvez un terrain d’expression pour vos compétences et vos ambitions.'
        }
        action={
          company ? (
            <Link className="button button-primary" to={`${root}/offres/nouvelle`}>
              <Plus size={18} />
              Créer une offre
            </Link>
          ) : undefined
        }
      />
      <div className="toolbar">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            pagination.setFilter('q', search);
          }}
          role="search"
        >
          <Search size={18} />
          <input
            aria-label="Rechercher une offre"
            placeholder="Un titre, une opportunité…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="secondary" type="submit">
            Rechercher
          </Button>
        </form>
        {!company && !admin && (
          <>
            <input
              aria-label="Filtrer par lieu"
              placeholder="Lieu"
              value={pagination.params.get('lieu') ?? ''}
              onChange={(e) => pagination.setFilter('lieu', e.target.value)}
            />
            <input
              aria-label="Filtrer par spécialisation"
              placeholder="Spécialisation"
              value={pagination.params.get('specialisation') ?? ''}
              onChange={(e) => pagination.setFilter('specialisation', e.target.value)}
            />
          </>
        )}
        {(company || admin) && (
          <select
            aria-label="Filtrer les offres par statut"
            value={status ?? ''}
            onChange={(e) => pagination.setFilter('statut', e.target.value)}
          >
            <option value="">Tous les statuts</option>
            <option value="PENDING">En attente</option>
            <option value="PUBLISHED">Publiées</option>
            <option value="REJECTED">Refusées</option>
            <option value="CLOSED">Fermées</option>
          </select>
        )}
        <select
          aria-label="Ordre des offres"
          value={pagination.params.get('ordre') ?? 'DESC'}
          onChange={(e) => pagination.setFilter('ordre', e.target.value)}
        >
          <option value="DESC">Plus récentes</option>
          <option value="ASC">Plus anciennes</option>
        </select>
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.data.content.length ? (
        <>
          <div className="results-label">
            {query.data.totalElements} offre{query.data.totalElements > 1 ? 's' : ''}{' '}
            {company
              ? 'dans votre espace'
              : 'disponible' + (query.data.totalElements > 1 ? 's' : '')}
          </div>
          <div className="offer-grid">
            {query.data.content.map((offer) => (
              <OfferCard key={offer.id} offer={offer} root={root} />
            ))}
          </div>
          <Pagination data={query.data} onPage={pagination.setPage} />
        </>
      ) : (
        <EmptyState
          title={
            company
              ? 'Votre prochaine rencontre commence par une offre.'
              : 'Aucune offre ne correspond à votre recherche.'
          }
          description={
            company
              ? 'Présentez votre projet et les compétences que vous recherchez.'
              : 'Essayez d’autres critères ou revenez découvrir les prochaines publications.'
          }
          action={
            company ? (
              <Link className="button button-primary" to={`${root}/offres/nouvelle`}>
                Créer ma première offre
              </Link>
            ) : undefined
          }
        />
      )}
    </>
  );
}
function OfferCard({ offer, root }: { offer: Offer; root: string }) {
  return (
    <article className="offer-card">
      <div className="offer-card-top">
        <span className="company-monogram">{offer.companyName.slice(0, 2).toUpperCase()}</span>
        <StatusBadge status={offer.status} />
      </div>
      <p className="offer-company">{offer.companyName}</p>
      <h2>
        <Link to={`${root}/offres/${offer.id}`}>{offer.title}</Link>
      </h2>
      <div className="offer-meta">
        <span>
          <MapPin size={14} />
          {offer.location}
        </span>
        <span>
          <BriefcaseBusiness size={14} />
          {offer.specialization}
        </span>
      </div>
      <p className="offer-excerpt">{offer.description}</p>
      <footer>
        <span>
          <CalendarDays size={14} />
          Jusqu’au {formatDate(offer.deadline)}
        </span>
        <Link aria-label={`Voir l’offre ${offer.title}`} to={`${root}/offres/${offer.id}`}>
          <ArrowRight size={19} />
        </Link>
      </footer>
    </article>
  );
}
export function OfferDetailPage() {
  const { id } = useParams();
  const offerId = routeId(id);
  const { user } = useAuth();
  const root = rolePaths[user!.role];
  const query = useQuery({
    queryKey: ['offer', offerId],
    queryFn: () => offerApi.get(offerId),
    enabled: !!offerId,
  });
  const applications = useQuery({
    queryKey: ['offer-applications', offerId],
    queryFn: () => applicationApi.list({ offerId, size: 1 }),
    enabled: user?.role === 'STUDENT' && !!offerId,
  });
  const resume = useQuery({
    queryKey: ['resume', user!.id],
    queryFn: () => resumeApi.metadata(user!.id),
    enabled: user?.role === 'STUDENT',
    retry: false,
  });
  const decisions = useAction(
    async ({ status }: { status: OfferStatus }) =>
      user?.role === 'ADMIN'
        ? adminApi.offerStatus(offerId, status)
        : offerApi.status(offerId, status),
    'Le statut de l’offre a été mis à jour.',
  );
  const resubmit = useAction(() => offerApi.submit(offerId), 'L’offre a été soumise à nouveau.');
  const navigate = useNavigate();
  const remove = useAction(
    () => offerApi.delete(offerId),
    'L’offre a été supprimée.',
    () => navigate(`${root}/offres`),
  );
  const form = useForm<z.infer<typeof applicationSchema>>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { motivation: '' },
  });
  const apply = useAction(
    ({ motivation }: { motivation: string }) => applicationApi.apply(offerId, motivation),
    'Votre candidature a été envoyée.',
    () => navigate(`${root}/candidatures`),
  );
  if (!offerId) return <EmptyState title="Offre introuvable" />;
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const offer = query.data;
  const own = user?.role === 'COMPANY' && user.id === offer.companyId;
  const expired = offer.deadline < localDate();
  return (
    <>
      <BackLink to={`${root}/offres`} />
      <PageHeader
        eyebrow={offer.companyName}
        title={offer.title}
        action={<StatusBadge status={offer.status} />}
      />
      <div className="detail-grid">
        <section className="panel">
          <h2>Le projet en quelques mots</h2>
          <p className="preserve-lines">{offer.description}</p>
          <div className="detail-facts">
            <div>
              <MapPin size={18} />
              <span>
                Lieu<strong>{offer.location}</strong>
              </span>
            </div>
            <div>
              <BriefcaseBusiness size={18} />
              <span>
                Spécialisation<strong>{offer.specialization}</strong>
              </span>
            </div>
            <div>
              <CalendarDays size={18} />
              <span>
                Date limite<strong>{formatDate(offer.deadline)}</strong>
              </span>
            </div>
          </div>
        </section>
        <aside className="panel">
          <h2>
            {user?.role === 'STUDENT' ? 'Envie de rejoindre ce projet ?' : 'Gestion de l’offre'}
          </h2>
          {user?.role === 'STUDENT' && (
            <>
              {applications.isPending || resume.isPending ? (
                <LoadingState />
              ) : applications.isError ? (
                <ErrorState error={applications.error} />
              ) : applications.data.totalElements > 0 ? (
                <div className="info-banner">
                  Vous avez déjà candidaté à cette offre.{' '}
                  <Link to={`${root}/candidatures`}>Suivre ma candidature</Link>
                </div>
              ) : expired || offer.status !== 'PUBLISHED' ? (
                <p className="info-banner">Cette offre n’accepte plus de candidatures.</p>
              ) : resume.isError ? (
                <>
                  {resume.error instanceof ApiError && resume.error.status === 404 ? (
                    <p className="info-banner">
                      Déposez votre CV PDF dans votre espace avant de postuler à cette offre.
                    </p>
                  ) : (
                    <ErrorState error={resume.error} />
                  )}
                  <Link className="button button-secondary" to={`${root}/cv`}>
                    Vérifier ou déposer mon CV
                  </Link>
                </>
              ) : (
                <form
                  noValidate
                  onSubmit={form.handleSubmit(async (data) => {
                    try {
                      await apply.mutateAsync(data);
                    } catch {
                      /* Error displayed by FormError. */
                    }
                  })}
                >
                  <p className="muted">Votre CV actuel sera accessible à cette entreprise.</p>
                  <div className="field">
                    <label htmlFor="motivation">
                      Votre motivation <span className="muted">(facultatif)</span>
                    </label>
                    <textarea
                      id="motivation"
                      rows={7}
                      {...form.register('motivation')}
                      aria-invalid={!!form.formState.errors.motivation}
                    />
                    {form.formState.errors.motivation && (
                      <span className="field-error">
                        {form.formState.errors.motivation.message}
                      </span>
                    )}
                  </div>
                  <FormError error={apply.error} />
                  <Button pending={apply.isPending} type="submit" className="full-width">
                    Envoyer ma candidature <ArrowRight size={16} />
                  </Button>
                </form>
              )}
            </>
          )}
          {own && (
            <div className="stack">
              <p className="muted">
                Toute modification remet votre offre en attente de validation.
              </p>
              {offer.status !== 'CLOSED' && (
                <Link className="button button-secondary" to={`${root}/offres/${offerId}/modifier`}>
                  Modifier l’offre
                </Link>
              )}
              {offer.status === 'REJECTED' && !expired && (
                <ConfirmAction
                  title="Soumettre à nouveau cette offre ?"
                  description="L’administration examinera à nouveau votre offre."
                  label="Soumettre à nouveau"
                  onConfirm={() => resubmit.mutateAsync()}
                />
              )}{' '}
              {offer.status === 'PUBLISHED' && (
                <ConfirmAction
                  title="Fermer cette offre ?"
                  description="Les nouvelles candidatures et les acceptations ne seront plus possibles."
                  label="Fermer l’offre"
                  onConfirm={() => decisions.mutateAsync({ status: 'CLOSED' })}
                />
              )}{' '}
              {offer.status !== 'PUBLISHED' && (
                <ConfirmAction
                  title="Supprimer cette offre ?"
                  description="Cette suppression est définitive. Le serveur l’autorisera uniquement si aucune candidature n’est associée."
                  label="Supprimer l’offre"
                  variant="danger"
                  onConfirm={() => remove.mutateAsync()}
                />
              )}
            </div>
          )}
          {user?.role === 'ADMIN' && offer.status === 'PENDING' && (
            <div className="stack">
              <ConfirmAction
                title="Publier cette offre ?"
                description="Elle deviendra visible pour les étudiants."
                label="Valider et publier"
                variant="primary"
                disabled={expired}
                onConfirm={() => decisions.mutateAsync({ status: 'PUBLISHED' })}
              />
              <ConfirmAction
                title="Refuser cette offre ?"
                description="L’entreprise pourra modifier son offre et la soumettre à nouveau."
                label="Refuser l’offre"
                variant="danger"
                onConfirm={() => decisions.mutateAsync({ status: 'REJECTED' })}
              />
            </div>
          )}
          {!own &&
            user?.role !== 'STUDENT' &&
            !(user?.role === 'ADMIN' && offer.status === 'PENDING') && (
              <p className="muted">Aucune action de validation disponible pour cet état.</p>
            )}
        </aside>
      </div>
    </>
  );
}
export function OfferEditorPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const offerId = routeId(id);
  const query = useQuery({
    queryKey: ['offer', offerId],
    queryFn: () => offerApi.get(offerId),
    enabled: !!offerId,
  });
  if (id && !offerId) return <EmptyState title="Offre introuvable" />;
  if (offerId && query.isPending) return <LoadingState />;
  if (offerId && query.isError) return <ErrorState error={query.error} />;
  if (query.data && query.data.companyId !== user?.id)
    return (
      <EmptyState
        title="Cette offre appartient à une autre entreprise."
        description="Vous pouvez modifier uniquement les offres de votre entreprise."
      />
    );
  if (query.data?.status === 'CLOSED')
    return (
      <EmptyState
        title="Cette offre est fermée."
        description="Une offre fermée ne peut plus être modifiée."
        action={
          <Link className="button button-secondary" to="/entreprise/offres">
            Retour à mes offres
          </Link>
        }
      />
    );
  return <OfferEditor key={offerId} initial={query.data} />;
}
function OfferEditor({ initial }: { initial?: Offer }) {
  const navigate = useNavigate();
  const form = useForm<z.infer<typeof offerSchema>>({
    resolver: zodResolver(offerSchema),
    defaultValues: initial
      ? {
          title: initial.title,
          description: initial.description,
          location: initial.location,
          specialization: initial.specialization,
          deadline: initial.deadline,
        }
      : { title: '', description: '', location: '', specialization: '', deadline: '' },
  });
  const save = useAction(
    (data: OfferInput) => (initial ? offerApi.update(initial.id, data) : offerApi.create(data)),
    'Votre offre a été transmise pour validation.',
    (offer) => navigate(`/entreprise/offres/${offer.id}`),
  );
  return (
    <>
      <BackLink to="/entreprise/offres" />
      <PageHeader
        eyebrow="ESPACE ENTREPRISE"
        title={
          initial ? 'Donnez une nouvelle forme à votre offre' : 'Présentez votre prochain projet'
        }
        description="Une offre précise aide les étudiants à se projeter."
      />
      <section className="panel form-panel">
        <div className="info-banner">
          Votre offre sera examinée par l’administration avant sa publication.
        </div>
        <form
          noValidate
          onSubmit={form.handleSubmit(async (data) => {
            try {
              await save.mutateAsync(data);
            } catch {
              /* Error displayed below. */
            }
          })}
        >
          <Field
            label="Intitulé du stage"
            required
            {...form.register('title')}
            error={form.formState.errors.title?.message}
          />
          <div className="form-grid">
            <Field
              label="Lieu du stage"
              required
              {...form.register('location')}
              error={form.formState.errors.location?.message}
            />
            <Field
              label="Spécialisation recherchée"
              required
              {...form.register('specialization')}
              error={form.formState.errors.specialization?.message}
            />
            <Field
              label="Date limite de candidature"
              type="date"
              min={localDate()}
              required
              {...form.register('deadline')}
              error={form.formState.errors.deadline?.message}
            />
          </div>
          <div className="field">
            <label htmlFor="description">Description du stage *</label>
            <textarea
              id="description"
              rows={10}
              {...form.register('description')}
              aria-invalid={!!form.formState.errors.description}
            />
            {form.formState.errors.description && (
              <span className="field-error" role="alert">
                {form.formState.errors.description.message}
              </span>
            )}
            <small>
              Décrivez le projet, les missions et les compétences attendues. 10 000 caractères
              maximum.
            </small>
          </div>
          <FormError error={save.error} />
          <div className="form-footer">
            <Link className="button button-secondary" to="/entreprise/offres">
              Annuler
            </Link>
            <Button type="submit" pending={save.isPending}>
              Soumettre à la validation <ArrowRight size={16} />
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
