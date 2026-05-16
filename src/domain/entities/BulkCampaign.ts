export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'completed' | 'failed' | 'paused'

export interface BulkCampaignProps {
  id: string
  name: string
  status: CampaignStatus
  scheduledAt: Date | null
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
  public status: CampaignStatus
  public readonly scheduledAt: Date | null
  public readonly totalRows: number
  public processedRows: number
  public successRows: number
  public failedRows: number
  public readonly userId: string
  public readonly createdAt: Date
  public readonly updatedAt: Date

  constructor(props: BulkCampaignProps) {
    this.id = props.id
    this.name = props.name
    this.status = props.status
    this.scheduledAt = props.scheduledAt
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
}
