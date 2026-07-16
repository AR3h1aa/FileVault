import { NextRequest, NextResponse } from 'next/server'
import { markChunkUploaded, getUploadState } from '@/lib/upload-store'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const CHUNKS_DIR = path.join(process.cwd(), 'uploads', 'chunks')

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const fileId = formData.get('fileId') as string
    const chunkIndex = parseInt(formData.get('chunkIndex') as string, 10)
    const chunk = formData.get('chunk') as File

    if (!fileId || isNaN(chunkIndex) || !chunk) {
      return NextResponse.json(
        { error: 'Missing required fields: fileId, chunkIndex, chunk' },
        { status: 400 }
      )
    }

    const state = getUploadState(fileId)
    if (!state) {
      return NextResponse.json(
        { error: 'Upload not initialized. Call /api/upload/init first' },
        { status: 404 }
      )
    }

    // Create chunk directory for this file
    const chunkDir = path.join(CHUNKS_DIR, fileId)
    await mkdir(chunkDir, { recursive: true })

    // Save chunk to disk
    const chunkBuffer = Buffer.from(await chunk.arrayBuffer())
    const chunkPath = path.join(chunkDir, `${chunkIndex}`)
    await writeFile(chunkPath, chunkBuffer)

    // Mark chunk as uploaded
    markChunkUploaded(fileId, chunkIndex)

    return NextResponse.json({
      success: true,
      chunkIndex,
      totalUploaded: getUploadState(fileId)?.uploadedChunks.size || 0,
    })
  } catch (error) {
    console.error('Chunk upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload chunk' },
      { status: 500 }
    )
  }
}
