const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const ffmpeg = require('fluent-ffmpeg');
const { createRenderJob, getRenderJob } = require('../lib/db');
const { uploadRenderedVideo } = require('../lib/storage');

const bundledFfmpegPath = path.join(__dirname, '../tools/ffmpeg/ffmpeg-8.1.1-essentials_build/bin/ffmpeg.exe');
const bundledFfprobePath = path.join(__dirname, '../tools/ffmpeg/ffmpeg-8.1.1-essentials_build/bin/ffprobe.exe');

if (fs.existsSync(bundledFfmpegPath)) {
  ffmpeg.setFfmpegPath(bundledFfmpegPath);
}

if (fs.existsSync(bundledFfprobePath)) {
  ffmpeg.setFfprobePath(bundledFfprobePath);
}

// POST /api/render
// Body: { templateName, customerData: { bride_name, groom_name, date_time, ... }, mockPayment }
router.post('/', async (req, res) => {
  try {
    const { templateName, customerData, mockPayment } = req.body;

    // DEMO ONLY: accept mock payment flag
    if (!mockPayment) {
      return res.status(402).json({ error: 'Payment required' });
    }

    if (!templateName) {
      return res.status(400).json({ error: 'Template name is required' });
    }

    // load template config JSON and video file
    const jsonPath = path.join(__dirname, '../templates', templateName + '.json');
    const videoPath = path.join(__dirname, '../templates', templateName + '.mp4');

    if (!fs.existsSync(jsonPath)) return res.status(404).json({ error: 'Template JSON not found' });
    if (!fs.existsSync(videoPath)) return res.status(404).json({ error: 'Template video not found' });

    const config = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

    // build FFmpeg drawtext filters from active JSON zones (skip empty inputs)
    const filters = [];
    
    for (const zone of config.zones) {
      const rawText = customerData ? customerData[zone.field] : null;
      
      // If the customer left the field blank or it is missing, skip rendering it
      if (!rawText || !rawText.trim()) {
        continue;
      }

      const text = escapeDrawtextText(rawText.trim());

      // Resolve font path relative to current working directory to avoid Windows drive-letter colon issues
      const fontPath = path.join(__dirname, '../fonts', zone.font);
      let fontFile = 'fonts/' + zone.font;
      if (fs.existsSync(fontPath)) {
        // convert to relative path with forward slashes
        fontFile = path.relative(process.cwd(), fontPath).replace(/\\/g, '/');
      }

      const fadeInEnd = zone.start_sec + (zone.fade_in || 0.8);
      const fadeOutStart = zone.end_sec - (zone.fade_out || 0.6);

      // alpha expression: fade in, hold, fade out
      const alphaExpr =
        `if(lt(t,${zone.start_sec}),0,` +
        `if(lt(t,${fadeInEnd}),(t-${zone.start_sec})/${zone.fade_in || 0.8},` +
        `if(lt(t,${fadeOutStart}),1,` +
        `if(lt(t,${zone.end_sec}),(${zone.end_sec}-t)/${zone.fade_out || 0.6},0))))`;

      // Position centered text inside the mapped zone, not the whole video.
      let xExpr;
      if (zone.align === 'center') {
        const centerX = Number(zone.x || 0) + Number(zone.width || 0) / 2;
        xExpr = `${centerX}-(text_w/2)`;
      } else if (zone.align === 'right') {
        xExpr = `${zone.x}-text_w`;
      } else {
        xExpr = `${zone.x}`;
      }

      const yExpr = zone.height
        ? `${Number(zone.y || 0)}+(${Number(zone.height)}/2)-(text_h/2)`
        : `${zone.y}`;

      filters.push([
        `drawtext=fontfile='${fontFile}'`,
        `text='${text}'`,
        `x=${xExpr}`,
        `y=${yExpr}`,
        `fontsize=${zone.size}`,
        `fontcolor=${(zone.color || '#ffffff').replace('#', '0x')}`,
        `enable='between(t,${zone.start_sec},${zone.end_sec})'`,
        `alpha='${alphaExpr}'`
      ].join(':'));
    }

    if (filters.length === 0) {
      return res.status(400).json({ error: 'At least one text field must be provided' });
    }

    const renderJobId = uuidv4();
    const outputFileName = `${templateName}_${renderJobId}.mp4`;
    const outputPath = path.join(__dirname, '../outputs', outputFileName);

    console.log(`Rendering: ${templateName} for`, customerData);
    console.log(`FFmpeg filters: ${filters.length} zones`);

    // run FFmpeg
    ffmpeg(videoPath)
      .videoFilter(filters)
      .audioCodec('copy') // keep original audio
      .outputOptions(['-movflags faststart']) // optimize for web streaming/fast start
      .output(outputPath)
      .on('start', cmd => console.log('FFmpeg command:', cmd))
      .on('progress', p => console.log(`Rendering... ${Math.round(p.percent || 0)}%`))
      .on('end', async () => {
        console.log('Render complete:', outputFileName);

        try {
          const storageResult = await uploadRenderedVideo({
            filePath: outputPath,
            fileName: outputFileName
          });

          const createdAt = new Date();
          const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);

          createRenderJob({
            id: renderJobId,
            templateName,
            customerData,
            fileName: outputFileName,
            storageProvider: storageResult.provider,
            storageKey: storageResult.key,
            downloadUrl: storageResult.downloadUrl,
            status: 'completed',
            createdAt: createdAt.toISOString(),
            expiresAt: expiresAt.toISOString()
          });

          if (storageResult.provider === 'cloudflare-r2' && fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
            console.log('Uploaded to R2 and removed local temp file:', outputFileName);
          }

          if (storageResult.provider === 'local') {
            setTimeout(() => {
              try {
                if (fs.existsSync(outputPath)) {
                  fs.unlinkSync(outputPath);
                  console.log('Cleaned up rendered file:', outputFileName);
                }
              } catch (cleanupErr) {
                console.error('Error cleaning up rendered file:', cleanupErr);
              }
            }, 24 * 60 * 60 * 1000);
          }

          res.json({
            success: true,
            jobId: renderJobId,
            downloadUrl: storageResult.downloadUrl,
            storageProvider: storageResult.provider,
            expiresIn: '24 hours',
            fileName: outputFileName
          });
        } catch (uploadErr) {
          console.error('Storage/database error:', uploadErr);
          res.status(500).json({
            error: 'Render completed but storage failed',
            detail: uploadErr.message
          });
        }
      })
      .on('error', (err) => {
        console.error('FFmpeg error:', err.message);
        res.status(500).json({ error: 'Render failed', detail: err.message });
      })
      .run();

  } catch (err) {
    console.error('Server error during rendering:', err);
    res.status(500).json({ error: 'Render failed', detail: err.message });
  }
});

// GET /api/render/:id - fetch stored render job metadata
router.get('/:id', (req, res) => {
  const job = getRenderJob(req.params.id);
  if (!job) return res.status(404).json({ error: 'Render job not found' });
  res.json(job);
});

function escapeDrawtextText(value) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/%/g, '\\%')
    .replace(/\n/g, '\\n');
}

module.exports = router;
