// GET /api/channels - List all channels
import { NextResponse } from 'next/server'
import { getChannelsUseCase } from '@/src/infrastructure/container'
import { withAuth, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const result = await getChannelsUseCase.execute()

  return NextResponse.json(result, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
