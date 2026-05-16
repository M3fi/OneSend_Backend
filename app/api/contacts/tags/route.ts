// GET /api/contacts/tags - Get all unique tags for user's contacts
import { NextResponse } from 'next/server'
import { getContactTagsUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: AuthenticatedRequest) {
  const userId = getUserId(request)
  const tags = await getContactTagsUseCase.execute(userId)

  return NextResponse.json({ tags }, { status: 200 })
}

export const GET = withErrorHandler(withAuth(handler))
