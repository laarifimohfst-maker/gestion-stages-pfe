import { z } from 'zod';
import { MAX_PDF_SIZE } from '../config/app';
import { localDate } from './format';
const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} est obligatoire.`).max(max, `${max} caractères maximum.`);
export const passwordSchema = z
  .string()
  .refine((value) => value.trim().length > 0, 'Le mot de passe est obligatoire.')
  .min(12, 'Utilisez au moins 12 caractères.')
  .max(72, '72 caractères maximum.')
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    '72 octets UTF-8 maximum (attention aux caractères accentués).',
  );
export const loginSchema = z.object({
  email: z.email('Saisissez une adresse e-mail valide.').max(254, '254 caractères maximum.'),
  password: z
    .string()
    .refine((value) => value.trim().length > 0, 'Le mot de passe est obligatoire.'),
});
export const registrationSchema = loginSchema
  .extend({ name: required('Le nom', 120), password: passwordSchema, confirmation: z.string() })
  .refine((value) => value.password === value.confirmation, {
    path: ['confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });
export const profileSchema = z.object({
  name: required('Le nom', 120),
  school: z.string().max(255, '255 caractères maximum.').optional(),
  specialization: z.string().max(255, '255 caractères maximum.').optional(),
  sector: z.string().max(255, '255 caractères maximum.').optional(),
  website: z
    .string()
    .max(255, '255 caractères maximum.')
    .refine(
      (v) => !v || /^https?:\/\/[^\s]+$/.test(v),
      'Utilisez une adresse commençant par http:// ou https://.',
    )
    .optional(),
  address: z.string().max(255, '255 caractères maximum.').optional(),
  department: z.string().max(255, '255 caractères maximum.').optional(),
});
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .refine((value) => value.trim().length > 0, 'Le mot de passe actuel est obligatoire.'),
    newPassword: passwordSchema,
    confirmation: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmation, {
    path: ['confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });
export const offerSchema = z.object({
  title: required('Le titre', 160),
  description: required('La description', 10000),
  location: required('Le lieu', 120),
  specialization: required('La spécialisation', 120),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choisissez une date valide.')
    .refine(
      (v) =>
        !Number.isNaN(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v &&
        v >= localDate(),
      'La date limite doit être aujourd’hui ou dans le futur.',
    ),
});
export const applicationSchema = z.object({
  motivation: z.string().max(4000, '4 000 caractères maximum.'),
});
export const observationSchema = z.object({ observation: required('L’observation', 4000) });
export async function validatePdf(file: File): Promise<string | null> {
  if (file.size === 0) return 'Ce fichier est vide.';
  if (file.size > MAX_PDF_SIZE) return 'Le CV doit peser au maximum 5 Mo.';
  if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf'))
    return 'Choisissez un fichier au format PDF.';
  const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...bytes) !== '%PDF-')
    return 'Le contenu du fichier n’est pas un PDF valide.';
  return null;
}
