<p align="center">
  <img src="public/logo.svg" alt="FileFlow logo" width="64" height="64">
</p>

# FileFlow — Easy File Transfer

A self-hosted file upload and gallery application with chunked upload, pause/resume, parallel uploads, automatic thumbnails, and real-time WebSocket notifications. Built with a Persian-first RTL interface and a sleek dark-blue theme.

> **FileFlow** (پروژه قبلی: FileVault) — انتقال فایل آسان و سریع

## Features

| Feature | Description |
|---|---|
| **Chunked Upload** | Files are split into 1 MB chunks and uploaded individually, enabling reliable large-file transfers even on unstable connections |
| **Pause & Resume** | Any upload can be paused mid-transfer and resumed later — already-uploaded chunks are skipped automatically |
| **Parallel Uploads** | Upload multiple files simultaneously (toggle on/off); sequential mode processes files one at a time |
| **File Gallery** | Browse uploaded files in a responsive card grid with category tabs (images, video, audio, archives, documents, other) |
| **Automatic Thumbnails** | Images and videos get server-generated thumbnails via Sharp; thumbnails appear in gallery cards |
| **Real-time Notifications** | WebSocket-powered push notifications notify all connected clients when files are uploaded or deleted |
| **Dark/Light Theme** | Blue-accented dark mode by default with full light-mode toggle via `next-themes` |
| **PWA Support** | Installable as a Progressive Web App with `manifest.json` and service worker integration |
| **RTL Layout** | Full right-to-left Persian (Farsi) interface with proper `dir="rtl"` and localized date formatting |

## Quickstart

### Prerequisites

- **Node.js** 18+ or **Bun**
- **SQLite** (auto-created by Prisma)

### 1. Install dependencies

```bash
bun install
# or
npm install
```

### 2. Set up the database

Create a `.env` file in the project root:

```env
DATABASE_URL="file:./db/custom.db"
```

Then push the Prisma schema:

```bash
bun run db:push
# or
npx prisma db push
```

### 3. Start the main app

```bash
bun run dev
# or
npm run dev
```

The app runs on `http://localhost:3000`.

### 4. Start the notification service (optional)

In a separate terminal:

```bash
cd mini-services/notification-service
npm install
node index.ts
# or
bun run dev
```

The WebSocket notification server runs on port `3003`.

> [!NOTE]
> The notification service is optional — the app works without it, but you won't receive real-time push notifications when files are uploaded or deleted from other clients.

## Architecture

```
src/
├── app/
│   ├── page.tsx                  # Main page (Upload tab + Gallery tab)
│   ├── layout.tsx                # Root layout with ThemeProvider, RTL, PWA meta
│   ├── globals.css               # Styles and blue-dark theme tokens
│   └── api/
│       ├── upload/
│       │   ├── init/route.ts     # Initialize or resume a chunked upload session
│       │   ├── chunk/route.ts    # Receive an individual chunk
│       │   ├── complete/route.ts # Assemble chunks into final file + generate thumbnail
│       │   └── status/route.ts   # Query upload progress
│       └── files/
│           ├── route.ts          # List files (with category filter)
│           └── [id]/
│               ├── route.ts          # Delete a file
│               ├── download/route.ts # Download original file
│               └── thumbnail/route.ts # Serve generated thumbnail
├── components/
│   ├── upload-zone.tsx           # Drag-drop zone + upload list with progress bars
│   ├── gallery.tsx               # File gallery with category tabs + delete dialogs
│   ├── notification-provider.tsx # WebSocket notification context + toast + browser push
│   └── ui/                       # shadcn/ui component library
└── lib/
    ├── upload-client.ts          # Zustand client-side upload store (chunked upload logic)
    ├── upload-store.ts           # Server-side in-memory upload state tracker
    ├── db.ts                     # Prisma client singleton
    └── utils.ts                  # Utility helpers (cn, etc.)
├── prisma/
│   └── schema.prisma             # SQLite schema (FileRecord model)
├── mini-services/
│   └── notification-service/     # Standalone Socket.io WebSocket server
│       ├── index.ts              # Broadcasts file-uploaded / file-deleted events
│       └── package.json
└── public/
    ├── logo.svg                  # App logo
    ├── manifest.json             # PWA manifest
    └── robots.txt
```

## API Endpoints

### Upload Flow

| Endpoint | Method | Description |
|---|---|---|
| `/api/upload/init` | `POST` | Initialize a new upload session or resume an existing one; returns list of already-uploaded chunk indices |
| `/api/upload/chunk` | `POST` | Upload a single 1 MB chunk (multipart form: `fileId`, `chunkIndex`, `chunk`) |
| `/api/upload/complete` | `POST` | Assemble all chunks into the final file, generate thumbnail, create database record |
| `/api/upload/status` | `GET` | Query current upload status for a given `fileId` |

### File Gallery

| Endpoint | Method | Description |
|---|---|---|
| `/api/files` | `GET` | List files with optional `?category=` and `?limit=` filters |
| `/api/files/[id]` | `DELETE` | Delete a file (marks as deleted in DB + removes from disk) |
| `/api/files/[id]/download` | `GET` | Stream the original file for download |
| `/api/files/[id]/thumbnail` | `GET` | Serve the auto-generated thumbnail image |

## Tech Stack

- **Next.js 16** (App Router) + TypeScript
- **Tailwind CSS 4** + shadcn/ui
- **Prisma** with SQLite
- **Zustand** (client-side upload state management)
- **Socket.io** (real-time notifications)
- **Sharp** (server-side thumbnail generation)
- **next-themes** (dark/light mode)
- **Framer Motion** (UI animations)
- **Caddy** (production reverse proxy config included)

## Chunked Upload Details

The upload system splits files into 1 MB chunks for reliable transfer over unreliable connections. The flow is:

1. **Init** — Client sends file metadata (name, MIME type, size, total chunks) to `/api/upload/init`. If a previous session exists for the same `fileId`, the server returns which chunks have already been uploaded, allowing seamless resume.

2. **Chunk transfer** — Each chunk is sent as a multipart POST to `/api/upload/chunk`. The server stores chunks in a temporary directory and tracks progress in an in-memory map.

3. **Complete** — Once all chunks are received, `/api/upload/complete` assembles them into the final file, generates a thumbnail (for images/videos via Sharp), and creates a `FileRecord` in the database.

4. **Notification** — After successful upload, a WebSocket event is emitted to notify all connected clients about the new file.

> [!TIP]
> Stale upload sessions (inactive for 24+ hours) are automatically cleaned up by the server's upload state manager.

## Production Deployment

The project includes a `Caddyfile` for production deployment with Caddy as a reverse proxy. The build script generates a standalone output:

```bash
bun run build
NODE_ENV=production bun .next/standalone/server.js
```

The standalone build copies static assets and the `public` directory into the output bundle, so no additional file serving setup is needed.
