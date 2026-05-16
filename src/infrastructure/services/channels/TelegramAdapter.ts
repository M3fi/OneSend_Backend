// Telegram Channel Adapter
// Simulated Telegram sending (replace with Telegram Bot API in production)

import type { IChannelAdapter, SendResult } from './IChannelAdapter'
import type { Contact } from '@/src/domain/entities/Contact'
import type { Channel } from '@/src/domain/entities/Channel'
import { env } from '@/src/shared/config/env'

export class TelegramAdapter implements IChannelAdapter {
  readonly channelName = 'telegram'

  isConfigured(): boolean {
    return !!env.TELEGRAM_BOT_TOKEN
  }

  async send(contact: Contact, content: string, channel: Channel): Promise<SendResult> {
    const telegramId = contact.telegram

    if (!telegramId) {
      return {
        success: false,
        error: 'Contact does not have a Telegram ID',
      }
    }

    // In development/demo mode, simulate sending
    if (!this.isConfigured()) {
      console.log('[TelegramAdapter] SIMULATED TELEGRAM SEND:')
      console.log(`  To: ${telegramId}`)
      console.log(`  Content: ${content}`)
      console.log(`  Channel: ${channel.label}`)

      // Simulate async operation
      await new Promise((resolve) => setTimeout(resolve, 300))

      return {
        success: true,
        externalId: `tg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      }
    }

    // Production: Use Telegram Bot API
    try {
      let chatId = telegramId

      if (telegramId.startsWith('@')) {
        const chatResponse = await fetch(
          `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getChat?chat_id=${telegramId}`
        )
        const chatData = await chatResponse.json()
        if (!chatData.ok) {
          return {
            success: false,
            error: `No se pudo obtener el chat: ${chatData.description || 'Chat no encontrado'}`,
          }
        }
        chatId = chatData.result.id.toString()
      }

      const response = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: content,
            parse_mode: 'HTML',
          }),
        }
      )

      const data = await response.json()

      if (data.ok) {
        return {
          success: true,
          externalId: `tg_${data.result.message_id}`,
        }
      } else {
        return {
          success: false,
          error: data.description || 'Telegram API error',
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send Telegram message',
      }
    }
  }
}
