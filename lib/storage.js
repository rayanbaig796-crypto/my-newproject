const fs = require('fs');
const path = require('path');
const { PutObjectCommand, S3Client } = require('@aws-sdk/client-s3');

function getR2Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicBaseUrl: process.env.R2_PUBLIC_BASE_URL || ''
  };
}

function isR2Configured() {
  return Boolean(getR2Config());
}

async function uploadRenderedVideo({ filePath, fileName }) {
  const r2Config = getR2Config();

  if (!r2Config) {
    return {
      provider: 'local',
      key: `outputs/${fileName}`,
      downloadUrl: `/outputs/${fileName}`
    };
  }

  const key = `rendered/${new Date().toISOString().slice(0, 10)}/${fileName}`;
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${r2Config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: r2Config.accessKeyId,
      secretAccessKey: r2Config.secretAccessKey
    }
  });

  await client.send(new PutObjectCommand({
    Bucket: r2Config.bucket,
    Key: key,
    Body: fs.createReadStream(filePath),
    ContentType: 'video/mp4'
  }));

  const downloadUrl = r2Config.publicBaseUrl
    ? `${r2Config.publicBaseUrl.replace(/\/$/, '')}/${key}`
    : `/api/rendered/${encodeURIComponent(path.basename(fileName))}`;

  return {
    provider: 'cloudflare-r2',
    key,
    downloadUrl
  };
}

module.exports = {
  isR2Configured,
  uploadRenderedVideo
};
