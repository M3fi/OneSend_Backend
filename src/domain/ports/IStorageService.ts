export interface UploadResult {
  url: string
  publicId: string
  format: string
  bytes: number
}

export interface IStorageService {
  uploadFromBuffer(
    buffer: Buffer,
    filename: string,
    folder: string
  ): Promise<UploadResult>

  uploadFromUrl(
    url: string,
    folder: string
  ): Promise<UploadResult>

  deleteByPublicId(publicId: string): Promise<void>
}
