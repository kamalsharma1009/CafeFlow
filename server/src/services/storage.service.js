import crypto from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const ALLOWED_IMAGE_MIME_TYPES = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

let cachedS3Client = null;

export function isObjectStorageConfigured() {
  return Boolean(
    env.S3_ENDPOINT &&
      env.S3_BUCKET &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY
  );
}

function getS3Client() {
  if (!isObjectStorageConfigured()) {
    throw new AppError(
      'Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY on the server.',
      503
    );
  }

  if (!cachedS3Client) {
    cachedS3Client = new S3Client({
      region: env.S3_REGION || 'auto',
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
    });
  }

  return cachedS3Client;
}

function buildPublicObjectUrl(key) {
  const cleanKey = key.replace(/^\/+/, '');
  if (env.S3_PUBLIC_BASE_URL) {
    return `${env.S3_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${cleanKey}`;
  }
  const endpoint = env.S3_ENDPOINT.replace(/\/+$/, '');
  return `${endpoint}/${env.S3_BUCKET}/${cleanKey}`;
}

/**
 * Upload a product image buffer to S3-compatible object storage (e.g. Neon Storage).
 * @param {{ cafeId: string, buffer: Buffer, mimeType: string }} params
 * @returns {Promise<{ key: string, imageUrl: string }>}
 */
export async function uploadProductImage({ cafeId, buffer, mimeType }) {
  const ext = ALLOWED_IMAGE_MIME_TYPES[mimeType];
  if (!ext) {
    throw new AppError(
      'Unsupported image format. Please upload a JPG, PNG, WebP, or GIF image.',
      400
    );
  }

  if (!buffer || buffer.length === 0) {
    throw new AppError('Image file is empty.', 400);
  }

  const client = getS3Client();
  const key = `cafes/${cafeId}/products/${crypto.randomUUID()}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );

  return {
    key,
    imageUrl: buildPublicObjectUrl(key),
  };
}
