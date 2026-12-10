import type { MediaAsset } from '../MediaAsset'

export interface UploadProgressCallback {
  (percent: number): void
}

/**
 * Puerto del Servicio de Carga y Biblioteca Multimedia (Fotos y Videos)
 */
export interface IMediaUploader {
  uploadFile(file: File, onProgress?: UploadProgressCallback): Promise<MediaAsset>
  listAssets(): Promise<MediaAsset[]>
}
