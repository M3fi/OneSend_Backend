// GET /api/messages/[id] - Get message by ID
import { NextResponse } from 'next/server'
import { getMessageByIdUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { parseId } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

type RouteContext = { params: Promise<Record<string, string>> }

async function handler(request: AuthenticatedRequest, context: RouteContext) {
  const userId = getUserId(request)
  const id = await parseId(context.params)

  const message = await getMessageByIdUseCase.execute(id, userId)

  return NextResponse.json(message, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
