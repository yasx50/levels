import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { cloudinary, configureCloudinary } from './cloudinary.config.js';
import {
  ALLOWED_IMAGE_TYPES,
  CloudinaryUploadResult,
} from './cloudinary.types.js';

export const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
export const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_CHAT_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_CHAT_IMAGES = 5;
const ALLOWED_EVIDENCE_MIME_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf',
] as const;

export type AvatarFile = {
  mimetype: string;
  size: number;
  buffer: Buffer;
};

export type EvidenceUploadFile = AvatarFile & {
  originalname: string;
};

export type ChatImageUploadFile = EvidenceUploadFile;

export type EvidenceUploadResult = CloudinaryUploadResult & {
  resourceType: 'image' | 'raw';
};

const EVIDENCE_FILE_REFERENCE_PREFIX = 'evidence-file:';
const EVIDENCE_FILE_URL_TTL_SECONDS = 60 * 60;
const DEFAULT_CHAT_IMAGE_URL_TTL_SECONDS = 60 * 60;

export async function uploadAvatar(
  file: AvatarFile,
): Promise<CloudinaryUploadResult> {
  if (!file) {
    throw new BadRequestException('Avatar image is required');
  }

  if (
    !ALLOWED_IMAGE_TYPES.includes(
      file.mimetype as (typeof ALLOWED_IMAGE_TYPES)[number],
    )
  ) {
    throw new BadRequestException('Only JPEG, PNG and WebP images are allowed');
  }

  if (file.size > MAX_AVATAR_SIZE) {
    throw new BadRequestException('Avatar image must be 2 MB or smaller');
  }

  try {
    configureCloudinary();

    const result = await cloudinary.uploader.upload(
      `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      {
        folder: 'avatars',
        resource_type: 'image',
        transformation: [
          {
            width: 400,
            height: 400,
            crop: 'fill',
            gravity: 'face',
          },
        ],
      },
    );

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: unknown) {
    console.error('Cloudinary upload failed:', error);

    throw new InternalServerErrorException(
      'Unable to upload avatar to Cloudinary',
    );
  }
}

function isValidEvidenceFileSignature(file: EvidenceUploadFile) {
  const { buffer, mimetype } = file;
  if (mimetype === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  return (
    mimetype === 'image/webp' &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

function getDetectedImageType(buffer: Buffer): string | undefined {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return undefined;
}

export function validateChatImageFile(file: ChatImageUploadFile) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new BadRequestException('Uploaded images must not be empty');
  }
  if (file.size !== file.buffer.length || file.size > MAX_CHAT_IMAGE_SIZE) {
    throw new BadRequestException('Each image must be 5 MB or smaller');
  }

  const detectedType = getDetectedImageType(file.buffer);
  if (
    !detectedType ||
    detectedType !== file.mimetype ||
    !ALLOWED_IMAGE_TYPES.includes(
      detectedType as (typeof ALLOWED_IMAGE_TYPES)[number],
    )
  ) {
    throw new BadRequestException(
      'Only valid JPEG, PNG and WebP images are allowed',
    );
  }
}

export async function uploadChatImage(
  file: ChatImageUploadFile,
): Promise<CloudinaryUploadResult> {
  validateChatImageFile(file);

  try {
    configureCloudinary();
    const result = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'sen/chat',
          public_id: randomUUID(),
          resource_type: 'image',
          type: 'authenticated',
          overwrite: false,
        },
        (error, uploaded) => {
          if (error) {
            reject(error);
          } else if (!uploaded) {
            reject(new Error('Cloudinary returned no upload result'));
          } else {
            resolve(uploaded);
          }
        },
      );
      uploadStream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: unknown) {
    console.error('Chat image upload failed:', error);
    throw new InternalServerErrorException('Unable to upload the image');
  }
}

export function getChatImageAccessUrl(
  publicId: string,
  mimeType: string | null,
) {
  const ttlSeconds = Number(
    process.env.CHAT_IMAGE_URL_TTL_SECONDS ??
      DEFAULT_CHAT_IMAGE_URL_TTL_SECONDS,
  );
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 86400) {
    throw new Error(
      'CHAT_IMAGE_URL_TTL_SECONDS must be an integer between 60 and 86400',
    );
  }

  const format =
    mimeType === 'image/jpeg'
      ? 'jpg'
      : mimeType === 'image/png'
        ? 'png'
        : mimeType === 'image/webp'
          ? 'webp'
          : '';
  if (!format) {
    throw new Error('Stored chat image type is invalid');
  }

  configureCloudinary();
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: 'image',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + ttlSeconds,
  });
}

export async function deleteChatImage(publicId: string) {
  configureCloudinary();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    type: 'authenticated',
  });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error('Cloudinary did not remove the chat image');
  }
  return result;
}

export async function uploadEvidenceFile(
  file: EvidenceUploadFile,
): Promise<EvidenceUploadResult> {
  if (!file) {
    throw new BadRequestException('A supporting file is required');
  }
  if (
    !ALLOWED_EVIDENCE_MIME_TYPES.includes(
      file.mimetype as (typeof ALLOWED_EVIDENCE_MIME_TYPES)[number],
    )
  ) {
    throw new BadRequestException(
      'Supporting files must be PDF, JPEG, PNG, or WebP',
    );
  }
  if (file.size > MAX_EVIDENCE_FILE_SIZE) {
    throw new BadRequestException('Supporting files must be 10 MB or smaller');
  }
  if (!isValidEvidenceFileSignature(file)) {
    throw new BadRequestException(
      'The selected file is not a valid supported file',
    );
  }

  const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';

  try {
    configureCloudinary();
    const result = await new Promise<{
      secure_url: string;
      public_id: string;
      format: string;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'evidence',
          resource_type: resourceType,
          type: 'authenticated',
          use_filename: true,
          unique_filename: true,
          filename_override: file.originalname,
        },
        (error, uploaded) => {
          if (error) {
            reject(error);
          } else if (!uploaded) {
            reject(new Error('Cloudinary returned no upload result'));
          } else {
            resolve(uploaded);
          }
        },
      );
      uploadStream.end(file.buffer);
    });

    return {
      url: `${EVIDENCE_FILE_REFERENCE_PREFIX}${resourceType}:${encodeURIComponent(result.public_id)}:${result.format}`,
      publicId: result.public_id,
      resourceType,
    };
  } catch (error: unknown) {
    console.error('Evidence file upload failed:', error);
    throw new InternalServerErrorException(
      'Unable to upload the evidence file',
    );
  }
}

export function getEvidenceFileAccessUrl(fileReference: string) {
  const match = /^evidence-file:(image|raw):([^:]+):([a-z0-9]+)$/i.exec(
    fileReference,
  );

  if (!match) {
    if (fileReference.startsWith(EVIDENCE_FILE_REFERENCE_PREFIX)) {
      throw new Error('Stored evidence file reference is invalid');
    }
    return fileReference;
  }

  const resourceType = match[1] === 'raw' ? 'raw' : 'image';
  const publicId = decodeURIComponent(match[2]);
  const format = resourceType === 'raw' ? '' : match[3];
  configureCloudinary();

  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + EVIDENCE_FILE_URL_TTL_SECONDS,
  });
}

export async function deleteEvidenceFile(
  publicId: string,
  resourceType: 'image' | 'raw',
) {
  configureCloudinary();
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
  });
}
