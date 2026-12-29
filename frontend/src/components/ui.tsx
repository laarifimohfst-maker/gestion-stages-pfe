import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, AlertCircle, FolderOpen, LoaderCircle, X } from 'lucide-react';
import { normalizeError } from '../api/http';
import { formatNumber } from '../utils/format';
import type { Page } from '../types/domain';

export function Button({
  children,
  variant = 'primary',
  pending = false,
  className = '',
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  pending?: boolean;
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <LoaderCircle className="spin" size={16} />} {children}
    </button>
  );
}
export function Field({
  label,
  error,
  hint,
  children,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  children?: ReactNode;
}) {
  const generatedId = useId();
  const id = props.id || generatedId;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {props.required && <span aria-hidden="true"> *</span>}
      </label>
      {children || (
        <input
          {...props}
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
      )}{' '}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && (
        <span className="field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
export function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    PENDING: 'En attente',
    ACTIVE: 'Actif',
    REJECTED: 'Refusé',
    DISABLED: 'Désactivé',
    PUBLISHED: 'Publiée',
    CLOSED: 'Fermée',
    ACCEPTED: 'Acceptée',
    WITHDRAWN: 'Retirée',
    NOT_STARTED: 'À démarrer',
    IN_PROGRESS: 'En cours',
    COMPLETED: 'Terminé',
  };
  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      <span aria-hidden="true" />
      {labels[status] ?? status}
    </span>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}
export function EmptyState({
  title = 'Rien à afficher pour le moment',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <FolderOpen size={30} strokeWidth={1.25} />
      <h3>{title}</h3>
      <p>{description || 'Les informations apparaîtront ici dès qu’elles seront disponibles.'}</p>
      {action}
    </div>
  );
}
export function LoadingState({ label = 'Chargement des informations…' }: { label?: string }) {
  return (
    <div className="loading-state" role="status">
      <span className="sr-only">{label}</span>
      {[1, 2, 3].map((value) => (
        <div key={value} className="skeleton" />
      ))}
    </div>
  );
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const apiError = normalizeError(error);
  return (
    <div className="error-state" role="alert">
      <AlertCircle size={22} />
      <div>
        <strong>
          {apiError.status === 403 ? 'Accès non autorisé' : 'La demande n’a pas abouti'}
        </strong>
        <p>{apiError.message}</p>
        {retry && (
          <Button variant="secondary" onClick={retry}>
            Réessayer
          </Button>
        )}
      </div>
    </div>
  );
}
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const normalized = normalizeError(error);
  const labels: Record<string, string> = {
    name: 'Nom',
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    currentPassword: 'Mot de passe actuel',
    newPassword: 'Nouveau mot de passe',
    title: 'Intitulé',
    description: 'Description',
    location: 'Lieu',
    specialization: 'Spécialisation',
    deadline: 'Date limite',
    motivation: 'Motivation',
    observation: 'Observation',
    supervisorId: 'Encadrant',
  };
  return (
    <div className="form-error" role="alert">
      {normalized.message}
      {Object.keys(normalized.fields).length > 0 && (
        <ul>
          {Object.entries(normalized.fields).map(([field, message]) => (
            <li key={field}>
              {labels[field] ?? 'Champ à vérifier'} : {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export function Pagination({
  data,
  onPage,
}: {
  data: Pick<Page<unknown>, 'page' | 'size' | 'totalPages' | 'totalElements'>;
  onPage: (page: number) => void;
}) {
  if (!data.totalElements) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>
        {formatNumber(data.totalElements)} résultat{data.totalElements > 1 ? 's' : ''} · Page{' '}
        {data.page + 1} sur {Math.max(1, data.totalPages)}
      </span>
      <div>
        <Button
          variant="secondary"
          aria-label="Page précédente"
          disabled={data.page === 0}
          onClick={() => onPage(data.page - 1)}
        >
          <ArrowLeft size={15} />
        </Button>
        <Button
          variant="secondary"
          aria-label="Page suivante"
          disabled={data.page + 1 >= data.totalPages}
          onClick={() => onPage(data.page + 1)}
        >
          <ArrowRight size={15} />
        </Button>
      </div>
    </nav>
  );
}
export function StatCard({
  label,
  value,
  icon,
  hint,
}: {
  label: string;
  value: number;
  icon?: ReactNode;
  hint?: string;
}) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        {icon}
      </div>
      <strong>{formatNumber(value)}</strong>
      {hint && <small>{hint}</small>}
    </article>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement;
    const node = dialog.current;
    if (node?.showModal) node.showModal();
    else node?.setAttribute('open', '');
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <header>
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Fermer la fenêtre">
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function ConfirmAction({
  title,
  description,
  label,
  onConfirm,
  variant = 'secondary',
  disabled,
}: {
  title: string;
  description: string;
  label: string;
  onConfirm: () => Promise<unknown>;
  variant?: 'secondary' | 'danger' | 'primary';
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const locked = useRef(false);
  const confirm = async () => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (e) {
      setError(e);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        variant={variant}
        disabled={disabled}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {label}
      </Button>
      {open && (
        <Modal
          title={title}
          onClose={() => {
            if (!busy) setOpen(false);
          }}
        >
          <p>{description}</p>
          <FormError error={error} />
          <div className="modal-actions">
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              variant={variant === 'danger' ? 'danger' : 'primary'}
              pending={busy}
              onClick={() => void confirm()}
            >
              Confirmer
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function BackLink({
  to,
  children = 'Retour à la liste',
}: {
  to: string;
  children?: ReactNode;
}) {
  return (
    <Link className="back-link" to={to}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function Table({
  headers,
  children,
  caption,
}: {
  headers: string[];
  children: ReactNode;
  caption: string;
}) {
  return (
    <div className="table-scroll">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
