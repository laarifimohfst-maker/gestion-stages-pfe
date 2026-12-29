let token: string | null = null;
let expiresAt = 0;
const listeners = new Set<() => void>();

export const session = {
  set(accessToken: string, expiresIn: number) {
    if (!accessToken || !Number.isFinite(expiresIn) || expiresIn <= 0)
      throw new Error('Session invalide.');
    let jwtExpiry = Infinity;
    try {
      const segment = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload: unknown = JSON.parse(atob(segment));
      if (
        typeof payload === 'object' &&
        payload !== null &&
        'exp' in payload &&
        typeof payload.exp === 'number'
      )
        jwtExpiry = payload.exp * 1000;
    } catch {
      throw new Error('Le serveur a retourné une session invalide.');
    }
    expiresAt = Math.min(Date.now() + expiresIn * 1000, jwtExpiry);
    if (expiresAt <= Date.now()) throw new Error('La session a expiré.');
    token = accessToken;
  },
  token() {
    if (token && expiresAt <= Date.now()) this.clear();
    return token;
  },
  expiresAt() {
    return expiresAt;
  },
  clear() {
    const hadToken = token !== null;
    token = null;
    expiresAt = 0;
    if (hadToken) listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
