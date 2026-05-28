let currentTemplate = '';
let templateConfig = null;
let customerData = {};
let isRendering = false;

document.addEventListener('DOMContentLoaded', () => {
  initPage();
  setupCanvasProtection();
});

async function initPage() {
  const params = new URLSearchParams(window.location.search);
  currentTemplate = params.get('template');

  if (!currentTemplate) {
    alert('No template specified. Redirecting to gallery.');
    window.location.href = '/';
    return;
  }

  try {
    // Fetch template details
    const response = await fetch(`/api/templates/${currentTemplate}`);
    if (!response.ok) {
      throw new Error(`Template config not found (HTTP ${response.status})`);
    }

    templateConfig = await response.json();
    document.getElementById('template-title').textContent = `Customize: ${currentTemplate.replace(/_/g, ' ').replace(/-/g, ' ')}`;

    // Load custom fonts in client browser for matching canvas representation
    loadTemplateFonts(templateConfig);

    // Render form fields dynamically based on the zones in the configuration
    generateFormFields(templateConfig);

    // Initialize Video & Canvas Loop
    startCustomizePreview(templateConfig);

  } catch (error) {
    console.error('Error loading customization:', error);
    alert('Error loading template: ' + error.message);
    window.location.href = '/';
  }
}

function loadTemplateFonts(config) {
  config.zones.forEach(zone => {
    if (zone.font) {
      const fontName = zone.font; // e.g. "CormorantGaramond-Italic.ttf"
      if (!document.getElementById(`font-${fontName}`)) {
        const style = document.createElement('style');
        style.id = `font-${fontName}`;
        style.textContent = `
          @font-face {
            font-family: '${fontName}';
            src: url('/fonts/${encodeURIComponent(zone.font)}') format('truetype');
          }
        `;
        document.head.appendChild(style);
        console.log(`Loaded custom font: ${fontName}`);
      }
    }
  });
}

function generateFormFields(config) {
  const container = document.getElementById('dynamic-inputs-container');
  container.innerHTML = '';

  config.zones.forEach(zone => {
    // Set initial placeholder/value in customerData
    customerData[zone.field] = '';

    const labelText = zone.field
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase()); // e.g. bride_name -> Bride Name

    const group = document.createElement('div');
    group.className = 'form-group';
    group.style.marginBottom = '1.2rem';

    let placeholderText = `Enter ${labelText.toLowerCase()}`;
    if (zone.field.includes('date')) {
      placeholderText = 'e.g. Sunday, November 29, 2026';
    }

    group.innerHTML = `
      <label for="input-${zone.field}">${labelText}</label>
      <input type="text" id="input-${zone.field}" placeholder="${placeholderText}" required autocomplete="off">
    `;

    container.appendChild(group);

    // Listen to changes to redraw live
    const inputEl = group.querySelector('input');
    inputEl.addEventListener('input', () => {
      customerData[zone.field] = inputEl.value;
    });
  });
}

