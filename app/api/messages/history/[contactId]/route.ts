// GET /api/messages/history/[contactId] - Get conversation history with a contact
import { NextResponse } from 'next/server'
import { getConversationHistoryUseCase } from '@/src/infrastructure/container'
import { ConversationHistoryQuerySchema } from '@/src/application/dtos/message.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateQuery, parseId } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

type RouteContext = { params: Promise<{ contactId: string }> }

async function handler(request: AuthenticatedRequest, context: RouteContext) {
  const userId = getUserId(request)
  const contactId = await parseId(context.params as unknown as Promise<{ id: string }>)

  const { data: query, error } = validateQuery(request, ConversationHistoryQuerySchema)
  if (error) return error

  const result = await getConversationHistoryUseCase.execute(contactId, query, userId)

  return NextResponse.json(result, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler as any))
