import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getChatImageAccessUrl,
  getEvidenceFileAccessUrl,
  MAX_CHAT_IMAGE_SIZE,
  validateChatImageFile,
} from './cloudinary.utility.js';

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
    expect(() =>
      getEvidenceFileAccessUrl('evidence-file:bad-reference'),
    ).toThrow('Stored evidence file reference is invalid');
  });

  it('creates a short-lived authenticated URL for chat images', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test-cloud');
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');
    vi.stubEnv('CHAT_IMAGE_URL_TTL_SECONDS', '120');

    const now = Math.floor(Date.now() / 1000);
    const url = getChatImageAccessUrl('sen/chat/photo-id', 'image/jpeg');
    const parsedUrl = new URL(url);

    expect(parsedUrl.searchParams.get('type')).toBe('authenticated');
    expect(
      Number(parsedUrl.searchParams.get('expires_at')),
    ).toBeGreaterThanOrEqual(now + 120);
    expect(url).not.toContain('test-secret');
  });
});

describe('validateChatImageFile', () => {
  it('accepts a PNG whose file signature matches its MIME type', () => {
    const buffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    expect(() =>
      validateChatImageFile({
        mimetype: 'image/png',
        originalname: 'photo.png',
        size: buffer.length,
        buffer,
      }),
    ).not.toThrow();
  });

  it('rejects empty files, oversized files, unsupported types, and spoofed MIME types', () => {
    expect(() =>
      validateChatImageFile({
        mimetype: 'image/jpeg',
        originalname: 'empty.jpg',
        size: 0,
        buffer: Buffer.alloc(0),
      }),
    ).toThrow('must not be empty');

    const oversized = Buffer.alloc(MAX_CHAT_IMAGE_SIZE + 1);
    oversized.set([0xff, 0xd8, 0xff]);
    expect(() =>
      validateChatImageFile({
        mimetype: 'image/jpeg',
        originalname: 'large.jpg',
        size: oversized.length,
        buffer: oversized,
      }),
    ).toThrow('5 MB or smaller');

    expect(() =>
      validateChatImageFile({
        mimetype: 'image/gif',
        originalname: 'unsupported.gif',
        size: 4,
        buffer: Buffer.from('GIF8'),
      }),
    ).toThrow('valid JPEG, PNG and WebP');

    expect(() =>
      validateChatImageFile({
        mimetype: 'image/jpeg',
        originalname: 'renamed.jpg',
        size: 12,
        buffer: Buffer.from('not an image'),
      }),
    ).toThrow('valid JPEG, PNG and WebP');
  });
});
