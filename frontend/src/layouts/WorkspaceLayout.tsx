import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  Settings2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { roleLabels, rolePaths } from '../config/app';
import { initials } from '../utils/format';
import type { Role } from '../types/domain';
import { useMediaQuery } from '../hooks/useMediaQuery';

const navigation: Record<Role, { path: string; label: string; icon: typeof Users }[]> = {
  STUDENT: [
    { path: 'offres', label: 'Explorer les offres', icon: BriefcaseBusiness },
    { path: 'candidatures', label: 'Mes candidatures', icon: ClipboardList },
    { path: 'stages', label: 'Mon stage', icon: GraduationCap },
    { path: 'cv', label: 'Mon CV', icon: FileText },
  ],
  COMPANY: [
    { path: 'offres', label: 'Mes offres de stage', icon: BriefcaseBusiness },
    { path: 'candidatures', label: 'Candidatures reçues', icon: ClipboardList },
  ],
  SUPERVISOR: [
    { path: 'etudiants', label: 'Mes étudiants', icon: Users },
    { path: 'stages', label: 'Suivi des stages', icon: GraduationCap },
  ],
  ADMIN: [
    { path: 'utilisateurs', label: 'Utilisateurs', icon: Users },
    { path: 'encadrants', label: 'Encadrants', icon: ShieldCheck },
    { path: 'offres', label: 'Offres de stage', icon: BriefcaseBusiness },
    { path: 'candidatures', label: 'Candidatures', icon: ClipboardList },
    { path: 'stages', label: 'Stages & affectations', icon: GraduationCap },
  ],
};
export function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const [mobile, setMobile] = useState(false);
  const compact = useMediaQuery('(max-width: 760px)');
  const sidebar = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (!mobile || !compact) return;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebar.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobile(false);
      if (e.key !== 'Tab') return;
      const items = Array.from(
        sidebar.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') ?? [],
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [mobile, compact]);
  useEffect(() => {
    const main = document.getElementById('workspace-main');
    main?.focus();
  }, [location.pathname]);
  if (!user) return null;
  const root = rolePaths[user.role];
  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-main">
        Aller au contenu
      </a>
      {mobile && (
        <button
          className="sidebar-overlay"
          aria-label="Fermer la navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        ref={sidebar}
        inert={compact && !mobile}
        className={`sidebar ${mobile ? 'is-open' : ''}`}
      >
        <div className="sidebar-brand">
          <Brand compact />
          <button
            className="mobile-only icon-button"
            onClick={() => setMobile(false)}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>
        <div className="sidebar-content">
          <div className="workspace-label">ESPACE {roleLabels[user.role].toUpperCase()}</div>
          <nav aria-label="Navigation de l’espace">
            <NavLink to={root} end onClick={() => setMobile(false)}>
              <LayoutDashboard size={19} />
              Vue d’ensemble
            </NavLink>
            {navigation[user.role].map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={`${root}/${path}`} onClick={() => setMobile(false)}>
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
            <span className="nav-divider" />
            <NavLink to={`${root}/profil`} onClick={() => setMobile(false)}>
              <Settings2 size={19} />
              Mon profil
            </NavLink>
          </nav>
          <div className="sidebar-note">
            <GraduationCap size={22} />
            <strong>Votre parcours, au même endroit.</strong>
            <p>Des premières candidatures au suivi de votre stage.</p>
            <Link to="/">
              Découvrir la plateforme <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
        <div className="sidebar-account">
          <div className="sidebar-user">
            <span className="avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{roleLabels[user.role]}</small>
            </div>
          </div>
          <button
            className="button button-secondary sidebar-logout"
            onClick={() => {
              logout();
              navigate('/connexion', { replace: true });
            }}
          >
            <LogOut size={18} />
            Se déconnecter
          </button>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="workspace-topbar">
          <div>
            <button
              className="mobile-only icon-button"
              aria-expanded={mobile}
              aria-label="Ouvrir le menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={22} />
            </button>
            <PanelLeftClose className="desktop-only" size={18} />
            <span>
              Mon espace <span className="breadcrumb-separator">/</span> {roleLabels[user.role]}
            </span>
          </div>
          <div>
            <span className="session-status">
              <span />
              Session sécurisée
            </span>
            <span className="avatar small">{initials(user.name)}</span>
          </div>
        </header>
        <main id="workspace-main" tabIndex={-1} className="workspace-content">
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <span>PFE Campus</span>
          <span>Votre prochain chapitre commence ici.</span>
        </footer>
      </div>
    </div>
  );
}
