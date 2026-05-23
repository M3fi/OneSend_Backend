import { NextResponse } from 'next/server'
import { bulkCampaignRepository, runCampaignUseCase } from '@/src/infrastructure/container'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'
import { validateBody } from '@/src/shared/middleware/withValidation'
import { z } from 'zod'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'

const ScheduleSchema = z.object({
  scheduledAt: z.string().datetime().optional().nullable(),
})

async function handler(request: AuthenticatedRequest, context: { params: Promise<Record<string, string>> }) {
  const userId = getUserId(request)
  const { id } = await context.params

  const { data, error } = await validateBody(request, ScheduleSchema)
  if (error) return error

  const campaign = await bulkCampaignRepository.findByIdAndUser(id, userId)
  if (!campaign) {
    throw new NotFoundError('Campaña')
  }

  if (campaign.totalRows === 0) {
    throw new ValidationError('La campaña debe tener al menos una fila para ser programada')
  }

  // Future date → schedule for later (cron will pick it up)
  if (data.scheduledAt) {
    const scheduledDate = new Date(data.scheduledAt)
    if (scheduledDate > new Date()) {
      await bulkCampaignRepository.updateStatus(id, 'scheduled')
      logger.info('Campaign scheduled for future', { campaignId: id, scheduledAt: data.scheduledAt })
      return NextResponse.json({ message: 'Campaña programada exitosamente', status: 'scheduled' })
    }
  }

  // No date or past date → execute immediately
  logger.info('Campaign starting immediately', { campaignId: id, userId })

  // Execute the campaign (handles status transitions internally)
  try {
    await runCampaignUseCase.execute(id, userId)
    logger.info('Campaign execution completed', { campaignId: id })

    const updated = await bulkCampaignRepository.findByIdAndUser(id, userId)
    return NextResponse.json({
      message: 'Campaña ejecutada exitosamente',
      status: updated?.status || 'completed',
      successRows: updated?.successRows || 0,
      failedRows: updated?.failedRows || 0,
    })
  } catch (execError) {
    const message = execError instanceof Error ? execError.message : 'Error desconocido'
    logger.error('Campaign execution failed', { campaignId: id, error: message })
    return NextResponse.json({
      message: `Error al ejecutar campaña: ${message}`,
      status: 'failed',
    }, { status: 500 })
  }
}

export const POST = withErrorHandler(withAuth(handler))
