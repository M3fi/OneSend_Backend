import { NextResponse } from 'next/server'
import { bulkCampaignRepository } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { validateBody } from '@/src/shared/middleware/withValidation'
import { z } from 'zod'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'

const ScheduleSchema = z.object({
  scheduledAt: z.string().datetime().optional().nullable(),
})

async function handler(request: AuthenticatedRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = getUserId(request)
  const { id } = await params

  const { data, error } = await validateBody(request, ScheduleSchema)
  if (error) return error

  const campaign = await bulkCampaignRepository.findByIdAndUser(id, userId)
  if (!campaign) {
    throw new NotFoundError('Campaña')
  }

  if (campaign.totalRows === 0) {
    throw new ValidationError('La campaña debe tener al menos una fila para ser programada')
  }

  if (data.scheduledAt) {
    const scheduledDate = new Date(data.scheduledAt)
    if (scheduledDate > new Date()) {
      await bulkCampaignRepository.updateStatus(id, 'scheduled')
      logger.info('Campaign scheduled', { campaignId: id, scheduledAt: data.scheduledAt })
      return NextResponse.json({ message: 'Campaña programada exitosamente', status: 'scheduled' })
    }
  }

  await bulkCampaignRepository.updateStatus(id, 'running')
  logger.info('Campaign started immediately', { campaignId: id })

  return NextResponse.json({ message: 'Campaña iniciada exitosamente', status: 'running' })
}

export const POST = withErrorHandler(withAuth(handler))
