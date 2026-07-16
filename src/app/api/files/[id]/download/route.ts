import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { readFile, stat } from 'fs/promises'
import path from 'path'

const FILES_DIR = path.join(process.cwd(), 'uploads', 'files')

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const file = await db.fileRecord.findUnique({ where: { id } })
    if (!file || file.status === 'deleted') {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    const filePath = path.join(FILES_DIR, file.storedName)
    const fileBuffer = await readFile(filePath)
    const fileStat = await stat(filePath)

    // Determine content type
    const contentType = file.mimeType || 'application/octet-stream'

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileStat.size.toString(),
        'Content-Disposition': `attachment; filename="${encodeURIComponent(file.originalName)}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    return NextResponse.json(
      { error: 'Failed to download file' },
      { status: 500 }
    )
  }
}
