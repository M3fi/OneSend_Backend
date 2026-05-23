import { NextResponse } from 'next/server'
import { getCampaignByIdUseCase, bulkCampaignRepository } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { logger } from '@/src/shared/logger'

async function handler(request: AuthenticatedRequest, context: { params: Promise<Record<string, string>> }) {
  const userId = getUserId(request)
  const { id } = await context.params

  const campaign = await getCampaignByIdUseCase.execute(id, userId)

  // Parse query for rows inclusion
  const url = new URL(request.url)
  const includeRows = url.searchParams.get('include') === 'rows'
  const page = parseInt(url.searchParams.get('page') || '1', 10)
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 200)

  let rows = undefined
  let totalRows = 0

  if (includeRows) {
    // Fetch rows from DB directly — they're not domain entities with a repository interface for listing
    const prisma = (await import('@/src/infrastructure/database/prisma/client')).default
    const [dbRows, count] = await Promise.all([
      prisma.bulkCampaignRow.findMany({
        where: { campaignId: id },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.bulkCampaignRow.count({ where: { campaignId: id } }),
    ])

    rows = dbRows.map((r) => ({
      id: r.id,
      recipientEmail: r.recipientEmail,
      recipientPhone: r.recipientPhone,
      subject: r.subject,
      body: r.body.length > 80 ? r.body.substring(0, 80) + '...' : r.body,
      channelName: r.channelName,
      status: r.status,
      errorMsg: r.errorMsg,
      messageId: r.messageId,
      processedAt: r.processedAt?.toISOString() || null,
    }))
    totalRows = count
  }

  logger.info('Campaign detail fetched', { campaignId: id, includeRows })

  return NextResponse.json({
    ...campaign,
    ...(includeRows && {
      rows,
      pagination: {
        page,
        limit,
        total: totalRows,
        totalPages: Math.ceil(totalRows / limit),
      },
    }),
  })
}

export const GET = withErrorHandler(withAuth(handler))
