import { describe, expect, it } from 'vitest';
import {
  getUserEmailFromRequest,
  getUserEmailFromRequestAsync,
} from './authServer';

// Minimal stand-in for the Next.js request object.
function request(headers = {}) {
  const values = new Map(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]),
  );
  return {
    headers: {
      get: (name) => values.get(String(name).toLowerCase()) ?? null,
    },
  };
}

describe('getUserEmailFromRequest', () => {
  it('reads and normalizes the x-user-email header', () => {
    expect(
      getUserEmailFromRequest(
        request({ 'x-user-email': ' User@Example.com ' }),
      ),
    ).toBe('user@example.com');
  });

  it('returns null when the header is missing or blank', () => {
    expect(getUserEmailFromRequest(request())).toBeNull();
    expect(
      getUserEmailFromRequest(request({ 'x-user-email': '   ' })),
    ).toBeNull();
    expect(getUserEmailFromRequest(undefined)).toBeNull();
  });
});

describe('getUserEmailFromRequestAsync', () => {
  it('falls back to the header when there is no session cookie', async () => {
    await expect(
      getUserEmailFromRequestAsync(
        request({ 'x-user-email': 'User@Example.com' }),
      ),
    ).resolves.toBe('user@example.com');
  });

  it('returns null when neither a cookie nor a header is present', async () => {
    await expect(getUserEmailFromRequestAsync(request())).resolves.toBeNull();
  });
});
