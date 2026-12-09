export type AllowedServerImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const ALLOWED_SERVER_IMAGE_MIMES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_SERVER_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB decoded binary limit
export const MIN_SERVER_IMAGE_BYTES = 32;

export interface ParsedImagePayload {
  mimeType: AllowedServerImageMime;
  cleanBase64: string;
  byteLength: number;
}

export class ImagePayloadValidationError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function detectImageMimeFromMagicBytes(buf: Buffer): AllowedServerImageMime | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function parseAndValidateImagePayload(
  imageBase64: unknown,
  declaredMimeType: unknown,
): ParsedImagePayload {
  if (typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
    throw new ImagePayloadValidationError(
      'Please upload or capture a palm photo before running the early-warning check.',
      400,
    );
  }

  let cleanBase64 = imageBase64.trim();
  let detectedMime =
    typeof declaredMimeType === 'string' && declaredMimeType.trim() !== ''
      ? declaredMimeType.trim().toLowerCase()
      : 'image/jpeg';

  if (cleanBase64.startsWith('data:')) {
    const dataUrlMatch = cleanBase64.match(/^data:([^;]+);base64,(.+)$/i);
    if (!dataUrlMatch) {
      throw new ImagePayloadValidationError(
        'Unsupported image format. Please use a JPEG, PNG, or WebP photo.',
        400,
      );
    }
    detectedMime = dataUrlMatch[1].trim().toLowerCase();
    cleanBase64 = dataUrlMatch[2].trim();
  }

  if (detectedMime === 'image/jpg') {
    detectedMime = 'image/jpeg';
  }

  if (!ALLOWED_SERVER_IMAGE_MIMES.has(detectedMime)) {
    throw new ImagePayloadValidationError(
      'Unsupported image format. Please use a JPEG, PNG, or WebP photo.',
      400,
    );
  }

  // Reject huge base64 strings before decoding
  const maxBase64Chars = Math.ceil((MAX_SERVER_IMAGE_BYTES * 4) / 3) + 64;
  if (cleanBase64.length > maxBase64Chars) {
    throw new ImagePayloadValidationError(
      'Image file is too large. Please choose a smaller JPEG, PNG, or WebP photo.',
      413,
    );
  }

  const normalizedBase64 = cleanBase64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedBase64)) {
    throw new ImagePayloadValidationError(
      'Could not decode this image file. Please try another photo.',
      400,
    );
  }

  const decoded = Buffer.from(normalizedBase64, 'base64');
  if (decoded.length < MIN_SERVER_IMAGE_BYTES) {
    throw new ImagePayloadValidationError(
      'Could not decode this image file. Please try another photo.',
      400,
    );
  }
  if (decoded.length > MAX_SERVER_IMAGE_BYTES) {
    throw new ImagePayloadValidationError(
      'Image file is too large. Please choose a smaller JPEG, PNG, or WebP photo.',
      413,
    );
  }

  const magicMime = detectImageMimeFromMagicBytes(decoded);
  if (!magicMime) {
    throw new ImagePayloadValidationError(
      'Unsupported image format. Please use a JPEG, PNG, or WebP photo.',
      400,
    );
  }

  return {
    mimeType: magicMime,
    cleanBase64: normalizedBase64,
    byteLength: decoded.length,
  };
}
