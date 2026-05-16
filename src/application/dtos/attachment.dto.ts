import { z } from 'zod'

export const UploadAttachmentSchema = z.object({
  folder: z.string().default('bulk-send'),
})

export type UploadAttachmentDTO = z.infer<typeof UploadAttachmentSchema>

export interface AttachmentUploadResponseDTO {
  url: string
  publicId: string
  format: string
  bytes: number
  uploadedAt: string
}
