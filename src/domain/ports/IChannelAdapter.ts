// Port: IChannelAdapter
// Interface for messaging channel adapters

import type { Contact } from '../entities/Contact'
import type { Channel } from '../entities/Channel'

export interface SendResult {
  success: boolean
  externalId?: string
  error?: string
}

export interface IChannelAdapter {
  readonly channelName: string
  isConfigured(): boolean
  send(contact: Contact, content: string, channel: Channel): Promise<SendResult>
}