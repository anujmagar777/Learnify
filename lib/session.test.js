import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createRawSessionToken,
  getSessionCookieName,
  getSessionCookieOptions,
  getSessionExpiryDate,
  hashSessionToken,
  ONE_WEEK_SECONDS,
} from './session';

describe('session tokens', () => {
  it('creates a URL-safe 43-character token', () => {
    expect(createRawSessionToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('creates a different token on each call', () => {
    expect(createRawSessionToken()).not.toBe(createRawSessionToken());
  });

  it('hashes a token to a deterministic sha256 hex digest', () => {
    const hash = hashSessionToken('raw-token');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashSessionToken('raw-token')).toBe(hash);
    expect(hashSessionToken('other-token')).not.toBe(hash);
  });

  it('returns null for empty or non-string tokens', () => {
    expect(hashSessionToken('')).toBeNull();
    expect(hashSessionToken(undefined)).toBeNull();
    expect(hashSessionToken(42)).toBeNull();
  });
});

describe('session cookies', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses a single cookie name', () => {
    expect(getSessionCookieName()).toBe('learnify_session');
  });

  it('marks the cookie httpOnly and lax with a one-week max age', () => {
    expect(getSessionCookieOptions()).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: ONE_WEEK_SECONDS,
    });
  });

  it('sets secure only in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(getSessionCookieOptions().secure).toBe(true);
    vi.stubEnv('NODE_ENV', 'development');
    expect(getSessionCookieOptions().secure).toBe(false);
  });

  it('expires one week from now', () => {
    const before = Date.now();
    const expiry = getSessionExpiryDate().getTime();
    const after = Date.now();
    expect(expiry).toBeGreaterThanOrEqual(before + ONE_WEEK_SECONDS * 1000);
    expect(expiry).toBeLessThanOrEqual(after + ONE_WEEK_SECONDS * 1000);
  });
});
