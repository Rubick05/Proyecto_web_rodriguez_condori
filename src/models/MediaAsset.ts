export type MediaResourceType = 'image' | 'video'

/**
 * Entidad de Dominio: MediaAsset (Foto o Video alojado en Cloudinary y registrado en Neon)
 */
export interface MediaAsset {
  id: string
  publicId: string
  url: string
  resourceType: MediaResourceType
  format?: string
  width?: number
  height?: number
  bytes?: number
  createdAt: string
}
