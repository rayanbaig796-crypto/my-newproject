# VivaVivah

VivaVivah is a demo video wedding invitation platform. Customers choose a template, enter wedding details, preview the invitation live in a protected canvas, and generate a downloadable MP4 with the text burned into the video using FFmpeg.

## Features

- Node.js and Express backend
- Vanilla HTML, CSS, and JavaScript frontend
- Template gallery and customization flow
- Canvas-based protected live preview
- FFmpeg MP4 rendering
- Admin template upload page
- SQLite render job metadata
- Optional Cloudflare R2 upload for rendered videos

## Setup

```bash
npm install
copy .env.example .env
node server.js
```

Open:

```text
http://localhost:3001
```

## FFmpeg

Rendering requires FFmpeg. This local demo can use a bundled FFmpeg under `tools/`, or a system FFmpeg available on PATH.

## Cloudflare R2

Rendered videos are saved locally by default. To upload rendered files to Cloudflare R2, fill these values in `.env`:

```env
CLOUDFLARE_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=
```

When R2 is configured, the render route uploads final MP4 files to R2 and removes the temporary local file.
