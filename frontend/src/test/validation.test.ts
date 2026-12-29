import { describe, expect, it } from 'vitest';
import {
  applicationSchema,
  changePasswordSchema,
  offerSchema,
  passwordSchema,
  profileSchema,
  registrationSchema,
  validatePdf,
} from '../utils/validation';
import { localDate, routeId } from '../utils/format';

describe('validation conforme aux DTO Spring', () => {
  it('interdit les mots de passe courts et supérieurs à 72 octets UTF-8', () => {
    expect(passwordSchema.safeParse('court').success).toBe(false);
    expect(passwordSchema.safeParse('é'.repeat(40)).success).toBe(false);
    expect(passwordSchema.safeParse('Mot-de-passe-de-test').success).toBe(true);
  });
  it('valide les confirmations et les adresses e-mail', () => {
    expect(
      registrationSchema.safeParse({
        name: 'Étudiant test',
        email: 'incorrect',
        password: 'Mot-de-passe-de-test',
        confirmation: 'différent',
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'ancien',
        newPassword: 'Mot-de-passe-de-test',
        confirmation: 'différent',
      }).success,
    ).toBe(false);
  });
  it('valide les dates et la longueur des offres', () => {
    const input = {
      title: 'Stage test',
      description: 'Projet fictif',
      location: 'Lieu',
      specialization: 'Java',
      deadline: localDate(),
    };
    expect(offerSchema.safeParse(input).success).toBe(true);
    expect(offerSchema.safeParse({ ...input, deadline: '2000-01-01' }).success).toBe(false);
    expect(offerSchema.safeParse({ ...input, title: 'a'.repeat(161) }).success).toBe(false);
  });
  it('refuse les URL de profil actives ou les messages trop longs', () => {
    expect(profileSchema.safeParse({ name: 'Test', website: 'javascript:alert(1)' }).success).toBe(
      false,
    );
    expect(applicationSchema.safeParse({ motivation: 'a'.repeat(4001) }).success).toBe(false);
  });
  it('accepte uniquement les identifiants entiers positifs', () => {
    expect(routeId('4')).toBe(4);
    for (const value of ['0', '-1', '1.2', 'NaN', 'https://example.invalid'])
      expect(routeId(value)).toBe(0);
  });
  it('refuse un PDF vide, trop gros ou un faux type de fichier', async () => {
    expect(await validatePdf(new File([], 'cv.pdf', { type: 'application/pdf' }))).toContain(
      'vide',
    );
    expect(
      await validatePdf(
        new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'cv.pdf', { type: 'application/pdf' }),
      ),
    ).toContain('5 Mo');
    expect(await validatePdf(new File(['%PDF-'], 'cv.txt', { type: 'text/plain' }))).toContain(
      'format PDF',
    );
  });
  it('vérifie la signature du contenu PDF avant le dépôt', async () => {
    const blob = (content: string) => {
      const file = new File([content], 'cv.pdf', { type: 'application/pdf' });
      Object.defineProperty(file, 'slice', {
        value: () => ({
          arrayBuffer: async () => new TextEncoder().encode(content.slice(0, 5)).buffer,
        }),
      });
      return file;
    };
    expect(await validatePdf(blob('hello'))).toContain('n’est pas un PDF');
    expect(await validatePdf(blob('%PDF-1.7'))).toBeNull();
  });
});
