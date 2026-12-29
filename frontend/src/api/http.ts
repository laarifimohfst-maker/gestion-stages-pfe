import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '../config/app';
import { session } from './session';

interface ErrorPayload {
  message?: string;
  errors?: Record<string, string>;
}
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
const messages: Record<number, string> = {
  400: 'Vérifiez les informations saisies.',
  401: 'Votre session a expiré. Veuillez vous reconnecter.',
  403: 'Vous ne disposez pas des autorisations nécessaires.',
  404: 'Cette ressource est introuvable.',
  409: 'Cette opération est incompatible avec l’état actuel de la ressource.',
  413: 'Le fichier dépasse la limite de 5 Mo.',
  500: 'Le service rencontre une difficulté. Réessayez dans un instant.',
};
export function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError<ErrorPayload>(error)) {
    const status = error.response?.status ?? 0;
    const isLogin = error.config?.url === '/auth/login';
    const serverMessage = error.response?.data?.message;
    const message =
      isLogin && status === 401
        ? 'Identifiants incorrects ou compte indisponible. Vérifiez vos informations et la validation de votre compte.'
        : status === 0
          ? 'Connexion au serveur impossible. Vérifiez votre connexion et réessayez.'
          : status >= 500
            ? messages[500]
            : serverMessage || messages[status] || 'La demande n’a pas pu aboutir.';
    const fields = Object.fromEntries(
      Object.keys(error.response?.data?.errors ?? {}).map((field) => [field, 'Vérifiez ce champ.']),
    );
    return new ApiError(status, message, fields);
  }
  return new ApiError(
    0,
    error instanceof Error ? error.message : 'Une erreur inattendue est survenue.',
  );
}
export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: false,
  headers: { Accept: 'application/json' },
});
http.interceptors.request.use((config) => {
  if (
    !config.url?.startsWith('/') ||
    config.url.startsWith('//') ||
    config.url.includes('\\') ||
    config.baseURL !== API_BASE_URL ||
    new URL(config.url.slice(1), `${API_BASE_URL}/`).origin !== new URL(API_BASE_URL).origin
  ) {
    throw new ApiError(0, 'La destination de cette requête n’est pas autorisée.');
  }
  const token = session.token();
  if (token && !['/auth/login', '/auth/register'].includes(config.url))
    config.headers.set('Authorization', `Bearer ${token}`);
  else config.headers.delete('Authorization');
  return config;
});
http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (
      error.response?.status === 401 &&
      !['/auth/login', '/auth/register'].includes(error.config?.url ?? '')
    )
      session.clear();
    return Promise.reject(normalizeError(error));
  },
);
