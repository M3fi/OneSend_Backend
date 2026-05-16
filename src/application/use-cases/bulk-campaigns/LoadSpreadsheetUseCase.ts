import parse from 'papaparse'
import ExcelJS from 'exceljs'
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
  'canal (channel)': 'channel',
  'email destinatario': 'recipient_email',
  'email destinatario (recipient_email)': 'recipient_email',
  'telefono / id': 'recipient_phone',
  'telefono/id': 'recipient_phone',
  'telefono / id (recipient_phone)': 'recipient_phone',
  asunto: 'subject',
  'asunto (subject)': 'subject',
  'cuerpo del mensaje': 'body',
  'cuerpo del mensaje (body)': 'body',
  'url del adjunto': 'attachment_url',
  'url del adjunto (attachment_url)': 'attachment_url',
  recipient_email: 'recipient_email',
  recipient_phone: 'recipient_phone',
  subject: 'subject',
  body: 'body',
  attachment_url: 'attachment_url',
  channel: 'channel',
}

function normalizeFieldName(raw: string): string {
  const trimmed = raw.trim().toLowerCase()
  return HEADER_MAP[trimmed] || trimmed
}

function normalizeRow(row: Record<string, string>): Record<string, string> {
  const normalized: Record<string, string> = {}
  for (const [key, value] of Object.entries(row)) {
    const mappedKey = normalizeFieldName(key)
    normalized[mappedKey] = String(value ?? '').trim()
  }
  return normalized
}

function isEmptyDataRow(row: Record<string, string>): boolean {
  const channel = (row.channel || '').trim()
  const body = (row.body || '').trim()
  return channel === '' && body === ''
}

export class LoadSpreadsheetUseCase {
  constructor(private readonly bulkCampaignRepository: IBulkCampaignRepository) {}

  async execute(
    campaignId: string,
    input: string | Buffer,
    userId: string
  ): Promise<CsvUploadResponseDTO> {
    const campaign = await this.bulkCampaignRepository.findByIdAndUser(campaignId, userId)
    if (!campaign) {
      throw new NotFoundError('Campaña')
    }

    if (campaign.status !== 'draft') {
      throw new ValidationError('Solo se puede cargar datos en campanas en estado draft')
    }

    const isXlsx =
      input instanceof Buffer ||
      (typeof input === 'string' && input.startsWith('PK'))

    const rows: Record<string, string>[] = isXlsx
      ? await this.parseXlsx(input instanceof Buffer ? input : Buffer.from(input, 'utf-8'))
      : this.parseCsv(input as string)

    logger.info('Spreadsheet parsed', {
      campaignId,
      totalRawRows: rows.length,
      format: isXlsx ? 'xlsx' : 'csv',
    })

    const validRows: CreateRowData[] = []
    const errors: Array<{ row: number; field: string; message: string }> = []

    rows.forEach((row, index) => {
      const rowNumber = index + 2

      const result = CampaignRowSchema.safeParse(row)
      if (result.success) {
        const data = result.data
        const channel = data.channel

        if (channel === 'email' && !data.recipient_email) {
          errors.push({
            row: rowNumber,
            field: 'destinatario_email',
            message: 'Email requerido para canal email',
          })
          return
        }

        if (channel === 'sms' && !data.recipient_phone) {
          errors.push({
            row: rowNumber,
            field: 'destinatario_telefono',
            message: 'Telefono requerido para canal sms',
          })
          return
        }

        if (channel === 'telegram' && !data.recipient_phone) {
          errors.push({
            row: rowNumber,
            field: 'destinatario_telefono',
            message: 'Telefono requerido para canal telegram',
          })
          return
        }

        if (channel === 'email' && !data.subject) {
          errors.push({
            row: rowNumber,
            field: 'asunto',
            message: 'Asunto requerido para canal email',
          })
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

    logger.info('Spreadsheet loaded', {
      campaignId,
      totalRows: rows.length,
      validRows: validRows.length,
      invalidRows: errors.length,
    })

    return {
      campaignId,
      totalRows: rows.length,
      validRows: validRows.length,
      invalidRows: errors.length,
      errors,
    }
  }

  private async parseXlsx(buffer: Buffer): Promise<Record<string, string>[]> {
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.getWorksheet('Plantilla de Envio')
    if (!sheet) {
      throw new ValidationError(
        'El archivo XLSX debe contener una hoja llamada "Plantilla de Envio"'
      )
    }

    const rows: Record<string, string>[] = []
    let headerRowIndex = -1

    sheet.eachRow((row, rowIndex) => {
      const firstCell = String((row.getCell(1).value ?? '')).trim().toLowerCase()

      if (
        firstCell === 'canal (channel)' ||
        firstCell === 'canal' ||
        firstCell === 'channel'
      ) {
        headerRowIndex = rowIndex
      }
    })

    if (headerRowIndex === -1) {
      throw new ValidationError(
        'No se encontraron los encabezados en la hoja "Plantilla de Envio". Deben incluir: Canal (channel), Email Destinatario (recipient_email), etc.'
      )
    }

    const headerRow = sheet.getRow(headerRowIndex)
    const headers: string[] = []
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      headers.push(String(cell.value ?? ''))
    })

    sheet.eachRow((row, rowIndex) => {
      if (rowIndex <= headerRowIndex) return

      const rawRow: Record<string, string> = {}
      let hasContent = false

      headers.forEach((header, index) => {
        const cell = row.getCell(index + 1)
        let value = String(cell.value ?? '').trim()

        if (cell.type === ExcelJS.ValueType.Number && value !== '') {
          value = String(cell.value)
        }

        if (header.includes('phone') || header.includes('Telefono') || header.includes('telefono')) {
          if (cell.text) {
            value = cell.text.trim()
          }
          if (value !== '' && !isNaN(Number(value)) && !value.startsWith('+')) {
            value = String(value)
          }
        }

        const normalizedHeader = normalizeFieldName(header)
        rawRow[normalizedHeader] = value
        if (value) hasContent = true
      })

      if (!hasContent) return

      const normalized = normalizeRow(rawRow)
      if (!isEmptyDataRow(normalized)) {
        rows.push(normalized)
      }
    })

    return rows
  }

  private parseCsv(csvContent: string): Record<string, string>[] {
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

    return parsed.data
      .map((row) => normalizeRow(row as unknown as Record<string, string>))
      .filter((row) => !isEmptyDataRow(row))
  }
}
