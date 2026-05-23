import { NextResponse } from 'next/server'
import { bulkCampaignRepository, runCampaignUseCase } from '@/src/infrastructure/container'
import { env } from '@/src/shared/config/env'
import { logger } from '@/src/shared/logger'

const CRON_SECRET = env.CRON_SECRET
const CONCURRENCY_LIMIT = 2

async function handler(request: Request) {
  const cronSecret = request.headers.get('X-Cron-Secret')

  if (!CRON_SECRET || cronSecret !== CRON_SECRET) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Invalid cron secret' } },
      { status: 401 }
    )
  }

  const campaigns = await bulkCampaignRepository.findScheduledReady()
  logger.info('Processing scheduled campaigns', { count: campaigns.length })

  const processed: string[] = []

  const chunks: typeof campaigns[] = []
  for (let i = 0; i < campaigns.length; i += CONCURRENCY_LIMIT) {
    chunks.push(campaigns.slice(i, i + CONCURRENCY_LIMIT))
  }

  for (const chunk of chunks) {
    await Promise.all(
      chunk.map(async (campaign) => {
        try {
          await runCampaignUseCase.execute(campaign.id, campaign.userId)
          processed.push(campaign.id)
          logger.info('Scheduled campaign processed', { campaignId: campaign.id })
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error'
          logger.error('Failed to process scheduled campaign', { campaignId: campaign.id, error: message })
        }
      })
    )
  }

  return NextResponse.json({ processed: processed.length, campaignIds: processed })
}

export const GET = handler
