// POST /api/messages/send - Send a message
import { NextResponse } from 'next/server'
import { sendMessageUseCase } from '@/src/infrastructure/container'
import { SendMessageSchema } from '@/src/application/dtos/message.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const { data, error } = await validateBody(request, SendMessageSchema)
  if (error) return error

  const result = await sendMessageUseCase.execute(data, userId)

  const status = result.success ? 201 : 200

  return NextResponse.json(result, { status })
}

export const POST = withErrorHandler(withAuth(handler))
