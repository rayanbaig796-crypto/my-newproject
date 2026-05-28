document.addEventListener('DOMContentLoaded', () => {
  fetchTemplates();
});

async function fetchTemplates() {
  const loader = document.getElementById('templates-loader');
  const gallery = document.getElementById('gallery-container');
  const noTemplates = document.getElementById('no-templates');

  try {
    const response = await fetch('/api/templates');
    if (!response.ok) {
      throw new Error(`Failed to fetch templates (HTTP ${response.status})`);
    }
    
    const templates = await response.json();
    loader.style.display = 'none';

    if (!templates || templates.length === 0) {
      noTemplates.style.display = 'block';
      gallery.style.display = 'none';
      return;
    }

    noTemplates.style.display = 'none';
    gallery.style.display = 'grid';
    gallery.innerHTML = ''; // clear initial mock items if any

    templates.forEach(tpl => {
      const card = createTemplateCard(tpl);
      gallery.appendChild(card);
      
      const canvasId = `canvas-${tpl.name}`;
      const videoId = `vid-${tpl.name}`;
      startCanvasPreview(canvasId, videoId);
    });

  } catch (error) {
    console.error('Error loading gallery:', error);
    loader.innerHTML = `
      <p class="loading-text" style="color: #ff6b7a;">Failed to load templates</p>
      <p style="color: var(--text-muted); margin-top: 0.5rem;">${error.message}</p>
      <button class="btn btn-secondary" style="margin-top: 1.5rem;" onclick="fetchTemplates()">Try Again</button>
    `;
  }
}

function createTemplateCard(template) {
  const card = document.createElement('div');
  card.className = 'template-card';

  // Format template name beautifully for user display
  const title = template.name.replace(/_/g, ' ').replace(/-/g, ' ');

  card.innerHTML = `
    <div class="canvas-wrap">
      <canvas id="canvas-${template.name}"></canvas>
      <video id="vid-${template.name}" src="${template.videoUrl}"
             muted loop playsinline autoplay
             style="display:none; position:absolute; pointer-events:none;">
      </video>
    </div>
    <div class="card-body">
      <h3 style="text-transform: capitalize;">${title}</h3>
      <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 0.5rem;">
        Timing: ${template.config.duration_sec ? template.config.duration_sec + 's' : '30s'} | Portrait 9:16
      </p>
      <a href="/customize.html?template=${encodeURIComponent(template.name)}" class="btn">Customise &rarr;</a>
    </div>
  `;

  return card;
}

function startCanvasPreview(canvasId, videoId) {
  const canvas = document.getElementById(canvasId);
  const video = document.getElementById(videoId);
  if (!canvas || !video) return;

  const ctx = canvas.getContext('2d');

  // Disable right click contextual menus to deter simple downloads
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const initPreview = () => {
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
    
    // Play video programmatically (muted, so it should bypass browser blocks)
    video.play().catch(err => console.log('Autoplay muted attempt blocked: ', err));

    function drawLoop() {
      if (!video.paused && !video.ended) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      requestAnimationFrame(drawLoop);
    }
    drawLoop();
  };

  video.addEventListener('loadeddata', initPreview);

  // If the browser loaded the data before the listener was attached
  if (video.readyState >= 2) {
    initPreview();
  }
}
