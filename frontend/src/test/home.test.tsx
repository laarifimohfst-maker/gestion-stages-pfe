import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HomePage } from '../pages/public/HomePage';

describe('Parcours public par profil', () => {
  it('oriente chaque profil vers son inscription ou son accès encadrant', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    const profiles = within(screen.getByRole('group', { name: 'Choisir votre profil' }));
    expect(profiles.getByRole('button', { name: 'Étudiant' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Créer mon espace étudiant' })).toHaveAttribute(
      'href',
      '/inscription/etudiant',
    );
    await user.click(profiles.getByRole('button', { name: 'Entreprise' }));
    expect(profiles.getByRole('button', { name: 'Étudiant' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('heading', { name: 'Faites place aux idées neuves.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Créer mon espace entreprise' })).toHaveAttribute(
      'href',
      '/inscription/entreprise',
    );
    await user.click(profiles.getByRole('button', { name: 'Encadrant' }));
    expect(screen.getByText('Votre compte encadrant est créé par l’administration.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Accéder à mon espace' })).toHaveAttribute(
      'href',
      '/connexion',
    );
  });
});
