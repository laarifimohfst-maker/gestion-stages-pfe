import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  FileCheck2,
  GraduationCap,
  NotebookPen,
} from 'lucide-react';
import { CampusIllustration } from '../../assets/CampusIllustration';

const journeys = [
  {
    role: 'Étudiant',
    icon: GraduationCap,
    title: 'Un projet à votre mesure.',
    text: 'De votre premier CV au suivi de votre stage, retrouvez chaque étape de votre PFE dans un espace personnel.',
    steps: [
      'Complétez votre profil et déposez votre CV',
      'Explorez les offres et envoyez vos candidatures',
      'Suivez votre stage avec votre encadrant',
    ],
    action: 'Créer mon espace étudiant',
    path: '/inscription/etudiant',
    note: 'Votre compte sera accessible après validation par l’administration.',
  },
  {
    role: 'Entreprise',
    icon: BriefcaseBusiness,
    title: 'Faites place aux idées neuves.',
    text: 'Présentez vos projets aux étudiants et gardez une vue claire sur vos offres, les CV reçus et vos décisions.',
    steps: [
      'Créez votre compte entreprise',
      'Publiez une offre soumise à validation',
      'Consultez les CV et choisissez vos futurs stagiaires',
    ],
    action: 'Créer mon espace entreprise',
    path: '/inscription/entreprise',
    note: 'Les comptes et les offres sont validés par l’administration.',
  },
  {
    role: 'Encadrant',
    icon: NotebookPen,
    title: 'Gardez le fil de chaque parcours.',
    text: 'Retrouvez les étudiants qui vous sont affectés, partagez vos observations et accompagnez l’avancement de leurs stages.',
    steps: [
      'Retrouvez les étudiants qui vous sont affectés',
      'Consultez les informations de chaque stage',
      'Ajoutez vos observations et suivez la progression',
    ],
    action: 'Accéder à mon espace',
    path: '/connexion',
    note: 'Votre compte encadrant est créé par l’administration.',
  },
];

