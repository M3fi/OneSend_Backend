import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CampaignResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'

export class GetCampaignsUseCase {
  constructor(private readonly bulkCampaignRepository: IBulkCampaignRepository) {}

  async execute(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ data: CampaignResponseDTO[]; total: number; page: number }> {
    const result = await this.bulkCampaignRepository.findByUser(userId, page, limit)

    return {
      data: result.data.map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        scheduledAt: c.scheduledAt?.toISOString() ?? null,
        totalRows: c.totalRows,
        processedRows: c.processedRows,
        successRows: c.successRows,
        failedRows: c.failedRows,
        progressPercentage: c.getProgressPercentage(),
        createdAt: c.createdAt.toISOString(),
      })),
      total: result.total,
      page,
    }
  }
}
