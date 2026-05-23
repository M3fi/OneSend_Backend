import type { IContactRepository } from '@/src/domain/repositories/IContactRepository'
import type { IChannelRepository } from '@/src/domain/repositories/IChannelRepository'
import type { BulkCampaignRow } from '@/src/domain/entities/BulkCampaignRow'
import { SendMessageUseCase } from '@/src/application/use-cases/messages'
import type { SendMessageDTO } from '@/src/application/dtos/message.dto'
import { logger } from '@/src/shared/logger'

export interface ProcessRowResult {
  success: boolean
  messageId?: string
  error?: string
}

export class ProcessCampaignRowUseCase {
  constructor(
    private readonly contactRepository: IContactRepository,
    private readonly channelRepository: IChannelRepository,
    private readonly sendMessageUseCase: SendMessageUseCase
  ) {}

  async execute(row: BulkCampaignRow, userId: string): Promise<ProcessRowResult> {
    try {
      let contactId: string

      if (row.channelName === 'email' && row.recipientEmail) {
        const existing = await this.contactRepository.findByEmail(row.recipientEmail, userId)
        if (existing.length > 0) {
          contactId = existing[0].id
          if (!existing[0].email) {
            await this.contactRepository.update(contactId, { email: row.recipientEmail })
          }
        } else {
          const contact = await this.contactRepository.create({
            name: row.recipientEmail.split('@')[0],
            email: row.recipientEmail,
            userId,
          })
          contactId = contact.id
        }
      } else if (row.recipientPhone) {
        const contacts = await this.contactRepository.findByUser({
          userId,
          search: row.recipientPhone,
        })
        if (contacts.data.length > 0) {
          contactId = contacts.data[0].id
          const contact = contacts.data[0]
          if ((row.channelName === 'sms' || row.channelName === 'instagram') && !contact.phone) {
            await this.contactRepository.update(contactId, { phone: row.recipientPhone })
          } else if (row.channelName === 'telegram' && !contact.telegram) {
            await this.contactRepository.update(contactId, { telegram: row.recipientPhone })
          }
        } else {
          const contact = await this.contactRepository.create({
            name: row.recipientPhone,
            phone: row.channelName !== 'telegram' ? row.recipientPhone : undefined,
            telegram: row.channelName === 'telegram' ? row.recipientPhone : undefined,
            userId,
          })
          contactId = contact.id
        }
      } else {
        return { success: false, error: 'No se pudo determinar el destinatario de la fila' }
      }

      const channel = await this.channelRepository.findByName(row.channelName as 'email' | 'sms' | 'telegram' | 'instagram')
      if (!channel) {
        return { success: false, error: `Canal ${row.channelName} no encontrado` }
      }

      let content = row.body
      if (row.attachmentUrl) {
        content = `${content}\n\n[Adjunto: ${row.attachmentUrl}]`
      }

      const dto: SendMessageDTO = {
        content,
        channelId: channel.id,
        contactId,
      }

      const result = await this.sendMessageUseCase.execute(dto, userId)

      logger.info('Campaign row processed', {
        rowId: row.id,
        success: result.success,
        contactId,
        channel: row.channelName,
      })

      return {
        success: result.success,
        messageId: result.success ? result.message.id : undefined,
        error: result.error,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido'
      logger.error('Campaign row processing failed', { rowId: row.id, error: message })
      return { success: false, error: message }
    }
  }
}
