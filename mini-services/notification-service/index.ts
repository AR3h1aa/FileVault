import { createServer } from 'http'
import { Server } from 'socket.io'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000,
})

interface FileNotification {
  id: string
  originalName: string
  mimeType: string
  size: number
  category: string
  hasThumbnail: boolean
  createdAt: string
}

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`)

  socket.on('file-uploaded', (data: FileNotification) => {
    console.log(`File uploaded: ${data.originalName}`)
    // Broadcast to all other connected clients
    socket.broadcast.emit('new-file', data)
  })

  socket.on('file-deleted', (data: { id: string; originalName: string }) => {
    console.log(`File deleted: ${data.originalName}`)
    socket.broadcast.emit('file-removed', data)
  })

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`)
  })

  socket.on('error', (error) => {
    console.error(`Socket error (${socket.id}):`, error)
  })
})

const PORT = 3003
httpServer.listen(PORT, () => {
  console.log(`Notification service running on port ${PORT}`)
})

process.on('SIGTERM', () => {
  console.log('Received SIGTERM signal, shutting down server...')
  httpServer.close(() => {
    console.log('Notification service closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('Received SIGINT signal, shutting down server...')
  httpServer.close(() => {
    console.log('Notification service closed')
    process.exit(0)
  })
})
