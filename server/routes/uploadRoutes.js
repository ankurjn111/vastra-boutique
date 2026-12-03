const express = require('express');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const router = express.Router();
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, callback) => allowedTypes.has(file.mimetype)
    ? callback(null, true) : callback(new Error('Only JPG, PNG, and WebP images are allowed.')) });

function hasValidImageSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') return buffer.length > 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  if (mimeType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}
const uploadToCloudinary = (buffer) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream({ folder: 'vastra-boutique', resource_type: 'image' },
    (error, result) => error ? reject(error) : resolve(result));
  stream.end(buffer);
});
router.post('/', protect, adminOnly, (req, res, next) => {
  upload.array('images', 5)(req, res, (error) => {
    if (!error) return next();
    return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller.' : error.message || 'Invalid image upload.' });
  });
}, async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ message: 'Choose at least one image.' });
  if (req.files.some((file) => !hasValidImageSignature(file.buffer, file.mimetype))) return res.status(400).json({ message: 'One or more files are not valid JPG, PNG, or WebP images.' });
  try {
    const results = await Promise.all(req.files.map((file) => uploadToCloudinary(file.buffer)));
    return res.json({ images: results.map((result) => result.secure_url) });
  } catch (error) {
    console.error('Cloudinary upload failed:', error.name || 'Error');
    return res.status(502).json({ message: 'Image upload failed. Please try again.' });
  }
});
module.exports = router;
