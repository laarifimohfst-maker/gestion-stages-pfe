import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { authApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';
import { Button, Field, FormError } from '../../components/ui';
import { loginSchema, registrationSchema } from '../../utils/validation';

function AuthFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="auth-section">
      <aside className="auth-aside">
        <p className="eyebrow">PFE CAMPUS</p>
        <GraduationCap size={50} strokeWidth={1} />
        <h2>
          Chaque parcours
          <br />
          mérite une belle
          <br />
          <em>rencontre.</em>
        </h2>
        <p>
          Votre espace pour faire le lien entre les études, les talents et le monde professionnel.
        </p>
        <span>
          <ShieldCheck size={17} />
          Un parcours encadré, à chaque étape.
        </span>
      </aside>
      <div className="auth-form-panel">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} />
          Retour à l’accueil
        </Link>
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>
    </section>
  );
}
export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [visible, setVisible] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (user) return <Navigate to={rolePaths[user.role]} replace />;
  const submit = handleSubmit(async (data) => {
    setError(null);
    try {
      const profile = await login(data);
      navigate(rolePaths[profile.role], { replace: true });
    } catch (e) {
      setError(e);
    }
  });
  return (
    <AuthFrame
      title="Heureux de vous retrouver."
      subtitle="Connectez-vous pour reprendre votre parcours."
    >
      {location.state?.expired && (
        <div className="info-banner">
          Connectez-vous pour accéder à votre espace. Les sessions expirées nécessitent une nouvelle
          connexion.
        </div>
      )}
      <form onSubmit={submit} noValidate>
        <Field
          label="Adresse e-mail"
          type="email"
          autoComplete="username"
          required
          {...register('email')}
          error={errors.email?.message}
        />
        <div className="password-field">
          <Field
            label="Mot de passe"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            required
            {...register('password')}
            error={errors.password?.message}
          />
          <button
            type="button"
            className="icon-button password-toggle"
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <FormError error={error} />
        <Button type="submit" className="full-width" pending={isSubmitting}>
          Se connecter <ArrowRight size={17} />
        </Button>
      </form>
      <p className="auth-bottom">
        Pas encore de compte ? <Link to="/inscription">Rejoindre PFE Campus</Link>
      </p>
      <Link className="muted-link" to="/compte-indisponible">
        Mon compte est en attente ou indisponible
      </Link>
    </AuthFrame>
  );
}
export function AccountChoicePage() {
  return (
    <section className="account-choice">
      <p className="eyebrow">BIENVENUE SUR PFE CAMPUS</p>
      <h1>Quel chapitre souhaitez-vous écrire ?</h1>
      <p>Choisissez votre espace pour commencer.</p>
      <div className="choice-grid">
        <Link to="/inscription/etudiant">
          <span className="choice-icon">
            <GraduationCap size={30} />
          </span>
          <h2>Je suis étudiant</h2>
          <p>Je recherche un stage PFE et souhaite être accompagné dans mon parcours.</p>
          <strong>
            Créer mon compte étudiant <ArrowUpRightIcon />
          </strong>
        </Link>
        <Link to="/inscription/entreprise">
          <span className="choice-icon">
            <BriefcaseBusiness size={30} />
          </span>
          <h2>Je suis une entreprise</h2>
          <p>Je souhaite proposer des stages et rencontrer les talents de demain.</p>
          <strong>
            Créer mon compte entreprise <ArrowUpRightIcon />
          </strong>
        </Link>
      </div>
      <p className="choice-note">
        <ShieldCheck size={17} />
        Les comptes encadrants sont créés par l’administration.
      </p>
      <p>
        Vous avez déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>
    </section>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={18} />;
}
export function RegisterPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registrationSchema>>({ resolver: zodResolver(registrationSchema) });
  if (user) return <Navigate to={rolePaths[user.role]} replace />;
  if (!['etudiant', 'entreprise'].includes(type ?? ''))
    return <Navigate to="/inscription" replace />;
  const company = type === 'entreprise';
  const submit = handleSubmit(async ({ confirmation: _confirmation, ...data }) => {
    void _confirmation;
    setError(null);
    try {
      await authApi.register({ ...data, role: company ? 'COMPANY' : 'STUDENT' });
      navigate('/compte-en-attente', { replace: true, state: { registered: true } });
    } catch (e) {
      setError(e);
    }
  });
  return (
    <AuthFrame
      title={
        company ? 'Faites place aux nouveaux talents.' : 'Votre avenir commence par un profil.'
      }
      subtitle={`Créez votre espace ${company ? 'entreprise' : 'étudiant'}.`}
    >
      <form onSubmit={submit} noValidate>
        <Field
          label={company ? 'Nom de l’entreprise' : 'Nom complet'}
          autoComplete={company ? 'organization' : 'name'}
          required
          {...register('name')}
          error={errors.name?.message}
        />
        <Field
          label="Adresse e-mail"
          type="email"
          autoComplete="username"
          required
          {...register('email')}
          error={errors.email?.message}
        />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          required
          hint="12 caractères minimum, 72 octets UTF-8 maximum."
          {...register('password')}
          error={errors.password?.message}
        />
        <Field
          label="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          required
          {...register('confirmation')}
          error={errors.confirmation?.message}
        />
        <div className="registration-note">
          <Check size={17} />
          <p>Votre compte sera accessible après validation par l’administration.</p>
        </div>
        <FormError error={error} />
        <Button className="full-width" type="submit" pending={isSubmitting}>
          Créer mon compte <ArrowRight size={17} />
        </Button>
      </form>
      <p className="auth-bottom">
        Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
      </p>
    </AuthFrame>
  );
}
