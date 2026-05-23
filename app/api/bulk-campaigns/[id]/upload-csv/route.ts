import { NextResponse } from 'next/server'
import { loadSpreadsheetUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'

const MAX_FILE_SIZE = 5 * 1024 * 1024

async function handler(request: AuthenticatedRequest, context: { params: Promise<Record<string, string>> }) {
  const userId = getUserId(request)
  const { id } = await context.params

  const contentType = request.headers.get('content-type') || ''
  let input: string | Buffer

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      throw new ValidationError('El archivo es requerido')
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new ValidationError('El archivo excede el maximo de 5MB')
    }

    const isXlsx =
      file.name.endsWith('.xlsx') ||
      file.type.includes('spreadsheetml') ||
      file.type.includes('officedocument')

    if (isXlsx) {
      const arrayBuffer = await file.arrayBuffer()
      input = Buffer.from(arrayBuffer)
    } else {
      input = await file.text()
    }
  } else if (
    contentType.includes('text/plain') ||
    contentType.includes('text/csv')
  ) {
    const text = await request.text()
    if (text.length > MAX_FILE_SIZE) {
      throw new ValidationError('El contenido excede el maximo de 5MB')
    }
    input = text
  } else {
    throw new ValidationError(
      'Content-Type debe ser multipart/form-data, text/plain o text/csv'
    )
  }

  logger.info('File upload received', {
    campaignId: id,
    userId,
    type: input instanceof Buffer ? 'xlsx' : 'csv',
    size: input instanceof Buffer ? input.length : input.length,
  })

  const result = await loadSpreadsheetUseCase.execute(id, input, userId)
  return NextResponse.json(result)
}

export const POST = withErrorHandler(withAuth(handler))
