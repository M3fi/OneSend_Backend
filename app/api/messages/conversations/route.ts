// GET /api/messages/conversations - Get all conversation summaries
import { NextResponse } from 'next/server'
import { getConversationsSummaryUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const conversations = await getConversationsSummaryUseCase.execute(userId)

  return NextResponse.json({ conversations }, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
