require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ensure directory structures exist
const dirs = ['./outputs', './templates', './fonts', './public'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// serve frontend static assets
app.use(express.static(path.join(__dirname, 'public')));

// serve template videos. Inline disposition prevents automatic downloads in browsers.
app.use('/templates-serve', (req, res, next) => {
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}, express.static(path.join(__dirname, 'templates')));

// serve font files statically to the client
app.use('/fonts', express.static(path.join(__dirname, 'fonts')));

// serve output files (rendered videos) with no-index, private configuration
app.use('/outputs', express.static(path.join(__dirname, 'outputs'), {
  index: false,
  dotfiles: 'deny'
}));

// routes
app.use('/api/templates', require('./routes/templates'));
app.use('/api/render', require('./routes/render'));
app.use('/api/upload', require('./routes/upload'));

// health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

app.listen(PORT, () => {
  console.log(`VivaVivah server running at http://localhost:${PORT}`);
});
