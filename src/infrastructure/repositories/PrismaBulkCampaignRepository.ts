import prisma from '@/src/infrastructure/database/prisma/client'
import type { IBulkCampaignRepository, CreateCampaignData, CreateRowData } from '@/src/domain/repositories/IBulkCampaignRepository'
import { BulkCampaign, type CampaignStatus } from '@/src/domain/entities/BulkCampaign'
import { BulkCampaignRow, type RowStatus } from '@/src/domain/entities/BulkCampaignRow'
import { logger } from '@/src/shared/logger'

export class PrismaBulkCampaignRepository implements IBulkCampaignRepository {
  private toCampaignEntity(data: {
    id: string
    name: string
    status: string
    scheduledAt: Date | null
    startedAt: Date | null
    completedAt: Date | null
    totalRows: number
    processedRows: number
    successRows: number
    failedRows: number
    userId: string
    createdAt: Date
    updatedAt: Date
  }): BulkCampaign {
    return new BulkCampaign({
      id: data.id,
      name: data.name,
      status: data.status as CampaignStatus,
      scheduledAt: data.scheduledAt,
      startedAt: data.startedAt,
      completedAt: data.completedAt,
      totalRows: data.totalRows,
      processedRows: data.processedRows,
      successRows: data.successRows,
      failedRows: data.failedRows,
      userId: data.userId,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })
  }

  private toRowEntity(data: {
    id: string
    campaignId: string
    recipientEmail: string | null
    recipientPhone: string | null
    subject: string | null
    body: string
    attachmentUrl: string | null
    channelName: string
    status: string
    errorMsg: string | null
    messageId: string | null
    processedAt: Date | null
    createdAt: Date
  }): BulkCampaignRow {
    return new BulkCampaignRow({
      id: data.id,
      campaignId: data.campaignId,
      recipientEmail: data.recipientEmail,
      recipientPhone: data.recipientPhone,
      subject: data.subject,
      body: data.body,
      attachmentUrl: data.attachmentUrl,
      channelName: data.channelName,
      status: data.status as RowStatus,
      errorMsg: data.errorMsg,
      messageId: data.messageId,
      createdAt: data.createdAt,
    })
  }

  async create(data: CreateCampaignData): Promise<BulkCampaign> {
    logger.info('Creating bulk campaign', { name: data.name, userId: data.userId })
    const campaign = await prisma.bulkCampaign.create({
      data: {
        name: data.name,
        scheduledAt: data.scheduledAt,
        userId: data.userId,
      },
    })
    return this.toCampaignEntity(campaign)
  }

  async findById(id: string): Promise<BulkCampaign | null> {
    const campaign = await prisma.bulkCampaign.findUnique({
      where: { id },
    })
    return campaign ? this.toCampaignEntity(campaign) : null
  }

  async findByIdAndUser(id: string, userId: string): Promise<BulkCampaign | null> {
    const campaign = await prisma.bulkCampaign.findFirst({
      where: { id, userId },
    })
    return campaign ? this.toCampaignEntity(campaign) : null
  }

  async findByUser(userId: string, page: number, limit: number): Promise<{ data: BulkCampaign[]; total: number }> {
    const [campaigns, total] = await Promise.all([
      prisma.bulkCampaign.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.bulkCampaign.count({ where: { userId } }),
    ])
    return {
      data: campaigns.map((c) => this.toCampaignEntity(c)),
      total,
    }
  }

  async findScheduledReady(): Promise<BulkCampaign[]> {
    const now = new Date()
    const campaigns = await prisma.bulkCampaign.findMany({
      where: {
        status: 'scheduled',
        scheduledAt: { lte: now },
      },
    })
    return campaigns.map((c) => this.toCampaignEntity(c))
  }

  async updateStatus(id: string, status: CampaignStatus): Promise<BulkCampaign> {
    logger.info('Updating campaign status', { id, status })
    const updateData: Record<string, unknown> = { status }
    if (status === 'running') updateData.startedAt = new Date()
    if (status === 'completed' || status === 'failed') updateData.completedAt = new Date()

    const campaign = await prisma.bulkCampaign.update({
      where: { id },
      data: updateData,
    })
    return this.toCampaignEntity(campaign)
  }

  async incrementProcessed(id: string, success: boolean): Promise<void> {
    await prisma.bulkCampaign.update({
      where: { id },
      data: {
        processedRows: { increment: 1 },
        ...(success ? { successRows: { increment: 1 } } : { failedRows: { increment: 1 } }),
      },
    })
  }

  async updateTotalRows(id: string, incrementBy: number): Promise<void> {
    await prisma.bulkCampaign.update({
      where: { id },
      data: { totalRows: { increment: incrementBy } },
    })
  }

  async addRows(campaignId: string, rows: CreateRowData[]): Promise<void> {
    logger.info('Adding rows to campaign', { campaignId, count: rows.length })
    await prisma.bulkCampaignRow.createMany({
      data: rows.map((row) => ({
        campaignId,
        recipientEmail: row.recipientEmail,
        recipientPhone: row.recipientPhone,
        subject: row.subject,
        body: row.body,
        attachmentUrl: row.attachmentUrl,
        channelName: row.channelName,
      })),
    })
  }

  async findPendingRows(campaignId: string, limit: number): Promise<BulkCampaignRow[]> {
    const rows = await prisma.bulkCampaignRow.findMany({
      where: {
        campaignId,
        status: 'pending',
      },
      take: limit,
      orderBy: { createdAt: 'asc' },
    })
    return rows.map((r) => this.toRowEntity(r))
  }

  async updateRowStatus(
    rowId: string,
    status: RowStatus,
    errorMsg?: string,
    messageId?: string
  ): Promise<void> {
    const updateData: Record<string, unknown> = {
      status,
      processedAt: ['sent', 'failed', 'skipped'].includes(status) ? new Date() : undefined,
    }
    if (errorMsg !== undefined) updateData.errorMsg = errorMsg
    if (messageId !== undefined) updateData.messageId = messageId

    await prisma.bulkCampaignRow.update({
      where: { id: rowId },
      data: updateData,
    })
  }
}
