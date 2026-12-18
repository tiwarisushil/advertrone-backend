const cloudinary = require('cloudinary').v2;
const path = require('path');

const cloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

let configured = false;

const configureCloudinary = () => {
  if (!cloudinaryConfigured()) return false;
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return true;
};

/** Legacy local paths and Cloudinary HTTPS URLs saved on completed tasks / inventory. */
const isAllowedStoredFileUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/')) return true;
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) return false;
  try {
    const { hostname } = new URL(trimmed);
    return hostname === 'res.cloudinary.com' || hostname.endsWith('.cloudinary.com');
  } catch {
    return false;
  }
};

const RAW_EXTENSIONS = new Set(['.pdf', '.xls', '.xlsx', '.doc', '.docx', '.txt', '.csv']);

const uploadToCloudinary = (buffer, originalname) => {
  if (!configureCloudinary()) {
    return Promise.reject(
      new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env')
    );
  }

  const ext = path.extname(originalname || '').toLowerCase();
  const resourceType = RAW_EXTENSIONS.has(ext) ? 'raw' : 'auto';

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: process.env.CLOUDINARY_FOLDER || 'advertrone/uploads',
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
};

module.exports = {
  cloudinaryConfigured,
  configureCloudinary,
  isAllowedStoredFileUrl,
  uploadToCloudinary,
};
