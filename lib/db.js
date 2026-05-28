const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '../data');
const dbPath = path.join(dataDir, 'vivavivah.sqlite');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS render_jobs (
    id TEXT PRIMARY KEY,
    template_name TEXT NOT NULL,
    customer_data TEXT NOT NULL,
    file_name TEXT NOT NULL,
    storage_provider TEXT NOT NULL,
    storage_key TEXT,
    download_url TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT
  )
`);

function createRenderJob(job) {
  db.prepare(`
    INSERT INTO render_jobs (
      id,
      template_name,
      customer_data,
      file_name,
      storage_provider,
      storage_key,
      download_url,
      status,
      created_at,
      expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    job.id,
    job.templateName,
    JSON.stringify(job.customerData || {}),
    job.fileName,
    job.storageProvider,
    job.storageKey || null,
    job.downloadUrl,
    job.status,
    job.createdAt,
    job.expiresAt || null
  );
}

function getRenderJob(id) {
  const row = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(id);
  if (!row) return null;

  return {
    id: row.id,
    templateName: row.template_name,
    customerData: JSON.parse(row.customer_data || '{}'),
    fileName: row.file_name,
    storageProvider: row.storage_provider,
    storageKey: row.storage_key,
    downloadUrl: row.download_url,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at
  };
}

module.exports = {
  createRenderJob,
  getRenderJob
};
