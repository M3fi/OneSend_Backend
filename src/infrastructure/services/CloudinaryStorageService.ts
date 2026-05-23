import { v2 as cloudinary } from 'cloudinary'
import type { IStorageService, UploadResult } from '@/src/domain/ports'
import { ValidationError } from '@/src/shared/errors'
import { env } from '@/src/shared/config/env'
import { logger } from '@/src/shared/logger'

interface CloudinaryUploadResult {
  secure_url: string
  public_id: string
  format: string
  bytes: number
  [key: string]: unknown
}

cloudinary.config({
  cloudinary_url: env.CLOUDINARY_URL,
})

export class CloudinaryStorageService implements IStorageService {
  async uploadFromBuffer(
    buffer: Buffer,
    filename: string,
    folder: string
  ): Promise<UploadResult> {
    logger.info('Uploading file from buffer', { filename, folder })
    try {
      const result = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder, public_id: this.sanitizeFilename(filename) },
          (error, result) => {
            if (error) reject(error)
            else if (result) resolve(result)
            else reject(new Error('Upload returned no result'))
          }
        )
        stream.end(buffer)
      })
      logger.info('File uploaded successfully', {
        publicId: result.public_id,
        format: result.format,
        bytes: result.bytes,
      })
      return {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        bytes: result.bytes,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown upload error'
      logger.error('File upload failed', { filename, folder, error: message })
      throw new ValidationError(`Error al subir archivo a Cloudinary: ${message}`)
    }
  }

  async uploadFromUrl(url: string, folder: string): Promise<UploadResult> {
    logger.info('Uploading file from URL', { url, folder })
    try {
      const result = await cloudinary.uploader.upload(url, { folder })
      logger.info('File uploaded successfully from URL', {
        publicId: result.public_id,
        format: result.format,
        bytes: result.bytes,
      })
      return {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        bytes: result.bytes,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown upload error'
      logger.error('URL upload failed', { url, folder, error: message })
      throw new ValidationError(`Error al subir URL a Cloudinary: ${message}`)
    }
  }

  async deleteByPublicId(publicId: string): Promise<void> {
    logger.info('Deleting file', { publicId })
    try {
      await cloudinary.uploader.destroy(publicId)
      logger.info('File deleted successfully', { publicId })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown delete error'
      logger.error('File deletion failed', { publicId, error: message })
      throw new ValidationError(`Error al eliminar archivo de Cloudinary: ${message}`)
    }
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase()
  }
}

export const storageService = new CloudinaryStorageService()
