// GET /api/auth/me - Get current authenticated user
import { NextResponse } from 'next/server'
import { getCurrentUserUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)
  const user = await getCurrentUserUseCase.execute(userId)

  return NextResponse.json(user, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
