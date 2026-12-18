const { isAllowedStoredFileUrl } = require('./uploadStorage');

const MAX_LEAD_DOCUMENTS = 30;

const isDataUrl = (value) => typeof value === 'string' && value.trim().startsWith('data:');

const normalizeAdditionalImageEntry = (file) => {
  if (!file) return null;

  if (typeof file === 'string') {
    if (isDataUrl(file)) {
      return { url: file.trim(), name: 'Document', type: '' };
    }
    return null;
  }

  if (typeof file !== 'object') return null;

  const url = String(file.url || '').trim();
  if (!url) return null;

  if (isDataUrl(url)) {
    return {
      url,
      name: String(file.name || 'Document').trim().slice(0, 180) || 'Document',
      type: String(file.type || '').slice(0, 120),
    };
  }

  if (!isAllowedStoredFileUrl(url)) return null;

  return {
    url,
    name: String(file.name || 'Document').trim().slice(0, 180) || 'Document',
    type: String(file.type || '').slice(0, 120),
  };
};

const normalizeAdditionalImages = (images) => {
  if (!Array.isArray(images)) return images;
  return images.map(normalizeAdditionalImageEntry).filter(Boolean).slice(0, MAX_LEAD_DOCUMENTS);
};

/** Drop inline base64 from API payloads; keep Cloudinary / legacy /uploads URLs. */
const stripHeavyDocumentPayload = (lead) => {
  const data = typeof lead.toObject === 'function' ? lead.toObject() : { ...lead };
  const files = data.personalInfo?.additionalImages;
  if (!Array.isArray(files)) return data;

  data.personalInfo.additionalImages = files
    .map((file) => {
      if (!file || typeof file !== 'object') return file;
      if (isDataUrl(file.url)) {
        const { url, ...rest } = file;
        return rest;
      }
      return file;
    })
    .filter(Boolean);

  return data;
};

const restoreFileContents = (incoming, existing) => {
  if (!Array.isArray(incoming)) return incoming;
  const stored = (existing || []).filter((file) => file && typeof file === 'object' && file.url);
  const used = new Set();

  return incoming.reduce((files, file) => {
    if (!file || typeof file !== 'object') {
      if (file) files.push(file);
      return files;
    }
    if (file.url) {
      files.push(file);
      return files;
    }
    const index = stored.findIndex(
      (s, i) => !used.has(i) && s.name === file.name && (s.type || '') === (file.type || '')
    );
    if (index !== -1) {
      used.add(index);
      files.push(stored[index]);
    }
    return files;
  }, []);
};

const normalizePersonalInfo = (personalInfo) => {
  if (!personalInfo || typeof personalInfo !== 'object') return personalInfo;
  const next = { ...personalInfo };
  if (Array.isArray(personalInfo.additionalImages)) {
    next.additionalImages = normalizeAdditionalImages(personalInfo.additionalImages);
  }
  return next;
};

module.exports = {
  normalizeAdditionalImages,
  normalizePersonalInfo,
  stripHeavyDocumentPayload,
  restoreFileContents,
  isDataUrl,
};
