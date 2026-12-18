const express = require('express');
const multer = require('multer');
const { protect } = require('../middleware/authMiddleware');
const { cloudinaryConfigured, uploadToCloudinary } = require('../utils/uploadStorage');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// @desc    Upload file to Cloudinary
// @route   POST /api/upload
// @access  Private
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    if (!cloudinaryConfigured()) {
      return res.status(503).json({
        message:
          'File storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env',
      });
    }

    const result = await uploadToCloudinary(req.file.buffer, req.file.originalname);

    res.status(200).json({
      message: 'File uploaded successfully',
      url: result.secure_url,
      name: req.file.originalname,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    res.status(500).json({ message: error.message || 'File upload failed' });
  }
});

module.exports = router;
