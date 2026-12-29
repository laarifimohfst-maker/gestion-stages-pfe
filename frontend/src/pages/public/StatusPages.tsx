import { Link } from 'react-router-dom';
import { ArrowLeft, Clock3, LockKeyhole, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { rolePaths } from '../../config/app';

export function StatusPage({
  kind,
}: {
  kind: 'pending' | 'unavailable' | 'forbidden' | 'notfound';
}) {
  const { user } = useAuth();
  const content = {
    pending: {
      icon: Clock3,
      eyebrow: 'COMPTE CRÉÉ',
      title: 'Votre prochain chapitre se prépare.',
      description:
        'Votre inscription a été enregistrée. L’administration doit maintenant valider votre compte avant que vous puissiez accéder à votre espace.',
    },
    unavailable: {
      icon: ShieldAlert,
      eyebrow: 'ACCÈS AU COMPTE',
      title: 'Votre compte n’est pas encore accessible ?',
      description:
        'Un compte en attente doit être validé par l’administration. Un compte refusé ou désactivé ne peut pas accéder à la plateforme. Contactez votre administration pour connaître votre situation. Pour protéger les comptes, la connexion ne révèle pas leur statut exact.',
    },
    forbidden: {
      icon: LockKeyhole,
      eyebrow: 'ACCÈS NON AUTORISÉ',
      title: 'Cet espace n’est pas accessible.',
      description:
        'Votre rôle ne vous permet pas de consulter cette page. Retrouvez les informations qui vous sont destinées dans votre espace personnel.',
    },
    notfound: {
      icon: ShieldAlert,
      eyebrow: 'PAGE 404',
      title: 'Ce chemin ne mène plus ici.',
      description:
        'La page demandée n’existe pas ou son adresse a changé. Revenons à votre point de départ.',
    },
  }[kind];
  const Icon = content.icon;
  return (
    <section className="status-page">
      <span className="status-page-icon">
        <Icon size={32} strokeWidth={1.4} />
      </span>
      <p className="eyebrow">{content.eyebrow}</p>
      <h1>{content.title}</h1>
      <p>{content.description}</p>
      <Link
        className="button button-primary"
        to={
          user
            ? rolePaths[user.role]
            : kind === 'pending' || kind === 'unavailable'
              ? '/connexion'
              : '/'
        }
      >
        <ArrowLeft size={17} />
        {user
          ? 'Revenir à mon espace'
          : kind === 'pending' || kind === 'unavailable'
            ? 'Revenir à la connexion'
            : 'Retour à l’accueil'}
      </Link>
    </section>
  );
}
