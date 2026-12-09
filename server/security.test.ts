import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowRateLimiter } from './rateLimit.ts';
import {
  ImagePayloadValidationError,
  detectImageMimeFromMagicBytes,
  parseAndValidateImagePayload,
} from './imageValidation.ts';
import { extractBearerToken } from './firebaseAuth.ts';

test('rate limiter allows up to 10 requests per minute per user and blocks the 11th', () => {
  const limiter = new SlidingWindowRateLimiter(10, 60_000);
  const start = 1_700_000_000_000;

  for (let i = 0; i < 10; i++) {
    const res = limiter.check('user_a', start + i * 1000);
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, 9 - i);
  }

  const blocked = limiter.check('user_a', start + 20_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  // Separate user is unaffected
  const otherUser = limiter.check('user_b', start + 20_000);
  assert.equal(otherUser.allowed, true);

  // Window resets after 60s
  const afterWindow = limiter.check('user_a', start + 61_000);
  assert.equal(afterWindow.allowed, true);
});

test('validates JPEG, PNG, and WebP magic bytes and rejects non-images or SVG', () => {
  const jpegBytes = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    Buffer.alloc(64, 0x11),
  ]);
  const pngBytes = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(64, 0x22),
  ]);
  const webpBytes = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from('WEBP'),
    Buffer.alloc(64, 0x33),
  ]);
  const svgBytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

  assert.equal(detectImageMimeFromMagicBytes(jpegBytes), 'image/jpeg');
  assert.equal(detectImageMimeFromMagicBytes(pngBytes), 'image/png');
  assert.equal(detectImageMimeFromMagicBytes(webpBytes), 'image/webp');
  assert.equal(detectImageMimeFromMagicBytes(svgBytes), null);

  const parsed = parseAndValidateImagePayload(
    `data:image/png;base64,${pngBytes.toString('base64')}`,
    'image/png',
  );
  assert.equal(parsed.mimeType, 'image/png');
  assert.equal(parsed.byteLength, pngBytes.length);

  assert.throws(
    () =>
      parseAndValidateImagePayload(
        `data:image/svg+xml;base64,${svgBytes.toString('base64')}`,
        'image/svg+xml',
      ),
    (err: unknown) => err instanceof ImagePayloadValidationError && err.status === 400,
  );

  // Spoofed MIME header with non-image magic bytes must also fail
  assert.throws(
    () =>
      parseAndValidateImagePayload(
        `data:image/jpeg;base64,${svgBytes.toString('base64')}`,
        'image/jpeg',
      ),
    (err: unknown) => err instanceof ImagePayloadValidationError && err.status === 400,
  );
});

test('extracts Bearer token cleanly', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer token123'), 'token123');
  assert.equal(extractBearerToken('Basic abc'), null);
  assert.equal(extractBearerToken(undefined), null);
});
