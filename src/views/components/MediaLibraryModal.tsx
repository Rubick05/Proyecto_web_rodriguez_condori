import React, { useEffect, useState } from 'react'
import type { MediaAsset } from '../../models/MediaAsset'
import { CloudinaryMediaUploader } from '../../infrastructure/CloudinaryMediaUploader'
import { Film, Image as ImageIcon, Loader2, X } from 'lucide-react'

export interface MediaLibraryModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectAsset: (asset: MediaAsset) => void
}

export const MediaLibraryModal: React.FC<MediaLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectAsset,
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    const uploader = new CloudinaryMediaUploader()
    uploader
      .listAssets()
      .then(setAssets)
      .finally(() => setLoading(false))
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-800">
              Mi Biblioteca Multimedia (Cloudinary + Neon)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-500 gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando biblioteca desde Neon...
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Aún no has subido fotos o videos a Cloudinary con tu cuenta.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelectAsset(asset)
                    onClose()
                  }}
                  className="group relative aspect-video rounded-xl overflow-hidden border border-slate-200 hover:border-indigo-500 bg-slate-900 text-left shadow-xs transition-all"
                >
                  {asset.resourceType === 'video' ? (
                    <video
                      src={asset.url}
                      muted
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.publicId}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-semibold flex items-center gap-1">
                    {asset.resourceType === 'video' ? (
                      <>
                        <Film className="w-2.5 h-2.5 text-amber-400" /> Video
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-2.5 h-2.5 text-sky-400" /> Foto
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
