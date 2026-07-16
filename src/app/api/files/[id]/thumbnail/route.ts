import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { readFile, stat, writeFile, mkdir } from 'fs/promises'
import path from 'path'

const FILES_DIR = path.join(process.cwd(), 'uploads', 'files')
const THUMBNAILS_DIR = path.join(process.cwd(), 'uploads', 'thumbnails')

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

    // For images - return generated thumbnail or the file itself
    if (file.category === 'image') {
      const thumbPath = path.join(THUMBNAILS_DIR, `${file.storedName}.webp`)
      try {
        const thumbBuffer = await readFile(thumbPath)
        return new NextResponse(thumbBuffer, {
          headers: {
            'Content-Type': 'image/webp',
            'Cache-Control': 'public, max-age=86400',
          },
        })
      } catch {
        // Thumbnail doesn't exist, try to generate it
        try {
          const sharp = (await import('sharp')).default
          const filePath = path.join(FILES_DIR, file.storedName)
          await mkdir(THUMBNAILS_DIR, { recursive: true })
          const thumbnailBuffer = await sharp(filePath)
            .resize(300, 300, { fit: 'cover' })
            .webp({ quality: 80 })
            .toBuffer()

          // Save for future use
          await writeFile(thumbPath, thumbnailBuffer)

          return new NextResponse(thumbnailBuffer, {
            headers: {
              'Content-Type': 'image/webp',
              'Cache-Control': 'public, max-age=86400',
            },
          })
        } catch {
          // Fall through to return original
        }
      }
    }

    // For videos - try to extract a thumbnail frame using ffmpeg
    if (file.category === 'video') {
      const thumbPath = path.join(THUMBNAILS_DIR, `${file.storedName}.jpg`)
      try {
        const thumbBuffer = await readFile(thumbPath)
        return new NextResponse(thumbBuffer, {
          headers: {
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'public, max-age=86400',
          },
        })
      } catch {
        // Try to generate video thumbnail with ffmpeg
        try {
          const { execFile } = await import('child_process')
          const filePath = path.join(FILES_DIR, file.storedName)
          await mkdir(THUMBNAILS_DIR, { recursive: true })

          await new Promise<void>((resolve, reject) => {
            execFile(
              'ffmpeg',
              ['-i', filePath, '-ss', '00:00:01', '-vframes', '1', '-q:v', '2', '-y', thumbPath],
              { timeout: 10000 },
              (error) => {
                if (error) reject(error)
                else resolve()
              }
            )
          })

          const thumbBuffer = await readFile(thumbPath)

          // Update DB record
          await db.fileRecord.update({
            where: { id },
            data: { hasThumbnail: true },
          })

          return new NextResponse(thumbBuffer, {
            headers: {
              'Content-Type': 'image/jpeg',
              'Cache-Control': 'public, max-age=86400',
            },
          })
        } catch {
          // ffmpeg not available or failed
        }
      }
    }

    // No thumbnail available
    return NextResponse.json({ error: 'No thumbnail available' }, { status: 404 })
  } catch (error) {
    console.error('Thumbnail error:', error)
    return NextResponse.json(
      { error: 'Failed to get thumbnail' },
      { status: 500 }
    )
  }
}
