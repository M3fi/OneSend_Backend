import { NextResponse } from 'next/server'
import { storageService } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import type { AttachmentUploadResponseDTO } from '@/src/application/dtos/attachment.dto'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf']
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.pdf']
const MAX_FILE_SIZE = 10 * 1024 * 1024

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const folder = (formData.get('folder') as string) || 'bulk-send'

  if (!file) {
    throw new ValidationError('El archivo es requerido')
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ValidationError(
      `Tipo de archivo no permitido: ${file.type}. Permitidos: ${ALLOWED_EXTENSIONS.join(', ')}`
    )
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new ValidationError(
      `Archivo demasiado grande (${(file.size / 1024 / 1024).toFixed(2)}MB). Máximo 10MB`
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())

  const result = await storageService.uploadFromBuffer(buffer, file.name, folder)

  logger.info('Attachment uploaded', {
    userId,
    filename: file.name,
    bytes: result.bytes,
    url: result.url,
  })

  const response: AttachmentUploadResponseDTO = {
    url: result.url,
    publicId: result.publicId,
    format: result.format,
    bytes: result.bytes,
    uploadedAt: new Date().toISOString(),
  }

  return NextResponse.json(response, { status: 201 })
}

export const POST = withErrorHandler(withAuth(handler))
