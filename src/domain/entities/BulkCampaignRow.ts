export type RowStatus = 'pending' | 'sent' | 'failed' | 'skipped'

export interface BulkCampaignRowProps {
  id: string
  campaignId: string
  recipientEmail: string | null
  recipientPhone: string | null
  subject: string | null
  body: string
  attachmentUrl: string | null
  channelName: string
  status: RowStatus
  errorMsg: string | null
  messageId: string | null
  createdAt: Date
}

export class BulkCampaignRow {
  public readonly id: string
  public readonly campaignId: string
  public readonly recipientEmail: string | null
  public readonly recipientPhone: string | null
  public readonly subject: string | null
  public readonly body: string
  public readonly attachmentUrl: string | null
  public readonly channelName: string
  public status: RowStatus
  public readonly errorMsg: string | null
  public readonly messageId: string | null
  public readonly createdAt: Date

  constructor(props: BulkCampaignRowProps) {
    this.id = props.id
    this.campaignId = props.campaignId
    this.recipientEmail = props.recipientEmail
    this.recipientPhone = props.recipientPhone
    this.subject = props.subject
    this.body = props.body
    this.attachmentUrl = props.attachmentUrl
    this.channelName = props.channelName
    this.status = props.status
    this.errorMsg = props.errorMsg
    this.messageId = props.messageId
    this.createdAt = props.createdAt
  }

  getRecipientIdentifier(): string {
    if (this.channelName === 'email') return this.recipientEmail || ''
    return this.recipientPhone || ''
  }
}
