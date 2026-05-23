// Campaign Row Validator - shared logic for LoadCsvUseCase and LoadSpreadsheetUseCase
// Extracted to eliminate DRY-violation between the two use cases

import { CampaignRowSchema } from '@/src/application/dtos/bulk-campaign.dto'
import type { CreateRowData } from '@/src/domain/repositories/IBulkCampaignRepository'
import type { ZodError } from 'zod'

// Header name normalization map (Spanish + English variants)
const HEADER_MAP: Record<string, string> = {
  canal: 'channel',
  'canal (channel)': 'channel',
  'email destinatario': 'recipient_email',
  'email destinatario (recipient_email)': 'recipient_email',
  'destinatario email': 'recipient_email',
  'destinatario email (recipient_email)': 'recipient_email',
  'telefono / id': 'recipient_phone',
  'telefono/id': 'recipient_phone',
  'telefono / id (recipient_phone)': 'recipient_phone',
  'id / telefono': 'recipient_phone',
  asunto: 'subject',
  'asunto (subject)': 'subject',
  'cuerpo del mensaje': 'body',
  'cuerpo del mensaje (body)': 'body',
  'mensaje (body)': 'body',
  'url del adjunto': 'attachment_url',
  'url del adjunto (attachment_url)': 'attachment_url',
  'adjunto (attachment_url)': 'attachment_url',
  destinatario_email: 'recipient_email',
  destinatario_telefono: 'recipient_phone',
  mensaje: 'body',
  url_adjunto: 'attachment_url',
  recipient_email: 'recipient_email',
  recipient_phone: 'recipient_phone',
  subject: 'subject',
  body: 'body',
  attachment_url: 'attachment_url',
  channel: 'channel',
}

export function normalizeFieldName(raw: string): string {
  // Replace newlines with spaces (Excel templates use multi-line headers)
  // Remove accents for matching (Excel template uses "Teléfono" but HEADER_MAP uses "telefono")
  const trimmed = raw
    .replace(/\n/g, ' ')
    .replace(/\r/g, ' ')
    .replace(/[éèêë]/g, 'e')
    .replace(/[íìîï]/g, 'i')
    .replace(/[óòôö]/g, 'o')
    .replace(/[úùûü]/g, 'u')
    .replace(/[áàâä]/g, 'a')
    .replace(/[ñ]/g, 'n')
    .trim()
    .toLowerCase()
  return HEADER_MAP[trimmed] || trimmed
}

export function normalizeRow(rawRow: Record<string, string>): Record<string, string> {
  const normalized: Record<string, string> = {}
  for (const [key, value] of Object.entries(rawRow)) {
    const mappedKey = normalizeFieldName(key)
    normalized[mappedKey] = String(value ?? '').trim()
  }
  return normalized
}

export function isEmptyDataRow(row: Record<string, string>): boolean {
  const channel = (row.channel || '').trim()
  const body = (row.body || '').trim()
  return channel === '' && body === ''
}

export interface RowValidationResult {
  validRows: CreateRowData[]
  errors: Array<{ row: number; field: string; message: string }>
}

export function validateCampaignRows(
  normalizedRows: Record<string, string>[]
): RowValidationResult {
  const validRows: CreateRowData[] = []
  const errors: Array<{ row: number; field: string; message: string }> = []

  normalizedRows.forEach((row, index) => {
    const rowNumber = index + 2

    // Normalize channel value to lowercase before validation
    const normalizedRow = { ...row, channel: (row.channel || '').trim().toLowerCase() }

    const result = CampaignRowSchema.safeParse(normalizedRow)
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
          message: 'Teléfono requerido para canal sms',
        })
        return
      }

      if (channel === 'telegram' && !data.recipient_phone) {
        errors.push({
          row: rowNumber,
          field: 'destinatario_telefono',
          message: 'Teléfono requerido para canal telegram',
        })
        return
      }

      if (channel === 'instagram' && !data.recipient_phone) {
        errors.push({
          row: rowNumber,
          field: 'destinatario_telefono',
          message: 'Teléfono / ID requerido para canal instagram',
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

  return { validRows, errors }
}
