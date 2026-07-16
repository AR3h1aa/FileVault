import { NextRequest, NextResponse } from 'next/server'
import { initUpload } from '@/lib/upload-store'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { fileId, filename, mimeType, size, totalChunks } = body

    if (!fileId || !filename || !mimeType || !size || !totalChunks) {
      return NextResponse.json(
        { error: 'Missing required fields: fileId, filename, mimeType, size, totalChunks' },
        { status: 400 }
      )
    }

    const uploadedChunks = initUpload(fileId, filename, mimeType, size, totalChunks)

    return NextResponse.json({
      fileId,
      uploadedChunks,
      message: uploadedChunks.length > 0 ? 'Upload resumed' : 'Upload initialized',
    })
  } catch (error) {
    console.error('Upload init error:', error)
    return NextResponse.json(
      { error: 'Failed to initialize upload' },
      { status: 500 }
    )
  }
}
