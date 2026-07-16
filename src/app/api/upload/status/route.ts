import { NextRequest, NextResponse } from 'next/server'
import { getUploadedChunks, getUploadState } from '@/lib/upload-store'

export async function GET(request: NextRequest) {
  try {
    const fileId = request.nextUrl.searchParams.get('fileId')

    if (!fileId) {
      return NextResponse.json(
        { error: 'fileId is required' },
        { status: 400 }
      )
    }

    const state = getUploadState(fileId)
    if (!state) {
      return NextResponse.json(
        { error: 'Upload not found', uploadedChunks: [], totalChunks: 0 },
        { status: 404 }
      )
    }

    const uploadedChunks = getUploadedChunks(fileId)

    return NextResponse.json({
      fileId,
      uploadedChunks,
      totalChunks: state.totalChunks,
      filename: state.filename,
      mimeType: state.mimeType,
      size: state.size,
    })
  } catch (error) {
    console.error('Upload status error:', error)
    return NextResponse.json(
      { error: 'Failed to get upload status' },
      { status: 500 }
    )
  }
}
