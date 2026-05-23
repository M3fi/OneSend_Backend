// Email Channel Adapter
// Real email sending with nodemailer

import nodemailer from 'nodemailer'
import type { IChannelAdapter, SendResult } from './IChannelAdapter'
import type { Contact } from '@/src/domain/entities/Contact'
import type { Channel } from '@/src/domain/entities/Channel'
import { env } from '@/src/shared/config/env'
import { logger } from '@/src/shared/logger'

export class EmailAdapter implements IChannelAdapter {
  readonly channelName = 'email'

  isConfigured(): boolean {
    return !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
  }

  async send(contact: Contact, content: string, channel: Channel): Promise<SendResult> {
    const email = contact.email

    if (!email) {
      return {
        success: false,
        error: 'Contact does not have an email address',
      }
    }

    // Si las variables no están en el .env, usa el modo simulador para no bloquear el sistema
    if (!this.isConfigured()) {
      logger.info('[EmailAdapter] SIMULATED EMAIL SEND', { to: email, content, channel: channel.label })

      await new Promise((resolve) => setTimeout(resolve, 500))

      return {
        success: true,
        externalId: `email_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      }
    }

    // Producción: Envío real con nodemailer
    try {
      // Obtenemos los puertos y remitente de env, o usamos los de Node (process.env) como respaldo
      const smtpPort = Number(env.SMTP_PORT || process.env.SMTP_PORT) || 587;
      const smtpFrom = env.SMTP_FROM || process.env.SMTP_FROM || env.SMTP_USER;

      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: smtpPort,
        secure: smtpPort === 465, // true para puerto 465, false para otros puertos
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })

      const info = await transporter.sendMail({
        from: smtpFrom,
        to: email,
        subject: 'Mensaje desde OneSend', // Puedes personalizar este asunto a tu gusto
        text: content,
      })

      logger.info('[EmailAdapter] Correo real enviado', { to: email, messageId: info.messageId })
      
      return {
        success: true,
        externalId: info.messageId,
      }
    } catch (error) {
      logger.error('[EmailAdapter] Error enviando correo', { error: error instanceof Error ? error.message : String(error) })
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send email',
      }
    }
  }
}