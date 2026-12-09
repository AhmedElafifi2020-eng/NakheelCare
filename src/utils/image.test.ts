import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ANALYSIS_WIDTH_PX,
  MAX_IMAGE_FILE_BYTES,
  MAX_THUMBNAIL_BYTES,
  computeScaledDimensions,
  validateImageFile,
} from './image.ts';

function fakeFile(type: string, size: number): File {
  return { type, size } as unknown as File;
}

test('scales landscape images down to max 800px width preserving aspect ratio', () => {
  const scaled = computeScaledDimensions(1600, 1200, MAX_ANALYSIS_WIDTH_PX);
  assert.equal(scaled.width, 800);
  assert.equal(scaled.height, 600);
});

test('does not upscale images narrower than max width', () => {
  const scaled = computeScaledDimensions(640, 480, MAX_ANALYSIS_WIDTH_PX);
  assert.equal(scaled.width, 640);
  assert.equal(scaled.height, 480);
});

test('enforces thumbnail cap well under 200 KB', () => {
  assert.ok(MAX_THUMBNAIL_BYTES < 200_000);
  assert.ok(MAX_THUMBNAIL_BYTES <= 150_000);
});

test('rejects invalid image dimensions', () => {
  assert.throws(() => computeScaledDimensions(0, 500, 800));
  assert.throws(() => computeScaledDimensions(500, -10, 800));
});

test('validateImageFile accepts JPEG, PNG, and WebP within 5 MB limit', () => {
  assert.equal(validateImageFile(fakeFile('image/jpeg', 1024)), null);
  assert.equal(validateImageFile(fakeFile('image/png', 2048)), null);
  assert.equal(validateImageFile(fakeFile('image/webp', 4096)), null);
});

test('validateImageFile rejects SVG, GIF, HEIC, PDF, empty, and oversized files', () => {
  assert.ok(validateImageFile(fakeFile('image/svg+xml', 1024)) !== null);
  assert.ok(validateImageFile(fakeFile('image/gif', 1024)) !== null);
  assert.ok(validateImageFile(fakeFile('image/heic', 1024)) !== null);
  assert.ok(validateImageFile(fakeFile('application/pdf', 1024)) !== null);
  assert.ok(validateImageFile(fakeFile('', 1024)) !== null);
  assert.ok(validateImageFile(fakeFile('image/jpeg', 0)) !== null);
  assert.ok(validateImageFile(fakeFile('image/jpeg', MAX_IMAGE_FILE_BYTES + 1)) !== null);
});
