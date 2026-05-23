import type { BulkCampaign, CampaignStatus } from '../entities/BulkCampaign'
import type { BulkCampaignRow, RowStatus } from '../entities/BulkCampaignRow'

export interface CreateCampaignData {
  name: string
  scheduledAt: Date | null
  userId: string
}

export interface CreateRowData {
  recipientEmail: string | null
  recipientPhone: string | null
  subject: string | null
  body: string
  attachmentUrl: string | null
  channelName: string
}

export interface IBulkCampaignRepository {
  create(data: CreateCampaignData): Promise<BulkCampaign>
  findById(id: string): Promise<BulkCampaign | null>
  findByIdAndUser(id: string, userId: string): Promise<BulkCampaign | null>
  findByUser(userId: string, page: number, limit: number): Promise<{ data: BulkCampaign[]; total: number }>
  findScheduledReady(): Promise<BulkCampaign[]>
  updateStatus(id: string, status: CampaignStatus): Promise<BulkCampaign>
  incrementProcessed(id: string, success: boolean): Promise<void>
  updateTotalRows(id: string, incrementBy: number): Promise<void>
  addRows(campaignId: string, rows: CreateRowData[]): Promise<void>
  findPendingRows(campaignId: string, limit: number): Promise<BulkCampaignRow[]>
  updateRowStatus(rowId: string, status: RowStatus, errorMsg?: string, messageId?: string): Promise<void>
}
