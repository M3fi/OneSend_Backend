import { NextResponse } from 'next/server'
import {
  createCampaignUseCase,
  getCampaignsUseCase,
} from '@/src/infrastructure/container'
import { CreateCampaignSchema } from '@/src/application/dtos/bulk-campaign.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody, validateQuery } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { z } from 'zod'

const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
})

async function postHandler(request: AuthenticatedRequest) {
  const userId = getUserId(request)
  const { data, error } = await validateBody(request, CreateCampaignSchema)
  if (error) return error

  const result = await createCampaignUseCase.execute(data, userId)
  return NextResponse.json(result, { status: 201 })
}

async function getHandler(request: AuthenticatedRequest) {
  const userId = getUserId(request)
  const { data, error } = validateQuery(request, PaginationSchema)
  if (error) return error

  const result = await getCampaignsUseCase.execute(userId, data.page, data.limit)
  return NextResponse.json(result)
}

export const POST = withErrorHandler(withAuth(postHandler))
export const GET = withErrorHandler(withAuth(getHandler))
