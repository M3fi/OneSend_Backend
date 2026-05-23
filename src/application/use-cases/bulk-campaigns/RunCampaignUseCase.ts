import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import { ProcessCampaignRowUseCase } from './ProcessCampaignRowUseCase'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'

const DEFAULT_BATCH_SIZE = 10
const DEFAULT_DELAY_MS = 1000

export class RunCampaignUseCase {
  constructor(
    private readonly bulkCampaignRepository: IBulkCampaignRepository,
    private readonly processCampaignRowUseCase: ProcessCampaignRowUseCase,
    private readonly batchSize: number = DEFAULT_BATCH_SIZE,
    private readonly delayMs: number = DEFAULT_DELAY_MS
  ) {}

  async execute(campaignId: string, userId: string): Promise<void> {
    const campaign = await this.bulkCampaignRepository.findByIdAndUser(campaignId, userId)
    if (!campaign) {
      throw new NotFoundError('Campaña')
    }

    if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
      throw new ValidationError(`La campaña está en estado ${campaign.status}, no se puede ejecutar`)
    }

    await this.bulkCampaignRepository.updateStatus(campaignId, 'running')

    logger.info('Campaign execution started', { campaignId, batchSize: this.batchSize })

    try {
      let hasMore = true
      while (hasMore) {
        const rows = await this.bulkCampaignRepository.findPendingRows(campaignId, this.batchSize)
        if (rows.length === 0) {
          hasMore = false
          break
        }

        for (const row of rows) {
          const result = await this.processCampaignRowUseCase.execute(row, userId)
          await this.bulkCampaignRepository.updateRowStatus(
            row.id,
            result.success ? 'sent' : 'failed',
            result.error,
            result.messageId
          )
          await this.bulkCampaignRepository.incrementProcessed(campaignId, result.success)

          if (this.delayMs > 0) {
            await this.sleep(this.delayMs)
            hasMore = true
          }
        }
      }

      await this.bulkCampaignRepository.updateStatus(campaignId, 'completed')
      logger.info('Campaign execution completed', { campaignId })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido'
      logger.error('Campaign execution failed', { campaignId, error: message })
      await this.bulkCampaignRepository.updateStatus(campaignId, 'failed')
      throw error
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
