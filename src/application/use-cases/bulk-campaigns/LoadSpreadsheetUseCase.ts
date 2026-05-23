// Load Spreadsheet Use Case
// Parses CSV and XLSX content and validates rows using shared validator

import Papa from 'papaparse'
import ExcelJS from 'exceljs'
import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CsvUploadResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import { normalizeFieldName, normalizeRow, isEmptyDataRow, validateCampaignRows } from './shared/campaign-row-validator'

interface CsvRow {
  recipient_email: string
  recipient_phone: string
  subject: string
  body: string
  attachment_url: string
  channel: string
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

    let rows: Record<string, string>[]
    if (isXlsx) {
      const buffer = input instanceof Buffer ? input : Buffer.from(input as string, 'utf-8')
      rows = await this.parseXlsx(buffer)
    } else {
      rows = this.parseCsv(input as string)
    }

    logger.info('Spreadsheet parsed', {
      campaignId,
      totalRawRows: rows.length,
      format: isXlsx ? 'xlsx' : 'csv',
    })

    // Validate rows using shared logic
    const { validRows, errors } = validateCampaignRows(rows)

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

  private async parseXlsx(buffer: Buffer | Uint8Array): Promise<Record<string, string>[]> {
    const workbook = new ExcelJS.Workbook()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(buffer as any)

    const sheet = workbook.getWorksheet('Plantilla de Envío') || workbook.getWorksheet('Plantilla de Envio')
    if (!sheet) {
      throw new ValidationError(
        'El archivo XLSX debe contener una hoja llamada "Plantilla de Envío"'
      )
    }

    const rows: Record<string, string>[] = []
    let headerRowIndex = -1

    sheet.eachRow((row, rowIndex) => {
      const firstCell = String((row.getCell(1).value ?? '')).replace(/\n/g, ' ').replace(/\r/g, ' ').trim().toLowerCase()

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
      headers.push(cell.text || '')
    })

    sheet.eachRow((row, rowIndex) => {
      if (rowIndex <= headerRowIndex) return

      const rawRow: Record<string, string> = {}
      let hasContent = false

      headers.forEach((header, index) => {
        const cell = row.getCell(index + 1)
        // Use cell.text always — it resolves rich text objects, numbers, dates, and plain strings to a display string
        let value = (cell.text || '').trim()

        if (header.includes('phone') || header.includes('Telefono') || header.includes('telefono')) {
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

    const parsed = Papa.parse<CsvRow>(cleanedCsv, {
      header: true,
      skipEmptyLines: true,
    }) as Papa.ParseResult<CsvRow>

    if (parsed.errors.length > 0) {
      throw new ValidationError(`Error al parsear CSV: ${parsed.errors[0].message}`)
    }

    return (parsed.data as CsvRow[])
      .map((row) => normalizeRow(row as unknown as Record<string, string>))
      .filter((row) => !isEmptyDataRow(row))
  }
}
