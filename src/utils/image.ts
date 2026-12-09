import { TRANSLATIONS } from '../i18n/translations';

export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ANALYSIS_WIDTH_PX = 800;
export const MAX_THUMBNAIL_WIDTH_PX = 400;
export const MAX_THUMBNAIL_BYTES = 140_000; // Strictly under 200 KB & Firestore 150 KB rule

export type ImageErrorCode =
  | 'errInvalidImageType'
  | 'errImageTooLarge'
  | 'errDecodeImage'
  | 'errCanvasUnavailable'
  | 'errCompressThumbnail';

export class ImageProcessingError extends Error {
  readonly code: ImageErrorCode;

  constructor(code: ImageErrorCode) {
    super(TRANSLATIONS.en.check[code]);
    this.code = code;
  }
}

export interface ScaledDimensions {
  width: number;
  height: number;
}

export function computeScaledDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
): ScaledDimensions {
  if (
    !Number.isFinite(originalWidth) ||
    !Number.isFinite(originalHeight) ||
    originalWidth <= 0 ||
    originalHeight <= 0
  ) {
    throw new Error('Image dimensions must be positive numbers.');
  }
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) {
    throw new Error('Max width must be a positive number.');
  }

  if (originalWidth <= maxWidth) {
    return {
      width: Math.round(originalWidth),
      height: Math.round(originalHeight),
    };
  }

  const ratio = maxWidth / originalWidth;
  return {
    width: Math.round(maxWidth),
    height: Math.max(1, Math.round(originalHeight * ratio)),
  };
}

export const ALLOWED_CLIENT_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function validateImageFile(file: File): string | null {
  const normalizedType = (file.type || '').trim().toLowerCase();
  if (!normalizedType || !ALLOWED_CLIENT_IMAGE_MIMES.has(normalizedType)) {
    return TRANSLATIONS.en.check.errInvalidImageType;
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return TRANSLATIONS.en.check.errDecodeImage;
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return TRANSLATIONS.en.check.errImageTooLarge;
  }
  return null;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageProcessingError('errDecodeImage'));
    img.src = objectUrl;
  });
}

function renderToJpegDataUrl(
  img: HTMLImageElement,
  width: number,
  height: number,
  quality: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ImageProcessingError('errCanvasUnavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export interface PreparedPalmImages {
  analysisDataUrl: string;
  thumbnailDataUrl: string;
}

export async function preparePalmImages(file: File): Promise<PreparedPalmImages> {
  const normalizedType = (file.type || '').trim().toLowerCase();
  if (!normalizedType || !ALLOWED_CLIENT_IMAGE_MIMES.has(normalizedType)) {
    throw new ImageProcessingError('errInvalidImageType');
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new ImageProcessingError('errDecodeImage');
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new ImageProcessingError('errImageTooLarge');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);

    const analysisDims = computeScaledDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      MAX_ANALYSIS_WIDTH_PX,
    );
    const analysisDataUrl = renderToJpegDataUrl(
      img,
      analysisDims.width,
      analysisDims.height,
      0.84,
    );

    let thumbMaxWidth = MAX_THUMBNAIL_WIDTH_PX;
    let thumbQuality = 0.72;
    let thumbnailDataUrl = '';

    for (let attempt = 0; attempt < 5; attempt++) {
      const thumbDims = computeScaledDimensions(
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        thumbMaxWidth,
      );
      thumbnailDataUrl = renderToJpegDataUrl(
        img,
        thumbDims.width,
        thumbDims.height,
        thumbQuality,
      );
      if (thumbnailDataUrl.length <= MAX_THUMBNAIL_BYTES) {
        break;
      }
      thumbQuality = Math.max(0.4, thumbQuality - 0.12);
      thumbMaxWidth = Math.round(thumbMaxWidth * 0.8);
    }

    if (thumbnailDataUrl.length > MAX_THUMBNAIL_BYTES) {
      throw new ImageProcessingError('errCompressThumbnail');
    }

    return { analysisDataUrl, thumbnailDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
