import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { readFile, unlink } from 'fs/promises'
import path from 'path'

const FILES_DIR = path.join(process.cwd(), 'uploads', 'files')
const THUMBNAILS_DIR = path.join(process.cwd(), 'uploads', 'thumbnails')

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const file = await db.fileRecord.findUnique({ where: { id } })
    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Delete file from disk
    const filePath = path.join(FILES_DIR, file.storedName)
    try {
      await unlink(filePath)
    } catch {
      // file might already be deleted
    }

    // Delete thumbnail if exists
    if (file.hasThumbnail) {
      const thumbPath = path.join(THUMBNAILS_DIR, `${file.storedName}.webp`)
      try {
        await unlink(thumbPath)
      } catch {
        // thumbnail might already be deleted
      }
    }

    // Update database
    await db.fileRecord.update({
      where: { id },
      data: { status: 'deleted' },
    })

    return NextResponse.json({ success: true, message: 'File deleted' })
  } catch (error) {
    console.error('File delete error:', error)
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    )
  }
}