function startCustomizePreview(config) {
  const canvas = document.getElementById('preview-canvas');
  const video = document.getElementById('preview-video');
  const ctx = canvas.getContext('2d');

  video.src = `/templates-serve/${config.video || currentTemplate + '.mp4'}`;
  video.addEventListener('error', () => {
    console.warn('Video not found, loading fallback placeholder.');
    video.src = '/sample.mp4'; // ensure a sample video exists in public folder
  });
  video.load();

  const renderLoop = () => {
    const W = canvas.width;
    const H = canvas.height;
    const scale = W / (config.width || 720);

    // 1. Draw current video frame to canvas
    if (video.readyState >= 2 && !video.paused) {
      ctx.drawImage(video, 0, 0, W, H);
    } else {
      // blank background while loading
      ctx.fillStyle = '#0f0207';
      ctx.fillRect(0, 0, W, H);
    }

    const t = video.currentTime;

    // 2. Draw text overlays based on configurations and timeline
    config.zones.forEach(zone => {
      const alpha = getAlpha(t, zone);
      if (alpha === 0) return;

      const text = customerData[zone.field] || '';
      if (!text) return; // skip if nothing typed yet

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = zone.color || '#f0d980';
      ctx.textAlign = zone.align || 'center';
      ctx.textBaseline = 'middle';

      const fontSize = Math.round(zone.size * scale);
      ctx.font = `${fontSize}px "${zone.font}"`;

      const x = getZoneCanvasX(zone, scale);
      const y = getZoneCanvasY(zone, scale);

      ctx.fillText(text, x, y);
      ctx.restore();
    });

    // 3. Draw premium diagonally rotated watermark to protect template copy
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(24 * scale)}px "Outfit", sans-serif`;
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.fillText('PREVIEW - VIVAVIVAH', 0, -40);
    ctx.fillText('COPYRIGHT PROTECTED', 0, 10);
    ctx.fillText('DO NOT COPY', 0, 60);
    ctx.restore();

    requestAnimationFrame(renderLoop);
  };

  video.addEventListener('loadedmetadata', () => {
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
  });

  video.addEventListener('play', () => {
    requestAnimationFrame(renderLoop);
  });

  video.addEventListener('loadeddata', () => {
    video.play().catch(err => console.log('Autoplay muted trigger failed:', err));
  });

  // Fallback in case of fast load
  if (video.readyState >= 2) {
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
    video.play().catch(err => console.log('Autoplay muted fallback failed:', err));
  }
}

function getZoneCanvasX(zone, scale) {
  if (zone.align === 'center') {
    return (Number(zone.x || 0) + Number(zone.width || 0) / 2) * scale;
  }
  return Number(zone.x || 0) * scale;
}

function getZoneCanvasY(zone, scale) {
  if (zone.height) {
    return (Number(zone.y || 0) + Number(zone.height || 0) / 2) * scale;
  }
  return Number(zone.y || 0) * scale;
}

function getAlpha(t, zone) {
  if (t < zone.start_sec || t > zone.end_sec) return 0;
  const fadeInEnd = zone.start_sec + (zone.fade_in || 0.8);
  const fadeOutStart = zone.end_sec - (zone.fade_out || 0.6);
  if (t < fadeInEnd) return (t - zone.start_sec) / (zone.fade_in || 0.8);
  if (t > fadeOutStart) return (zone.end_sec - t) / (zone.fade_out || 0.6);
  return 1;
}

/* Canvas & Screenshot Protection Rules */
function setupCanvasProtection() {
  const canvas = document.getElementById('preview-canvas');

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('dragstart', e => e.preventDefault());

  document.addEventListener('keydown', e => {
    // block common shortcuts: Ctrl+S (Save), Ctrl+U (Source), PrintScreen
    if ((e.ctrlKey && (e.key === 's' || e.key === 'u')) || e.key === 'PrintScreen') {
      e.preventDefault();
      alert('Screenshots and saving are disabled on protected preview files.');
    }
  });
}

/* Payment Modal Navigation */
function showPaymentModal() {
  const form = document.getElementById('customize-form');
  if (form.checkValidity()) {
    document.getElementById('payment-overlay').classList.add('active');
  } else {
    form.reportValidity();
  }
}

function hidePaymentModal() {
  document.getElementById('payment-overlay').classList.remove('active');
}

/* API Render Flow */
async function processPayment() {
  hidePaymentModal();
  
  const statusOverlay = document.getElementById('render-overlay');
  const statusText = document.getElementById('render-status');
  const statusPercent = document.getElementById('render-percent');
  
  statusOverlay.classList.add('active');
  isRendering = true;

  // Simulate rendering phases to make UI feel responsive
  let percent = 0;
  const progressTimer = setInterval(() => {
    if (percent < 90) {
      percent += Math.floor(Math.random() * 8) + 2;
      statusPercent.textContent = `Rendering video... ${percent}% complete`;
      
      if (percent < 30) {
        statusText.textContent = 'Transcoding overlay text...';
      } else if (percent < 60) {
        statusText.textContent = 'Applying fade animations...';
      } else {
        statusText.textContent = 'Optimizing MP4 container...';
      }
    }
  }, 1000);

  try {
    const response = await fetch('/api/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateName: currentTemplate,
        customerData,
        mockPayment: true
      })
    });

    clearInterval(progressTimer);

    const result = await response.json();

    if (result.success) {
      statusText.textContent = 'Render completed successfully!';
      statusPercent.textContent = '100% complete. Redirecting...';
      
      setTimeout(() => {
        statusOverlay.classList.remove('active');
        window.location.href = `/success.html?url=${encodeURIComponent(result.downloadUrl)}&file=${encodeURIComponent(result.fileName)}`;
      }, 1000);
    } else {
      throw new Error(result.error || 'Server rendering failure');
    }

  } catch (error) {
    clearInterval(progressTimer);
    console.error('Render failed:', error);
    statusOverlay.classList.remove('active');
    alert('Oops! Video rendering failed: ' + error.message);
  } finally {
    isRendering = false;
  }
}
