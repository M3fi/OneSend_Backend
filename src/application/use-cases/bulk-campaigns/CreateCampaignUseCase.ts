import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CreateCampaignDTO, CampaignResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'
import { ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'

export class CreateCampaignUseCase {
  constructor(private readonly bulkCampaignRepository: IBulkCampaignRepository) {}

  async execute(dto: CreateCampaignDTO, userId: string): Promise<CampaignResponseDTO> {
    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null

    if (scheduledAt && scheduledAt <= new Date()) {
      throw new ValidationError('scheduledAt debe ser una fecha futura')
    }

    const campaign = await this.bulkCampaignRepository.create({
      name: dto.name,
      scheduledAt,
      userId,
    })

    logger.info('Campaign created', { campaignId: campaign.id, userId, scheduledAt })

    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      scheduledAt: campaign.scheduledAt?.toISOString() ?? null,
      totalRows: campaign.totalRows,
      processedRows: campaign.processedRows,
      successRows: campaign.successRows,
      failedRows: campaign.failedRows,
      progressPercentage: campaign.getProgressPercentage(),
      createdAt: campaign.createdAt.toISOString(),
    }
  }
}
