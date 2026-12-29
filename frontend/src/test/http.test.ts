import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { http, normalizeError, ApiError } from '../api/http';
import { session } from '../api/session';
import { authApi, offerApi, resumeApi } from '../api';
import { tokenFixture } from './helpers';

describe('session et client HTTP', () => {
  it('garde le JWT uniquement en mémoire et efface une session expirée', () => {
    const token = tokenFixture(2);
    session.set(token, 2);
    expect(session.token()).toBe(token);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3000);
    expect(session.token()).toBeNull();
  });
  it('rejette les tokens illisibles et durées invalides', () => {
    expect(() => session.set('invalid', 3600)).toThrow();
    expect(() => session.set(tokenFixture(), 0)).toThrow();
  });
  it('joint le JWT aux appels protégés mais jamais à la connexion', async () => {
    const token = tokenFixture();
    session.set(token, 3600);
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }));
    const original = http.defaults.adapter;
    http.defaults.adapter = adapter;
    try {
      await offerApi.list({ q: 'Java', size: 12 });
      expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBe(`Bearer ${token}`);
      await authApi.login({ email: 'test@example.invalid', password: 'test' });
      expect(adapter.mock.calls[1][0].headers.get('Authorization')).toBeUndefined();
    } finally {
      http.defaults.adapter = original;
    }
  });
  it('bloque une URL externe avant de transmettre le token', async () => {
    session.set(tokenFixture(), 3600);
    await expect(http.get('https://outside.example.invalid/private')).rejects.toBeInstanceOf(
      ApiError,
    );
    await expect(http.get('//outside.example.invalid/private')).rejects.toBeInstanceOf(ApiError);
  });
  it('invalide la session après une réponse 401 protégée', async () => {
    session.set(tokenFixture(), 3600);
    const original = http.defaults.adapter;
    http.defaults.adapter = async (config) => {
      throw new AxiosError('unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        status: 401,
        data: {},
        headers: new AxiosHeaders(),
        statusText: 'Unauthorized',
        config,
      } as AxiosResponse);
    };
    try {
      await expect(offerApi.list()).rejects.toMatchObject({ status: 401 });
      expect(session.token()).toBeNull();
    } finally {
      http.defaults.adapter = original;
    }
  });
  it('gère les erreurs serveur sans exposer de détails internes', () => {
    const config = { url: '/offers', headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    const error = new AxiosError('internal', 'ERR_BAD_RESPONSE', config, undefined, {
      status: 500,
      data: { message: 'SQL password secret' },
      statusText: '',
      headers: {},
      config,
    });
    expect(normalizeError(error).message).not.toContain('SQL');
    expect(normalizeError(new AxiosError('network')).message).toContain(
      'Connexion au serveur impossible',
    );
  });
  it('envoie un CV en multipart sans fixer manuellement le boundary', async () => {
    const original = http.defaults.adapter;
    let body: unknown;
    http.defaults.adapter = async (config) => {
      body = config.data;
      return { data: { id: 1 }, status: 200, statusText: 'OK', headers: {}, config };
    };
    try {
      await resumeApi.upload(new File(['%PDF-'], 'cv.pdf', { type: 'application/pdf' }));
      expect(body).toBeInstanceOf(FormData);
      expect((body as FormData).get('file')).toBeInstanceOf(File);
    } finally {
      http.defaults.adapter = original;
    }
  });
});
