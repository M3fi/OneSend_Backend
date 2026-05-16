import { z } from 'zod'

export const CreateCampaignSchema = z.object({
  name: z.string().min(1).max(100),
  scheduledAt: z.string().datetime().optional().nullable(),
})

export type CreateCampaignDTO = z.infer<typeof CreateCampaignSchema>

export const CampaignRowSchema = z.object({
  recipient_email: z.string().email().optional().or(z.literal('')),
  recipient_phone: z.string().optional().or(z.literal('')),
  subject: z.string().max(200).optional().or(z.literal('')),
  body: z.string().min(1, 'El cuerpo es requerido').max(10000),
  attachment_url: z.string().url().optional().or(z.literal('')),
  channel: z.enum(['email', 'sms', 'telegram']),
})

export type CampaignRowDTO = z.infer<typeof CampaignRowSchema>

export interface CampaignResponseDTO {
  id: string
  name: string
  status: string
  scheduledAt: string | null
  totalRows: number
  processedRows: number
  successRows: number
  failedRows: number
  progressPercentage: number
  createdAt: string
}

export interface CsvUploadResponseDTO {
  campaignId: string
  totalRows: number
  validRows: number
  invalidRows: number
  errors: Array<{ row: number; field: string; message: string }>
}
