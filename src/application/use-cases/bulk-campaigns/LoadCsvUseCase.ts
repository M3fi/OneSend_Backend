import parse from 'papaparse'
import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CreateRowData } from '@/src/domain/repositories/IBulkCampaignRepository'
import { CampaignRowSchema } from '@/src/application/dtos/bulk-campaign.dto'
import type { CsvUploadResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import type { ZodError } from 'zod'

interface CsvRow {
  recipient_email: string
  recipient_phone: string
  subject: string
  body: string
  attachment_url: string
  channel: string
}

const HEADER_MAP: Record<string, string> = {
  canal: 'channel',
  destinatario_email: 'recipient_email',
  destinatario_telefono: 'recipient_phone',
  asunto: 'subject',
  mensaje: 'body',
  url_adjunto: 'attachment_url',
}

function normalizeHeaders(headers: string[]): string[] {
  return headers.map((h) => {
    const trimmed = h.trim().toLowerCase()
    return HEADER_MAP[trimmed] || trimmed
  })
}

export class LoadCsvUseCase {
  constructor(private readonly bulkCampaignRepository: IBulkCampaignRepository) {}

  async execute(campaignId: string, csvContent: string, userId: string): Promise<CsvUploadResponseDTO> {
    const campaign = await this.bulkCampaignRepository.findByIdAndUser(campaignId, userId)
    if (!campaign) {
      throw new NotFoundError('Campaña')
    }

    if (campaign.status !== 'draft') {
      throw new ValidationError('Solo se puede cargar CSV en campañas en estado draft')
    }

    const lines = csvContent.split('\n').filter((line) => !line.trim().startsWith('#'))
    const cleanedCsv = lines.join('\n')

    const parsed = parse<CsvRow>(cleanedCsv, {
      header: true,
      skipEmptyLines: true,
      trimHeaders: true,
      delimiter: ';',
    })

    if (parsed.errors.length > 0) {
      throw new ValidationError(`Error al parsear CSV: ${parsed.errors[0].message}`)
    }

    const normalizedRows = parsed.data.map((row) => {
      const normalized: Record<string, string> = {}
      for (const [key, value] of Object.entries(row)) {
        const mappedKey = HEADER_MAP[key.trim().toLowerCase()] || key.trim().toLowerCase()
        normalized[mappedKey] = value
      }
      return normalized as unknown as CsvRow
    })

    logger.info('CSV parsed', { campaignId, totalRawRows: parsed.data.length, delimiter: ';' })

    const validRows: CreateRowData[] = []
    const errors: Array<{ row: number; field: string; message: string }> = []

    normalizedRows.forEach((row, index) => {
      const rowNumber = index + 2

      const result = CampaignRowSchema.safeParse(row)
      if (result.success) {
        const data = result.data
        const channel = data.channel

        if (channel === 'email' && !data.recipient_email) {
          errors.push({ row: rowNumber, field: 'destinatario_email', message: 'Email requerido para canal email' })
          return
        }

        if (channel === 'sms' && !data.recipient_phone) {
          errors.push({ row: rowNumber, field: 'destinatario_telefono', message: 'Teléfono requerido para canal sms' })
          return
        }

        if (channel === 'telegram' && !data.recipient_phone) {
          errors.push({ row: rowNumber, field: 'destinatario_telefono', message: 'Teléfono requerido para canal telegram' })
          return
        }

        if (channel === 'email' && !data.subject) {
          errors.push({ row: rowNumber, field: 'asunto', message: 'Asunto requerido para canal email' })
          return
        }

        validRows.push({
          recipientEmail: data.recipient_email || null,
          recipientPhone: data.recipient_phone || null,
          subject: data.subject || null,
          body: data.body,
          attachmentUrl: data.attachment_url || null,
          channelName: data.channel,
        })
      } else {
        const zodError = result.error as ZodError
        for (const issue of zodError.issues) {
          errors.push({
            row: rowNumber,
            field: issue.path.join('.'),
            message: issue.message,
          })
        }
      }
    })

    if (validRows.length > 0) {
      await this.bulkCampaignRepository.addRows(campaignId, validRows)
      await this.bulkCampaignRepository.updateTotalRows(campaignId, validRows.length)
    }

    logger.info('CSV loaded', {
      campaignId,
      totalRows: normalizedRows.length,
      validRows: validRows.length,
      invalidRows: errors.length,
    })

    return {
      campaignId,
      totalRows: normalizedRows.length,
      validRows: validRows.length,
      invalidRows: errors.length,
      errors,
    }
  }
}