export function HomePage() {
  const [selected, setSelected] = useState(0);
  const journey = journeys[selected];
  return (
    <>
      <section className="landing-intro" aria-label="Présentation de PFE Campus">
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="tiny-line" />
              DU CAMPUS À VOTRE PREMIER PROJET
            </p>
            <h1>
              Votre PFE
              <br />
              <em>prend forme.</em>
            </h1>
            <p className="hero-description">
              Une opportunité à trouver. Un projet à construire. Un parcours à partager. Réunissez
              toutes les étapes de votre stage de fin d’études au même endroit.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to="/inscription/etudiant">
                Je trouve mon stage <ArrowUpRight size={19} />
              </Link>
              <Link className="text-link" to="/inscription/entreprise">
                Je recrute un talent <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-reassurance">
              <span className="reassurance-mark">
                <Check size={13} />
              </span>
              <span>Des comptes validés. Des parcours accompagnés.</span>
            </div>
            <a className="hero-scroll" href="#fonctionnement">
              Découvrir le parcours <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="journey-art">
            <div className="journey-art-heading">
              <span>PFE CAMPUS — LE CARNET DE PARCOURS</span>
              <span aria-hidden="true">↗</span>
            </div>
            <div className="campus-scene">
              <CampusIllustration />
            </div>
            <div className="journey-sheet">
              <div className="sheet-heading">
                <span className="sheet-tab">DU PROJET À L’EXPÉRIENCE</span>
                <GraduationCap size={24} strokeWidth={1.4} />
              </div>
              <h2>Le fil de votre PFE.</h2>
              <ol className="sheet-steps">
                <li>
                  <span>01</span>
                  <div>
                    <strong>Votre profil</strong>
                    <small>Un CV, des compétences, une ambition.</small>
                  </div>
                  <FileCheck2 size={18} />
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>La bonne opportunité</strong>
                    <small>Des offres et des candidatures à suivre.</small>
                  </div>
                  <BriefcaseBusiness size={18} />
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>Un stage accompagné</strong>
                    <small>Un encadrant et un suivi partagé.</small>
                  </div>
                  <NotebookPen size={18} />
                </li>
              </ol>
              <div className="sheet-footer">
                <span>Votre prochain chapitre commence ici.</span>
                <ArrowUpRight size={17} />
              </div>
            </div>
            <span className="journey-margin" aria-hidden="true">
              LES IDÉES D’AUJOURD’HUI. LES PROJETS DE DEMAIN.
            </span>
          </div>
        </section>
        <section className="audience-strip" aria-label="Les espaces de la plateforme">
          <span>
            Un même projet.
            <br />
            <strong>Trois regards pour avancer.</strong>
          </span>
          <div>
            <GraduationCap />
            Étudiants
          </div>
          <div>
            <BriefcaseBusiness />
            Entreprises
          </div>
          <div>
            <NotebookPen />
            Encadrants
          </div>
        </section>
      </section>
      <section className="landing-section journey-section" id="fonctionnement">
        <div className="section-heading">
          <div>
            <p className="eyebrow">UN ESPACE POUR CHACUN</p>
            <h2>
              À chaque rôle,
              <br />
              <em>son point de départ.</em>
            </h2>
          </div>
          <p>
            Choisissez votre profil pour découvrir
            <br />
            comment avancer avec PFE Campus.
          </p>
        </div>
        <div className="journey-picker">
          <div className="journey-options" role="group" aria-label="Choisir votre profil">
            {journeys.map(({ role, icon: Icon }, index) => (
              <button
                key={role}
                type="button"
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
              >
                <Icon size={23} strokeWidth={1.5} />
                <span>{role}</span>
                <ArrowUpRight size={18} />
              </button>
            ))}
            <p>Étudiants, entreprises et encadrants : chacun son espace, un parcours commun.</p>
          </div>
          <div className="journey-detail" aria-live="polite" aria-atomic="true">
            <span className="journey-kicker">LE PARCOURS {journey.role.toUpperCase()}</span>
            <h3>{journey.title}</h3>
            <p>{journey.text}</p>
            <ol>
              {journey.steps.map((step, index) => (
                <li key={step}>
                  <span>0{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <Link className="button button-primary" to={journey.path}>
              {journey.action}
              <ArrowUpRight size={18} />
            </Link>
            <small>{journey.note}</small>
          </div>
        </div>
      </section>
      <section className="company-section" id="entreprises">
        <div className="company-visual">
          <span className="eyebrow">CÔTÉ ENTREPRISE</span>
          <h2>
            Le début
            <br />
            d’une belle
            <br />
            <em>collaboration.</em>
          </h2>
          <div className="company-signature">
            <BriefcaseBusiness size={30} strokeWidth={1.2} />
            <span>
              Vos projets.
              <br />
              <strong>Leur premier terrain d’expression.</strong>
            </span>
          </div>
        </div>
        <div className="company-copy">
          <p className="eyebrow">DE NOUVELLES PERSPECTIVES</p>
          <h2>
            Vos futurs talents
            <br />
            ont des idées pour vous.
          </h2>
          <p>
            Proposez un projet concret. Rencontrez les compétences qui lui donneront vie. Gérez vos
            recrutements de stagiaires dans un espace dédié.
          </p>
          <ul>
            {[
              'Des offres soumises à une validation transparente',
              'Les candidatures et les CV réunis au même endroit',
              'Un suivi clair de chaque décision',
            ].map((text) => (
              <li key={text}>
                <Check size={18} />
                {text}
              </li>
            ))}
          </ul>
          <Link className="text-link" to="/inscription/entreprise">
            Ouvrir mon espace entreprise
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <section className="final-cta">
        <div>
          <p className="eyebrow">LA SUITE VOUS APPARTIENT</p>
          <h2>
            Un projet commence
            <br />
            <em>par une rencontre.</em>
          </h2>
          <p>Faites le premier pas vers votre stage de fin d’études.</p>
        </div>
        <Link className="button button-primary button-large" to="/inscription">
          Rejoindre PFE Campus
          <ArrowUpRight size={19} />
        </Link>
      </section>
    </>
  );
}
