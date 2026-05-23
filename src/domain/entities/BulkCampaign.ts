export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'completed' | 'failed' | 'paused'

export interface BulkCampaignProps {
  id: string
  name: string
  status: CampaignStatus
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
}

export class BulkCampaign {
  public readonly id: string
  public readonly name: string
  public readonly status: CampaignStatus
  public readonly scheduledAt: Date | null
  public readonly startedAt: Date | null
  public readonly completedAt: Date | null
  public readonly totalRows: number
  public readonly processedRows: number
  public readonly successRows: number
  public readonly failedRows: number
  public readonly userId: string
  public readonly createdAt: Date
  public readonly updatedAt: Date

  constructor(props: BulkCampaignProps) {
    this.id = props.id
    this.name = props.name
    this.status = props.status
    this.scheduledAt = props.scheduledAt
    this.startedAt = props.startedAt
    this.completedAt = props.completedAt
    this.totalRows = props.totalRows
    this.processedRows = props.processedRows
    this.successRows = props.successRows
    this.failedRows = props.failedRows
    this.userId = props.userId
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  isScheduled(): boolean {
    return this.status === 'scheduled'
  }

  isRunnable(): boolean {
    return this.status === 'scheduled' && !!this.scheduledAt && this.scheduledAt <= new Date()
  }

  isCompleted(): boolean {
    return this.status === 'completed' || this.status === 'failed'
  }

  getProgressPercentage(): number {
    if (this.totalRows === 0) return 0
    return Math.round((this.processedRows / this.totalRows) * 100)
  }

  // === Immutable transition methods ===

  withStatus(status: CampaignStatus): BulkCampaign {
    return new BulkCampaign({
      id: this.id,
      name: this.name,
      status,
      scheduledAt: this.scheduledAt,
      startedAt: status === 'running' ? new Date() : this.startedAt,
      completedAt: status === 'completed' || status === 'failed' ? new Date() : this.completedAt,
      totalRows: this.totalRows,
      processedRows: this.processedRows,
      successRows: this.successRows,
      failedRows: this.failedRows,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    })
  }

  withIncrementedProcessed(success: boolean): BulkCampaign {
    return new BulkCampaign({
      id: this.id,
      name: this.name,
      status: this.status,
      scheduledAt: this.scheduledAt,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      totalRows: this.totalRows,
      processedRows: this.processedRows + 1,
      successRows: success ? this.successRows + 1 : this.successRows,
      failedRows: success ? this.failedRows : this.failedRows + 1,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    })
  }

  withTotalRows(total: number): BulkCampaign {
    return new BulkCampaign({
      id: this.id,
      name: this.name,
      status: this.status,
      scheduledAt: this.scheduledAt,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      totalRows: total,
      processedRows: this.processedRows,
      successRows: this.successRows,
      failedRows: this.failedRows,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: new Date(),
    })
  }

  toObject(): BulkCampaignProps {
    return {
      id: this.id,
      name: this.name,
      status: this.status,
      scheduledAt: this.scheduledAt,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      totalRows: this.totalRows,
      processedRows: this.processedRows,
      successRows: this.successRows,
      failedRows: this.failedRows,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}
