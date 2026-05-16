// GET /api/messages - List messages with filters
import { NextResponse } from 'next/server'
import { getMessagesUseCase } from '@/src/infrastructure/container'
import { MessageListQuerySchema } from '@/src/application/dtos/message.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateQuery } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const { data: query, error } = validateQuery(request, MessageListQuerySchema)
  if (error) return error

  const result = await getMessagesUseCase.execute(query, userId)

  return NextResponse.json(result, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
