const crypto = require('crypto');
const { BadRequestError, ApiError } = require('../../utils/ApiError');

const FOLDER = process.env.CLOUDINARY_UPLOAD_FOLDER || 'circ/products/uploads';

/**
 * Upload an image buffer to Cloudinary using a signed request.
 * The API secret never leaves the server.
 */
async function uploadImage(buffer, mimeType) {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) {
    throw new ApiError(503, 'Image uploads are not configured on the server', { code: 'UPLOAD_NOT_CONFIGURED' });
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new BadRequestError('Send the image as the raw request body with an image/* Content-Type');

  const timestamp = Math.floor(Date.now() / 1000);
  // Signature: sha1 of alphabetically sorted params + secret
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${FOLDER}&timestamp=${timestamp}${secret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), 'upload');
  form.append('api_key', key);
  form.append('timestamp', String(timestamp));
  form.append('folder', FOLDER);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(502, data?.error?.message || 'Cloudinary upload failed', { code: 'UPLOAD_FAILED' });
  }
  return { url: data.secure_url, publicId: data.public_id };
}

module.exports = { uploadImage };
