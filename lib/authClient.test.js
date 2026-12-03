// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AUTH_STORAGE_KEY,
  clearStoredUser,
  getStoredUser,
  normalizeEmail,
  setStoredUser,
} from './authClient';

describe('normalizeEmail', () => {
  it('trims and lowercases valid emails', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
  });

  it('returns null for empty or non-string values', () => {
    expect(normalizeEmail('   ')).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
    expect(normalizeEmail(123)).toBeNull();
  });
});

describe('stored user', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('round-trips a stored user', () => {
    setStoredUser({ email: '  User@Example.com ', name: '  Ada  ' });
    expect(getStoredUser()).toEqual({
      email: 'user@example.com',
      name: 'Ada',
    });
  });

  it('does not store users without a valid email', () => {
    setStoredUser({ email: '   ', name: 'Ada' });
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('returns null for corrupt stored data', () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, '{not json');
    expect(getStoredUser()).toBeNull();
  });

  it('clears the stored user', () => {
    setStoredUser({ email: 'user@example.com', name: 'Ada' });
    clearStoredUser();
    expect(getStoredUser()).toBeNull();
  });
});
