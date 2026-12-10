import type { MediaAsset } from '../models/MediaAsset'
import type { IMediaUploader, UploadProgressCallback } from '../models/ports/IMediaUploader'

interface SignResponse {
  timestamp: number
  signature: string
  folder: string
  apiKey: string
  cloudName: string
  error?: string
}

interface CloudinaryUploadResult {
  public_id: string
  secure_url: string
  resource_type: 'image' | 'video'
  format?: string
  width?: number
  height?: number
  bytes?: number
}

/**
 * Adaptador de Infraestructura: Subida directa de Fotos y Videos a Cloudinary
 * usando firma segura del backend (/api/media/sign) y registro en Neon (/api/media).
 */
export class CloudinaryMediaUploader implements IMediaUploader {
  async uploadFile(file: File, onProgress?: UploadProgressCallback): Promise<MediaAsset> {
    // 1. Solicitar firma segura al backend
    const signRes = await fetch('/api/media/sign', {
      method: 'POST',
      credentials: 'include',
    })
    const signData = (await signRes.json()) as SignResponse
    if (!signRes.ok) {
      throw new Error(signData.error || 'Inicia sesión con Google para subir archivos a la nube')
    }

    // 2. Subir archivo directamente a Cloudinary con progreso real
    const uploaded = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('api_key', signData.apiKey)
      formData.append('timestamp', String(signData.timestamp))
      formData.append('signature', signData.signature)
      formData.append('folder', signData.folder)

      const xhr = new XMLHttpRequest()
      xhr.open('POST', `https://api.cloudinary.com/v1_1/${signData.cloudName}/auto/upload`)

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100))
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText) as CloudinaryUploadResult)
        } else {
          reject(new Error(`Error al subir archivo a Cloudinary (${xhr.status})`))
        }
      }

      xhr.onerror = () => reject(new Error('Error de red al subir archivo a Cloudinary'))
      xhr.send(formData)
    })

    // 3. Registrar el asset en Neon PostgreSQL
    const saveRes = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        publicId: uploaded.public_id,
        url: uploaded.secure_url,
        resourceType: uploaded.resource_type === 'video' ? 'video' : 'image',
        format: uploaded.format,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
      }),
    })

    const saved = (await saveRes.json()) as { asset?: MediaAsset; error?: string }
    if (!saveRes.ok || !saved.asset) {
      // Aunque falle el registro secundario, devolvemos la URL válida de Cloudinary
      return {
        id: uploaded.public_id,
        publicId: uploaded.public_id,
        url: uploaded.secure_url,
        resourceType: uploaded.resource_type === 'video' ? 'video' : 'image',
        format: uploaded.format,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
        createdAt: new Date().toISOString(),
      }
    }
    return saved.asset
  }

  async listAssets(): Promise<MediaAsset[]> {
    const res = await fetch('/api/media', { credentials: 'include' })
    if (!res.ok) return []
    const data = (await res.json()) as { assets?: MediaAsset[] }
    return data.assets ?? []
  }
}
