import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  adminApi,
  applicationApi,
  authApi,
  internshipApi,
  offerApi,
  resumeApi,
  studentApi,
  userApi,
} from '../api';
import { ApiError } from '../api/http';
import {
  applicationFixture,
  mockSession,
  offerFixture,
  pageFixture,
  renderApplication,
  userFixture,
} from './helpers';
import type { Role } from '../types/domain';

async function signIn(role: Role = 'STUDENT') {
  mockSession(role);
  renderApplication('/connexion');
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/Adresse e-mail/), 'test@example.invalid');
  await user.type(screen.getByLabelText(/^Mot de passe/), 'Mot-de-passe-de-test');
  await user.click(screen.getByRole('button', { name: /Se connecter/ }));
  await screen.findByRole('heading', { name: `Bonjour, Profil ${role}.` });
  return user;
}
describe('authentification et routes', () => {
  it.each<Role>(['STUDENT', 'COMPANY', 'SUPERVISOR', 'ADMIN'])(
    'redirige le rôle %s vers son espace',
    async (role) => {
      await signIn(role);
      expect(
        await screen.findByRole('heading', { name: `Bonjour, Profil ${role}.` }),
      ).toBeVisible();
      expect(userApi.me).toHaveBeenCalled();
    },
  );
  it('redirige une route privée sans session vers la connexion', async () => {
    renderApplication('/admin/utilisateurs');
    expect(
      await screen.findByRole('heading', { name: 'Heureux de vous retrouver.' }),
    ).toBeVisible();
  });
  it('affiche les erreurs de connexion sans inventer le statut du compte', async () => {
    mockSession();
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError(401, 'Identifiants incorrects ou compte indisponible.'),
    );
    renderApplication('/connexion');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Adresse e-mail/), 'test@example.invalid');
    await user.type(screen.getByLabelText(/^Mot de passe/), 'incorrect');
    await user.click(screen.getByRole('button', { name: /Se connecter/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('compte indisponible');
  });
  it('valide les formulaires avant une inscription publique étudiant', async () => {
    vi.spyOn(authApi, 'register').mockResolvedValue({ ...userFixture(), status: 'PENDING' });
    renderApplication('/inscription/etudiant');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Créer mon compte/ }));
    expect(authApi.register).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Nom complet/), 'Étudiant fictif');
    await user.type(screen.getByLabelText(/Adresse e-mail/), 'student@example.invalid');
    await user.type(screen.getByLabelText('Mot de passe *'), 'Mot-de-passe-de-test');
    await user.type(screen.getByLabelText(/Confirmer le mot de passe/), 'Mot-de-passe-de-test');
    await user.click(screen.getByRole('button', { name: /Créer mon compte/ }));
    expect(
      await screen.findByRole('heading', { name: 'Votre prochain chapitre se prépare.' }),
    ).toBeVisible();
    expect(authApi.register).toHaveBeenCalledWith(expect.objectContaining({ role: 'STUDENT' }));
    expect(authApi.register).not.toHaveBeenCalledWith(
      expect.objectContaining({ confirmation: expect.anything() }),
    );
  });
  it('ne propose aucune inscription publique administrateur', async () => {
    renderApplication('/inscription');
    expect(await screen.findByRole('link', { name: /Créer mon compte étudiant/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Créer.*administrateur/ })).not.toBeInTheDocument();
  });
});
describe('parcours métier', () => {
  it('invite à déposer le CV manquant avant toute candidature', async () => {
    const user = await signIn();
    vi.mocked(offerApi.list).mockResolvedValue(pageFixture([offerFixture]));
    vi.spyOn(offerApi, 'get').mockResolvedValue(offerFixture);
    vi.mocked(resumeApi.metadata).mockRejectedValue(new ApiError(404, 'Ressource introuvable'));
    await user.click(
      within(screen.getByRole('navigation', { name: 'Navigation de l’espace' })).getByRole('link', {
        name: 'Explorer les offres',
      }),
    );
    await user.click(await screen.findByRole('link', { name: 'Voir l’offre Projet Java de test' }));
    expect(await screen.findByText(/Déposez votre CV PDF/)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Envoyer ma candidature/ }),
    ).not.toBeInTheDocument();
  });
  it('met à jour le profil étudiant via les champs autorisés', async () => {
    const user = await signIn();
    const update = vi
      .spyOn(studentApi, 'update')
      .mockResolvedValue({ ...userFixture(), name: 'Profil actualisé' });
    await user.click(screen.getByRole('link', { name: 'Mon profil' }));
    const name = await screen.findByLabelText('Nom *');
    await user.clear(name);
    await user.type(name, 'Profil actualisé');
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/ }));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Profil actualisé', school: 'École fictive' }),
      ),
    );
    expect(update).not.toHaveBeenCalledWith(expect.objectContaining({ role: expect.anything() }));
  });
  it('change le mot de passe puis ferme la session', async () => {
    const user = await signIn();
    const change = vi.spyOn(userApi, 'password').mockResolvedValue(undefined);
    await user.click(screen.getByRole('link', { name: 'Mon profil' }));
    await user.type(await screen.findByLabelText(/^Mot de passe actuel/), 'Mot-de-passe-de-test');
    await user.type(screen.getByLabelText(/^Nouveau mot de passe/), 'Nouveau-mot-de-passe');
    await user.type(
      screen.getByLabelText(/^Confirmer le nouveau mot de passe/),
      'Nouveau-mot-de-passe',
    );
    await user.click(screen.getByRole('button', { name: 'Mettre à jour le mot de passe' }));
    await waitFor(() =>
      expect(change).toHaveBeenCalledWith({
        currentPassword: 'Mot-de-passe-de-test',
        newPassword: 'Nouveau-mot-de-passe',
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Heureux de vous retrouver.' }),
    ).toBeVisible();
  });
  it('postule à une offre publiée avec un CV existant', async () => {
    const user = await signIn();
    vi.mocked(offerApi.list).mockResolvedValue(pageFixture([offerFixture]));
    vi.spyOn(offerApi, 'get').mockResolvedValue(offerFixture);
    const apply = vi.spyOn(applicationApi, 'apply').mockResolvedValue(applicationFixture);
    await user.click(
      within(screen.getByRole('navigation', { name: 'Navigation de l’espace' })).getByRole('link', {
        name: 'Explorer les offres',
      }),
    );
    await user.click(await screen.findByRole('link', { name: 'Voir l’offre Projet Java de test' }));
    await user.type(await screen.findByLabelText(/Votre motivation/), 'Mon projet de stage');
    await user.click(screen.getByRole('button', { name: /Envoyer ma candidature/ }));
    await waitFor(() => expect(apply).toHaveBeenCalledWith(11, 'Mon projet de stage'));
    expect(await screen.findByRole('heading', { name: 'Mes candidatures' })).toBeVisible();
  });
  it('ne propose pas de nouvelle candidature lorsqu’elle existe déjà', async () => {
    const user = await signIn();
    vi.mocked(offerApi.list).mockResolvedValue(pageFixture([offerFixture]));
    vi.spyOn(offerApi, 'get').mockResolvedValue(offerFixture);
    vi.mocked(applicationApi.list).mockResolvedValue(pageFixture([applicationFixture]));
    await user.click(
      within(screen.getByRole('navigation', { name: 'Navigation de l’espace' })).getByRole('link', {
        name: 'Explorer les offres',
      }),
    );
    await user.click(await screen.findByRole('link', { name: 'Voir l’offre Projet Java de test' }));
    expect(await screen.findByText(/Vous avez déjà candidaté à cette offre/)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Envoyer ma candidature/ }),
    ).not.toBeInTheDocument();
  });
  it('enregistre une observation sur un stage affecté à l’encadrant', async () => {
    const user = await signIn('SUPERVISOR');
    const stage = {
      id: 99,
      studentId: 1,
      applicationId: 21,
      supervisorId: 3,
      status: 'IN_PROGRESS' as const,
    };
    vi.mocked(internshipApi.list).mockResolvedValue(pageFixture([stage]));
    vi.spyOn(internshipApi, 'get').mockResolvedValue(stage);
    vi.spyOn(internshipApi, 'followUps').mockResolvedValue(pageFixture());
    const observe = vi.spyOn(internshipApi, 'observe').mockResolvedValue({
      id: 1,
      internshipId: 99,
      authorId: 3,
      observation: 'Progression satisfaisante',
      createdAt: '2026-12-28T10:00:00Z',
    });
    await user.click(screen.getByRole('link', { name: 'Suivi des stages' }));
    await user.click(await screen.findByRole('link', { name: 'Consulter le stage 99' }));
    await user.type(
      await screen.findByLabelText(/^Votre observation/),
      'Progression satisfaisante',
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer l’observation' }));
    await waitFor(() => expect(observe).toHaveBeenCalledWith(99, 'Progression satisfaisante'));
  });
  it('déconnecte explicitement et protège les données de session', async () => {
    const user = await signIn();
    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(
      await screen.findByRole('heading', { name: 'Heureux de vous retrouver.' }),
    ).toBeVisible();
  });
  it('recherche et consulte les véritables formats d’offres', async () => {
    const user = await signIn();
    vi.mocked(offerApi.list).mockResolvedValue(pageFixture([offerFixture]));
    await user.click(
      within(screen.getByRole('navigation', { name: 'Navigation de l’espace' })).getByRole('link', {
        name: 'Explorer les offres',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Explorez les opportunités' })).toBeVisible();
    expect(await screen.findByRole('heading', { name: offerFixture.title })).toBeVisible();
    await user.type(screen.getByLabelText('Rechercher une offre'), 'Java');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));
    await waitFor(() =>
      expect(offerApi.list).toHaveBeenCalledWith(expect.objectContaining({ q: 'Java' })),
    );
  });
  it('confirme le retrait irréversible d’une candidature en attente', async () => {
    const user = await signIn();
    vi.spyOn(applicationApi, 'get').mockResolvedValue(applicationFixture);
    vi.spyOn(offerApi, 'get').mockResolvedValue(offerFixture);
    vi.mocked(applicationApi.list).mockResolvedValue(pageFixture([applicationFixture]));
    const withdraw = vi
      .spyOn(applicationApi, 'status')
      .mockResolvedValue({ ...applicationFixture, status: 'WITHDRAWN' });
    await user.click(screen.getByRole('link', { name: 'Mes candidatures' }));
    await user.click(await screen.findByRole('link', { name: 'Consulter la candidature 21' }));
    await user.click(await screen.findByRole('button', { name: 'Retirer ma candidature' }));
    expect(withdraw).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
    await waitFor(() => expect(withdraw).toHaveBeenCalledWith(21, 'WITHDRAWN'));
  });
  it('affiche une erreur d’API et permet de réessayer', async () => {
    const user = await signIn();
    vi.mocked(offerApi.list).mockRejectedValue(new ApiError(500, 'Le service est indisponible.'));
    await user.click(
      within(screen.getByRole('navigation', { name: 'Navigation de l’espace' })).getByRole('link', {
        name: 'Explorer les offres',
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('indisponible');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
  it('refuse un faux CV PDF avant tout appel de dépôt', async () => {
    const user = await signIn();
    const upload = vi.spyOn(resumeApi, 'upload');
    await user.click(screen.getByRole('link', { name: 'Mon CV' }));
    const file = new File(['not pdf'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(file, 'slice', {
      value: () => ({ arrayBuffer: async () => new TextEncoder().encode('hello').buffer }),
    });
    await user.upload(await screen.findByLabelText('Choisir un CV PDF'), file);
    await user.click(screen.getByRole('button', { name: 'Remplacer mon CV' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('n’est pas un PDF valide');
    expect(upload).not.toHaveBeenCalled();
  });
  it('soumet un CV valide en remplacement', async () => {
    const user = await signIn();
    const upload = vi.spyOn(resumeApi, 'upload').mockResolvedValue({
      id: 8,
      studentId: 1,
      originalName: 'cv.pdf',
      size: 8,
      updatedAt: '2026-12-28T10:00:00Z',
    });
    await user.click(screen.getByRole('link', { name: 'Mon CV' }));
    const file = new File(['%PDF-1.7'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(file, 'slice', {
      value: () => ({ arrayBuffer: async () => new TextEncoder().encode('%PDF-').buffer }),
    });
    await user.upload(await screen.findByLabelText('Choisir un CV PDF'), file);
    await user.click(screen.getByRole('button', { name: 'Remplacer mon CV' }));
    await waitFor(() => expect(upload).toHaveBeenCalledWith(file));
  });
  it('demande confirmation avant de valider un compte administrativement', async () => {
    const user = await signIn('ADMIN');
    vi.mocked(adminApi.users).mockResolvedValue(
      pageFixture([{ ...userFixture(), status: 'PENDING' }]),
    );
    const validate = vi.spyOn(adminApi, 'accountStatus').mockResolvedValue(userFixture());
    await user.click(screen.getByRole('link', { name: 'Utilisateurs' }));
    await user.click(
      await screen.findByRole('link', { name: 'Consulter le compte de Profil STUDENT' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Valider le compte' }));
    expect(validate).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmer' }));
    await waitFor(() => expect(validate).toHaveBeenCalledWith(1, 'ACTIVE'));
  });
});
