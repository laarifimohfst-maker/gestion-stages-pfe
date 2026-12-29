import { Link, Outlet } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { rolePaths } from '../config/app';

export function PublicLayout() {
  const { user } = useAuth();
  return (
    <>
      <a className="skip-link" href="#main">
        Aller au contenu
      </a>
      <header className="public-header">
        <div className="public-nav">
          <Brand />
          <nav aria-label="Navigation principale">
            <a href="/#fonctionnement">Comment ça marche</a>
            <a href="/#entreprises">Entreprises</a>
            {user ? (
              <Link className="button button-primary" to={rolePaths[user.role]}>
                Mon espace
              </Link>
            ) : (
              <>
                <Link className="login-link" to="/connexion">
                  <span className="nav-long">Se connecter</span>
                  <span className="nav-short">Connexion</span>
                </Link>
                <Link className="button button-primary" to="/inscription">
                  <span className="nav-long">Créer un compte</span>
                  <span className="nav-short">S’inscrire</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="public-footer">
        <Brand compact />
        <p>Le lien entre vos études et votre avenir professionnel.</p>
        <div>
          <Link to="/connexion">Connexion</Link>
          <Link to="/inscription">Inscription</Link>
          <a href="/#fonctionnement">Le fonctionnement</a>
        </div>
        <small>© {new Date().getFullYear()} PFE Campus · Gestion des stages de fin d’études</small>
      </footer>
    </>
  );
}
