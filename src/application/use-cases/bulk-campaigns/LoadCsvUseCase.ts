// Load CSV Use Case
// Parses CSV content and validates rows using shared validator

import type { IBulkCampaignRepository } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { CsvUploadResponseDTO } from '@/src/application/dtos/bulk-campaign.dto'
import { NotFoundError, ValidationError } from '@/src/shared/errors'
import { logger } from '@/src/shared/logger'
import { normalizeRow, isEmptyDataRow, validateCampaignRows } from './shared/campaign-row-validator'
import Papa from 'papaparse'

interface CsvRow {
  recipient_email: string
  recipient_phone: string
  subject: string
  body: string
  attachment_url: string
  channel: string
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

    // Parse CSV
    const lines = csvContent.split('\n').filter((line) => !line.trim().startsWith('#'))
    const cleanedCsv = lines.join('\n')

    const parsed = Papa.parse<CsvRow>(cleanedCsv, {
      header: true,
      skipEmptyLines: true,
    }) as Papa.ParseResult<CsvRow>

    if (parsed.errors.length > 0) {
      throw new ValidationError(`Error al parsear CSV: ${parsed.errors[0].message}`)
    }

    logger.info('CSV parsed', { campaignId, totalRawRows: parsed.data.length })

    // Normalize and validate rows using shared logic
    const normalizedRows = parsed.data
      .map((row) => normalizeRow(row as unknown as Record<string, string>))
      .filter((row) => !isEmptyDataRow(row))

    const { validRows, errors } = validateCampaignRows(normalizedRows)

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
