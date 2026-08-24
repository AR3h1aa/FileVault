<p align="center">
  <img src="assets/readme/hero.svg" width="100%" alt="FileFlow — Self-hosted file transfer with chunked upload, pause/resume, and real-time notifications">
</p>

<br/>

<p align="center">
  <strong>Self-hosted file upload &amp; gallery</strong> with chunked transfer, pause/resume, parallel uploads, automatic thumbnails, and real-time WebSocket notifications.<br/>
  Built with a Persian-first RTL interface and a sleek dark-blue theme.
</p>

<p align="center">
  <img src="assets/readme/section-features.svg" width="100%" alt="Features section">
</p>

| Feature | Description |
|---|---|
| **Chunked Upload** | Files split into 1 MB chunks — reliable large-file transfers even on unstable connections |
| **Pause &amp; Resume** | Pause mid-transfer, resume later. Already-uploaded chunks are skipped automatically |
| **Parallel Uploads** | Upload multiple files simultaneously, or toggle sequential mode |
| **File Gallery** | Responsive card grid with category tabs (images, video, audio, archives, documents, other) |
| **Auto Thumbnails** | Images and videos get server-generated thumbnails via Sharp |
| **Real-time Notifications** | WebSocket push notifications when files are uploaded or deleted |
| **Dark / Light Theme** | Blue-accented dark mode by default with full light-mode toggle |
| **PWA Support** | Installable as a Progressive Web App with manifest and service worker |
| **RTL Layout** | Full right-to-left Persian (Farsi) interface with localized date formatting |

---

## How It Works

The upload system splits files into 1 MB chunks for reliable transfer. Here's the flow:

```
┌──────────┐     ┌──────────────────┐     ┌──────────────┐     ┌────────────┐
│  Client   │────▶│  /api/upload/init │────▶│ upload/chunk │────▶│  complete  │
│           │     │  (metadata)       │     │ (1 MB each)  │     │ (assemble) │
└──────────┘     └──────────────────┘     └──────────────┘     └────────────┘
                                                                 │
                                                          ┌──────▼──────┐
                                                          │  Sharp thumb │
                                                          │  SQLite rec  │
                                                          │  WebSocket  │
                                                          └─────────────┘
```

1. **Init** — Client sends file metadata. If a previous session exists, the server returns which chunks are already uploaded (resume support).
2. **Chunk** — Each chunk is sent as multipart POST. Server tracks progress in an in-memory map.
3. **Complete** — All chunks assembled into the final file. Thumbnail generated for images/videos. Database record created.
4. **Notify** — WebSocket event broadcasts to all connected clients.

> [!TIP]
> Stale upload sessions (inactive for 24+ hours) are cleaned up automatically.

---

## Quick Start

### Prerequisites

- **Node.js 18+** or **Bun**
- **SQLite** (auto-created by Prisma)

### Install &amp; Run

```bash
# Clone and install
git clone <your-repo-url>
cd fileflow
bun install

# Set up database
echo 'DATABASE_URL="file:./db/custom.db"' > .env
bun run db:push

# Start the app
bun run dev
```

The app runs on `http://localhost:3000`.

### Optional: Notification Service

```bash
cd mini-services/notification-service
npm install
node index.ts
```

The WebSocket notification server runs on port `3003`. The app works without it — you just won't get real-time push notifications.

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Main page (Upload + Gallery tabs)
│   ├── layout.tsx                # Root layout with ThemeProvider, RTL, PWA
│   └── api/
│       ├── upload/               # Chunked upload endpoints
│       │   ├── init/route.ts     # Initialize or resume session
│       │   ├── chunk/route.ts    # Receive individual chunk
│       │   ├── complete/route.ts # Assemble + thumbnail + DB record
│       │   └── status/route.ts   # Query upload progress
│       └── files/                # File gallery endpoints
│           ├── route.ts          # List files (with category filter)
│           └── [id]/             # Delete, download, thumbnail
├── components/
│   ├── upload-zone.tsx           # Drag-drop + upload list with progress
│   ├── gallery.tsx               # Gallery with category tabs + delete
│   └── notification-provider.tsx # WebSocket context + toast + browser push
├── lib/
│   ├── upload-client.ts          # Zustand upload store (client-side)
│   ├── upload-store.ts           # Server-side in-memory state tracker
│   └── db.ts                     # Prisma client singleton
├── prisma/schema.prisma          # SQLite schema
└── mini-services/
    └── notification-service/     # Standalone Socket.io server
```

---

## API Reference

### Upload

| Endpoint | Method | Description |
|---|---|---|
| `/api/upload/init` | `POST` | Initialize or resume a chunked upload session |
| `/api/upload/chunk` | `POST` | Upload a single 1 MB chunk (multipart: `fileId`, `chunkIndex`, `chunk`) |
| `/api/upload/complete` | `POST` | Assemble chunks, generate thumbnail, create DB record |
| `/api/upload/status` | `GET` | Query current upload progress for a `fileId` |

### Files

| Endpoint | Method | Description |
|---|---|---|
| `/api/files` | `GET` | List files with optional `?category=` and `?limit=` filters |
| `/api/files/[id]` | `DELETE` | Delete a file (marks as deleted in DB + removes from disk) |
| `/api/files/[id]/download` | `GET` | Stream the original file for download |
| `/api/files/[id]/thumbnail` | `GET` | Serve the auto-generated thumbnail |

---

<p align="center">
  <img src="assets/readme/section-techstack.svg" width="100%" alt="Tech Stack section">
</p>

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router) + TypeScript |
| **Styling** | Tailwind CSS 4 + shadcn/ui |
| **Database** | Prisma + SQLite |
| **State** | Zustand (client-side upload state) |
| **Real-time** | Socket.io (WebSocket notifications) |
| **Thumbnails** | Sharp (server-side image processing) |
| **Theme** | next-themes (dark/light mode) |
| **Animation** | Framer Motion + anime.js |
| **Proxy** | Caddy (production reverse proxy config included) |

---

## Production Deployment

The project includes a `Caddyfile` for production deployment. The build script generates a standalone output:

```bash
bun run build
NODE_ENV=production bun .next/standalone/server.js
```

The standalone build copies static assets and the `public` directory into the output bundle — no additional file serving setup needed.
