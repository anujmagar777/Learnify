import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAppBaseUrl, getProfessorEmail } from './mail';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getProfessorEmail', () => {
  it('prefers PROFESSOR_EMAIL over ABC_PROFESSOR_EMAIL', () => {
    vi.stubEnv('PROFESSOR_EMAIL', 'primary@example.com');
    vi.stubEnv('ABC_PROFESSOR_EMAIL', 'fallback@example.com');
    expect(getProfessorEmail()).toBe('primary@example.com');
  });

  it('falls back to ABC_PROFESSOR_EMAIL', () => {
    vi.stubEnv('PROFESSOR_EMAIL', '');
    vi.stubEnv('ABC_PROFESSOR_EMAIL', 'fallback@example.com');
    expect(getProfessorEmail()).toBe('fallback@example.com');
  });

  it('returns an empty string when neither is set', () => {
    vi.stubEnv('PROFESSOR_EMAIL', '');
    vi.stubEnv('ABC_PROFESSOR_EMAIL', '');
    expect(getProfessorEmail()).toBe('');
  });
});

describe('getAppBaseUrl', () => {
  it('uses APP_BASE_URL when set', () => {
    vi.stubEnv('APP_BASE_URL', 'https://learnify.example.com');
    expect(getAppBaseUrl()).toBe('https://learnify.example.com');
  });

  it('defaults to localhost', () => {
    vi.stubEnv('APP_BASE_URL', '');
    expect(getAppBaseUrl()).toBe('http://localhost:3000');
  });
});
