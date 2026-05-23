// Domain Entity: Message
// Represents a message in the OneSend system

export type MessageDirection = 'inbound' | 'outbound'
export type MessageStatus = 'pending' | 'sending' | 'sent' | 'delivered' | 'failed' | 'read'

export interface MessageMetadata {
  externalId?: string
  deliveredAt?: string
  readAt?: string
  retryCount?: number
  [key: string]: unknown
}

export interface MessageProps {
  id: string
  content: string
  direction: MessageDirection
  status: MessageStatus
  channelId: string
  contactId: string
  userId: string
  metadata: MessageMetadata | null
  errorMsg: string | null
  sentAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export class Message {
  readonly id: string
  readonly content: string
  readonly direction: MessageDirection
  readonly status: MessageStatus
  readonly channelId: string
  readonly contactId: string
  readonly userId: string
  readonly metadata: MessageMetadata | null
  readonly errorMsg: string | null
  readonly sentAt: Date | null
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: MessageProps) {
    this.id = props.id
    this.content = props.content
    this.direction = props.direction
    this.status = props.status
    this.channelId = props.channelId
    this.contactId = props.contactId
    this.userId = props.userId
    this.metadata = props.metadata
    this.errorMsg = props.errorMsg
    this.sentAt = props.sentAt
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  // Domain logic
  isOutbound(): boolean {
    return this.direction === 'outbound'
  }

  isInbound(): boolean {
    return this.direction === 'inbound'
  }

  isSent(): boolean {
    return ['sent', 'delivered', 'read'].includes(this.status)
  }

  isFailed(): boolean {
    return this.status === 'failed'
  }

  isPending(): boolean {
    return this.status === 'pending' || this.status === 'sending'
  }

  // Status transitions
  markAsSending(): Message {
    return new Message({
      ...this,
      status: 'sending',
      updatedAt: new Date(),
    })
  }

  markAsSent(externalId?: string): Message {
    return new Message({
      ...this,
      status: 'sent',
      sentAt: new Date(),
      metadata: {
        ...this.metadata,
        externalId,
      },
      updatedAt: new Date(),
    })
  }

  markAsDelivered(): Message {
    return new Message({
      ...this,
      status: 'delivered',
      metadata: {
        ...this.metadata,
        deliveredAt: new Date().toISOString(),
      },
      updatedAt: new Date(),
    })
  }

  markAsFailed(errorMsg: string): Message {
    const currentRetryCount = (this.metadata?.retryCount as number) || 0
    return new Message({
      ...this,
      status: 'failed',
      errorMsg,
      metadata: {
        ...this.metadata,
        retryCount: currentRetryCount + 1,
      },
      updatedAt: new Date(),
    })
  }

  markAsRead(): Message {
    return new Message({
      ...this,
      status: 'read',
      metadata: {
        ...this.metadata,
        readAt: new Date().toISOString(),
      },
      updatedAt: new Date(),
    })
  }

  toObject(): MessageProps {
    return {
      id: this.id,
      content: this.content,
      direction: this.direction,
      status: this.status,
      channelId: this.channelId,
      contactId: this.contactId,
      userId: this.userId,
      metadata: this.metadata,
      errorMsg: this.errorMsg,
      sentAt: this.sentAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}

// Factory function for creating outbound messages
export function createOutboundMessage(props: {
  content: string
  channelId: string
  contactId: string
  userId: string
  metadata?: MessageMetadata
}): Message {
  return new Message({
    id: generateId(),
    content: props.content,
    direction: 'outbound',
    status: 'pending',
    channelId: props.channelId,
    contactId: props.contactId,
    userId: props.userId,
    metadata: props.metadata || null,
    errorMsg: null,
    sentAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
}

// Factory function for creating inbound messages
export function createInboundMessage(props: {
  content: string
  channelId: string
  contactId: string
  userId: string
  metadata?: MessageMetadata
}): Message {
  return new Message({
    id: generateId(),
    content: props.content,
    direction: 'inbound',
    status: 'delivered',
    channelId: props.channelId,
    contactId: props.contactId,
    userId: props.userId,
    metadata: props.metadata || null,
    errorMsg: null,
    sentAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  })
}

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}
