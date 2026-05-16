import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import { CreateCampaignUseCase } from './CreateCampaignUseCase'
import { LoadSpreadsheetUseCase } from './LoadSpreadsheetUseCase'
import { GetCampaignsUseCase } from './GetCampaignsUseCase'
import { GetCampaignByIdUseCase } from './GetCampaignByIdUseCase'

export function createBulkCampaignUseCases(bulkCampaignRepository: IBulkCampaignRepository) {
  return {
    createCampaignUseCase: new CreateCampaignUseCase(bulkCampaignRepository),
    loadSpreadsheetUseCase: new LoadSpreadsheetUseCase(bulkCampaignRepository),
    getCampaignsUseCase: new GetCampaignsUseCase(bulkCampaignRepository),
    getCampaignByIdUseCase: new GetCampaignByIdUseCase(bulkCampaignRepository),
  }
}

export { CreateCampaignUseCase } from './CreateCampaignUseCase'
export { LoadSpreadsheetUseCase } from './LoadSpreadsheetUseCase'
export { GetCampaignsUseCase } from './GetCampaignsUseCase'
export { GetCampaignByIdUseCase } from './GetCampaignByIdUseCase'
export { ProcessCampaignRowUseCase } from './ProcessCampaignRowUseCase'
export { RunCampaignUseCase } from './RunCampaignUseCase'
