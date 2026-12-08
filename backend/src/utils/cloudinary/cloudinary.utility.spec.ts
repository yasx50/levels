import { afterEach, describe, expect, it, vi } from 'vitest';

import { getEvidenceFileAccessUrl } from './cloudinary.utility.js';

describe('getEvidenceFileAccessUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('creates an expiring authenticated download URL', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test-cloud');
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');

    const url = getEvidenceFileAccessUrl(
      'evidence-file:image:evidence%2Fportfolio:png',
    );
    const parsedUrl = new URL(url);

    expect(parsedUrl.searchParams.get('public_id')).toBe('evidence/portfolio');
    expect(parsedUrl.searchParams.get('type')).toBe('authenticated');
    expect(Number(parsedUrl.searchParams.get('expires_at'))).toBeGreaterThan(
      Math.floor(Date.now() / 1000),
    );
  });

  it('preserves legacy file URLs', () => {
    const url = 'https://example.com/evidence.pdf';

    expect(getEvidenceFileAccessUrl(url)).toBe(url);
  });

  it('rejects malformed internal file references', () => {
    expect(() => getEvidenceFileAccessUrl('evidence-file:bad-reference')).toThrow(
      'Stored evidence file reference is invalid',
    );
  });
});
