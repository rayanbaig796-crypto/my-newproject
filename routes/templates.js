const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// GET /api/templates - return all available templates (those with both .mp4 and .json)
router.get('/', (req, res) => {
  try {
    const dir = './templates';
    if (!fs.existsSync(dir)) {
      return res.json([]);
    }
    const files = fs.readdirSync(dir);
    const jsons = files.filter(f => f.endsWith('.json'));

    const templates = jsons.map(jsonFile => {
      const name = path.basename(jsonFile, '.json');
      const videoFile = name + '.mp4';
      const hasVideo = fs.existsSync(path.join(dir, videoFile));
      if (!hasVideo) return null;

      try {
        const config = JSON.parse(fs.readFileSync(path.join(dir, jsonFile), 'utf8'));
        return {
          name,
          videoUrl: `/templates-serve/${videoFile}`,
          config
        };
      } catch (err) {
        console.error(`Error parsing JSON config for ${jsonFile}:`, err);
        return null;
      }
    }).filter(Boolean);

    res.json(templates);
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// GET /api/templates/:name - return single template config
router.get('/:name', (req, res) => {
  const jsonPath = `./templates/${req.params.name}.json`;
  if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: 'Template not found' });
  try {
    const config = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    res.json(config);
  } catch (error) {
    console.error(`Error parsing template JSON ${req.params.name}:`, error);
    res.status(500).json({ error: 'Invalid template configuration' });
  }
});

module.exports = router;
