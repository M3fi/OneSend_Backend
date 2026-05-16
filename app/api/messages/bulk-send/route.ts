import { NextResponse } from 'next/server'
import { bulkSendUseCase } from '@/src/infrastructure/container'
import { BulkSendSchema } from '@/src/application/dtos/message.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const { data, error } = await validateBody(request, BulkSendSchema)
  if (error) return error

  const result = await bulkSendUseCase.execute(data, userId)

  return NextResponse.json(result, { status: 201 })
}

export const POST = withErrorHandler(withAuth(handler))
