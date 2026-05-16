// SMS Channel Adapter
// Simulated SMS sending (replace with Twilio in production)

import type { IChannelAdapter, SendResult } from './IChannelAdapter'
import type { Contact } from '@/src/domain/entities/Contact'
import type { Channel } from '@/src/domain/entities/Channel'
import { env } from '@/src/shared/config/env'

export class SmsAdapter implements IChannelAdapter {
  readonly channelName = 'sms'

  isConfigured(): boolean {
    return !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_PHONE_NUMBER)
  }

  async send(contact: Contact, content: string, channel: Channel): Promise<SendResult> {
    const phone = contact.phone

    if (!phone) {
      return {
        success: false,
        error: 'Contact does not have a phone number',
      }
    }

    // In development/demo mode, simulate sending
    if (!this.isConfigured()) {
      console.log('[SmsAdapter] SIMULATED SMS SEND:')
      console.log(`  To: ${phone}`)
      console.log(`  Content: ${content}`)
      console.log(`  Channel: ${channel.label}`)

      // Simulate async operation
      await new Promise((resolve) => setTimeout(resolve, 400))

      return {
        success: true,
        externalId: `sms_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      }
    }

    // Production: Use Twilio
    try {
      const auth = Buffer.from(
        `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`
      ).toString('base64')

      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: phone,
            From: env.TWILIO_PHONE_NUMBER,
            Body: content,
          }),
        }
      )

      const data = await response.json()

      if (data.sid) {
        return {
          success: true,
          externalId: data.sid,
        }
      } else {
        return {
          success: false,
          error: data.message || 'Twilio API error',
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send SMS',
      }
    }
  }
}
