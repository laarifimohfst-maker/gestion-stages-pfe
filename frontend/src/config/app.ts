import type { Role } from '../types/domain';

const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim() || '/api';
const parsedBase = new URL(configuredBase, window.location.origin);
if (
  !['http:', 'https:'].includes(parsedBase.protocol) ||
  parsedBase.username ||
  parsedBase.password ||
  parsedBase.search ||
  parsedBase.hash
) {
  throw new Error('VITE_API_BASE_URL doit être une URL HTTP(S) sans identifiants ni paramètres.');
}
export const API_BASE_URL = parsedBase.href.replace(/\/$/, '');
export const roleLabels: Record<Role, string> = {
  STUDENT: 'Étudiant',
  COMPANY: 'Entreprise',
  SUPERVISOR: 'Encadrant',
  ADMIN: 'Administration',
};
export const rolePaths: Record<Role, string> = {
  STUDENT: '/etudiant',
  COMPANY: '/entreprise',
  SUPERVISOR: '/encadrant',
  ADMIN: '/admin',
};
export const MAX_PDF_SIZE = 5 * 1024 * 1024;
