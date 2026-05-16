import { NextResponse } from 'next/server'
import { getCampaignByIdUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = getUserId(request)
  const { id } = await params

  const result = await getCampaignByIdUseCase.execute(id, userId)
  return NextResponse.json(result)
}

export const GET = withErrorHandler(withAuth(handler))
