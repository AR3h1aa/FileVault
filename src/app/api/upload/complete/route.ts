import { NextRequest, NextResponse } from 'next/server'
import { getUploadState, isUploadComplete, removeUploadState, categorizeFile } from '@/lib/upload-store'
import { db } from '@/lib/db'
import { readdir, readFile, writeFile, mkdir, unlink, rmdir } from 'fs/promises'
import path from 'path'
import { existsSync } from 'fs'
import { randomUUID } from 'crypto'

const CHUNKS_DIR = path.join(process.cwd(), 'uploads', 'chunks')
const FILES_DIR = path.join(process.cwd(), 'uploads', 'files')
const THUMBNAILS_DIR = path.join(process.cwd(), 'uploads', 'thumbnails')

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { fileId, filename, mimeType, size, totalChunks } = body

    if (!fileId || !filename) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const state = getUploadState(fileId)
    if (!state) {
      return NextResponse.json(
        { error: 'Upload not found' },
        { status: 404 }
      )
    }

    if (!isUploadComplete(fileId)) {
      const missing = totalChunks - (state.uploadedChunks.size)
      return NextResponse.json(
        { error: `Upload incomplete. ${missing} chunks remaining`, uploadedChunks: Array.from(state.uploadedChunks) },
        { status: 400 }
      )
    }

    // Assemble chunks into final file
    const chunkDir = path.join(CHUNKS_DIR, fileId)
    const storedName = `${randomUUID()}-${filename}`
    const filePath = path.join(FILES_DIR, storedName)

    await mkdir(FILES_DIR, { recursive: true })

    // Read and concatenate chunks in order
    const chunkFiles = await readdir(chunkDir)
    const sortedIndices = chunkFiles
      .map(f => parseInt(f, 10))
      .filter(n => !isNaN(n))
      .sort((a, b) => a - b)

    const writeStream = [] as Buffer[]
    for (const index of sortedIndices) {
      const chunkData = await readFile(path.join(chunkDir, `${index}`))
      writeStream.push(chunkData)
    }

    await writeFile(filePath, Buffer.concat(writeStream))

    // Clean up chunks
    for (const index of sortedIndices) {
      await unlink(path.join(chunkDir, `${index}`))
    }
    try {
      await rmdir(chunkDir)
    } catch {
      // ignore if directory not empty
    }

    // Determine category
    const category = categorizeFile(mimeType, filename)

    // Generate thumbnail for images
    let hasThumbnail = false
    if (category === 'image') {
      try {
        await mkdir(THUMBNAILS_DIR, { recursive: true })
        const sharp = (await import('sharp')).default
        const thumbnailPath = path.join(THUMBNAILS_DIR, `${storedName}.webp`)
        await sharp(filePath)
          .resize(300, 300, { fit: 'cover' })
          .webp({ quality: 80 })
          .toFile(thumbnailPath)
        hasThumbnail = true
      } catch (err) {
        console.error('Thumbnail generation error:', err)
      }
    }

    // Create database record
    const fileRecord = await db.fileRecord.create({
      data: {
        originalName: filename,
        mimeType,
        size,
        category,
        storedName,
        hasThumbnail,
        status: 'completed',
      },
    })

    // Clean up upload state
    removeUploadState(fileId)

    return NextResponse.json({
      file: fileRecord,
      message: 'Upload completed successfully',
    })
  } catch (error) {
    console.error('Upload complete error:', error)
    return NextResponse.json(
      { error: 'Failed to complete upload' },
      { status: 500 }
    )
  }
}
