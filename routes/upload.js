const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, './templates'),
  filename: (req, file, cb) => cb(null, file.originalname)
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.mp4', '.json', '.ttf', '.otf'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

// POST /api/upload - upload video and/or JSON with admin password verification
router.post('/', upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'config', maxCount: 1 }
]), (req, res) => {
  const adminPassword = process.env.ADMIN_PASSWORD || 'vivavivah2024';
  const providedPassword = req.headers['x-admin-password'] || req.body.password;

  if (providedPassword !== adminPassword) {
    // Clean up uploaded files if unauthorized
    if (req.files) {
      if (req.files.video && fs.existsSync(req.files.video[0].path)) {
        fs.unlinkSync(req.files.video[0].path);
      }
      if (req.files.config && fs.existsSync(req.files.config[0].path)) {
        fs.unlinkSync(req.files.config[0].path);
      }
    }
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid admin password' });
  }

  const uploaded = [];
  if (req.files && req.files.video) uploaded.push(req.files.video[0].originalname);
  if (req.files && req.files.config) uploaded.push(req.files.config[0].originalname);
  res.json({ success: true, uploaded });
});

module.exports = router;
