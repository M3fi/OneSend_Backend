import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CampaignResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'
import { NotFoundError } from '@/src/shared/errors'

export class GetCampaignByIdUseCase {
  constructor(private readonly bulkCampaignRepository: IBulkCampaignRepository) {}

  async execute(campaignId: string, userId: string): Promise<CampaignResponseDTO> {
    const campaign = await this.bulkCampaignRepository.findByIdAndUser(campaignId, userId)
    if (!campaign) {
      throw new NotFoundError('Campaña')
    }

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
