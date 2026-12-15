import React, { useRef, useState } from 'react'
import type { SlideCanvasElement } from '../../models/Slide'
import type { MediaAsset } from '../../models/MediaAsset'
import { CloudinaryMediaUploader } from '../../infrastructure/CloudinaryMediaUploader'
import { MediaLibraryModal } from './MediaLibraryModal'
import { ICON_COLORS, getIconComponent } from '../../utils/iconCatalog'
import { clampFreeSize } from '../../utils/canvasMath'
import {
  Upload,
  Link as LinkIcon,
  Maximize2,
  Trash2,
  FolderHeart,
  Loader2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'

export interface InteractiveCanvasElementProps {
  element: SlideCanvasElement
  isEditable?: boolean
  onUpdate: (updated: SlideCanvasElement) => void
  onDelete: (id: string) => void
}

export const InteractiveCanvasElement: React.FC<InteractiveCanvasElementProps> = ({
  element,
  isEditable = false,
  onUpdate,
  onDelete,
}) => {
  const boxRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [showLibrary, setShowLibrary] = useState(false)
  const [tempUrl, setTempUrl] = useState('')
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const dragStartRef = useRef({ startX: 0, startY: 0, initialX: element.x, initialY: element.y })
  const resizeStartRef = useRef({ startClientX: 0, initialWidth: element.width })

  const handlePointerDownDrag = (e: React.PointerEvent) => {
    if (!isEditable) return
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: element.x,
      initialY: element.y,
    }
    setIsDragging(true)
  }

  const handlePointerMoveDrag = (e: React.PointerEvent) => {
    if (!isDragging || !isEditable) return
    const slideRoot = boxRef.current?.closest('[data-slide-canvas]') as HTMLElement | null
    if (!slideRoot) return
    const rect = slideRoot.getBoundingClientRect()
    const dx = ((e.clientX - dragStartRef.current.startX) / rect.width) * 100
    const dy = ((e.clientY - dragStartRef.current.startY) / rect.height) * 100

    onUpdate({
      ...element,
      x: Math.round((dragStartRef.current.initialX + dx) * 10) / 10,
      y: Math.round((dragStartRef.current.initialY + dy) * 10) / 10,
    })
  }

  const handlePointerUpDrag = (e: React.PointerEvent) => {
    if (!isDragging) return
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {}
    setIsDragging(false)
  }

  const handlePointerDownResize = (e: React.PointerEvent) => {
    if (!isEditable) return
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    resizeStartRef.current = {
      startClientX: e.clientX,
      initialWidth: element.width,
    }
    setIsResizing(true)
  }

  const handlePointerMoveResize = (e: React.PointerEvent) => {
    if (!isResizing || !isEditable) return
    const slideRoot = boxRef.current?.closest('[data-slide-canvas]') as HTMLElement | null
    if (!slideRoot) return
    const rect = slideRoot.getBoundingClientRect()
    const dw = ((e.clientX - resizeStartRef.current.startClientX) / rect.width) * 100

    onUpdate({
      ...element,
      width: Math.round(clampFreeSize(resizeStartRef.current.initialWidth + dw, 4, 220) * 10) / 10,
    })
  }

  const handlePointerUpResize = (e: React.PointerEvent) => {
    if (!isResizing) return
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {}
    setIsResizing(false)
  }

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      setUploadProgress(10)
      const uploader = new CloudinaryMediaUploader()
      const asset = await uploader.uploadFile(file, (pct) => setUploadProgress(pct))
      onUpdate({
        ...element,
        url: asset.url,
        mediaType: asset.resourceType,
      })
      setUploadProgress(null)
      return
    } catch {
      setUploadProgress(null)
    }

    if (!file.type.startsWith('video/')) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string
        onUpdate({ ...element, url: base64, mediaType: 'image' })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSelectAsset = (asset: MediaAsset) => {
    onUpdate({
      ...element,
      url: asset.url,
      mediaType: asset.resourceType,
    })
  }

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = tempUrl.trim()
    if (!clean) return
    const isVideo = /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(clean) || clean.includes('/video/upload/')
    onUpdate({ ...element, url: clean, mediaType: isVideo ? 'video' : 'image' })
    setShowUrlInput(false)
    setTempUrl('')
  }

  const zIndex = element.zIndex ?? 25
  const IconComp = getIconComponent(element.iconName)

  if (!isEditable) {
    return (
      <div
        className="absolute pointer-events-none"
        style={{
          left: `${element.x}%`,
          top: `${element.y}%`,
          width: `${element.width}%`,
          zIndex,
        }}
      >
        {element.type === 'icon' ? (
          <IconComp
            className="w-full h-auto"
            style={{ color: element.color || '#4f46e5' }}
          />
        ) : element.mediaType === 'video' ? (
          <video
            src={element.url}
            controls
            playsInline
            className="w-full h-auto rounded-lg shadow-lg pointer-events-auto"
          />
        ) : (
          <img
            src={element.url}
            alt="Elemento visual"
            className="w-full h-auto rounded-lg shadow-lg object-contain"
          />
        )}
      </div>
    )
  }

  return (
    <>
      {element.type === 'image' && (
        <>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*,video/*"
            onChange={handleLocalFileChange}
            className="hidden"
          />
          <MediaLibraryModal
            isOpen={showLibrary}
            onClose={() => setShowLibrary(false)}
            onSelectAsset={handleSelectAsset}
          />
        </>
      )}

      <div
        ref={boxRef}
        onPointerDown={handlePointerDownDrag}
        onPointerMove={handlePointerMoveDrag}
        onPointerUp={handlePointerUpDrag}
        className={`absolute group select-none ${
          isDragging
            ? 'cursor-grabbing ring-2 ring-indigo-500'
            : 'cursor-grab hover:ring-2 hover:ring-indigo-400/70'
        } rounded-lg`}
        style={{
          left: `${element.x}%`,
          top: `${element.y}%`,
          width: `${element.width}%`,
          zIndex: isDragging ? 50 : zIndex,
          touchAction: 'none',
        }}
      >
        {element.type === 'icon' ? (
          <div className="w-full flex items-center justify-center p-1">
            <IconComp
              className="w-full h-auto drop-shadow-sm pointer-events-none"
              style={{ color: element.color || '#4f46e5' }}
            />
          </div>
        ) : (
          <div className="relative w-full rounded-lg overflow-hidden shadow-md bg-slate-900/90">
            {element.mediaType === 'video' ? (
              <video
                src={element.url}
                controls
                playsInline
                className="w-full h-auto object-contain"
                onPointerDown={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={element.url}
                alt="Elemento complementario"
                className="w-full h-auto object-contain pointer-events-none"
              />
            )}
            {uploadProgress !== null && (
              <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
              </div>
            )}
          </div>
        )}

        {/* Controles flotantes del elemento */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-9 right-0 flex items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-lg border border-slate-700 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50"
        >
          {element.type === 'icon' && (
            <div className="flex items-center gap-0.5 pr-1 border-r border-slate-700">
              {ICON_COLORS.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdate({ ...element, color: c })}
                  className="w-3.5 h-3.5 rounded-full border border-white/50 hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                  title="Cambiar color"
                />
              ))}
            </div>
          )}

          {element.type === 'image' && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800"
                title="Subir foto/video"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowLibrary(true)}
                className="p-1 rounded text-slate-300 hover:text-amber-300 hover:bg-slate-800"
                title="Elegir de Mi Biblioteca"
              >
                <FolderHeart className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800"
                title="Pegar URL"
              >
                <LinkIcon className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onUpdate({ ...element, zIndex: zIndex + 1 })}
            className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800"
            title="Traer al frente"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ ...element, zIndex: Math.max(1, zIndex - 1) })}
            className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-800"
            title="Enviar atrás"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(element.id)}
            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800"
            title="Eliminar elemento"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Input URL rápido */}
        {showUrlInput && (
          <form
            onSubmit={handleUrlSubmit}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-2 left-0 w-56 flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-lg shadow-xl z-50 text-xs"
          >
            <input
              type="text"
              value={tempUrl}
              onChange={(e) => setTempUrl(e.target.value)}
              placeholder="URL de imagen..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="px-2 py-1 bg-indigo-600 text-white rounded font-semibold"
            >
              OK
            </button>
          </form>
        )}

        {/* Tirador de redimensionamiento libre */}
        <div
          onPointerDown={handlePointerDownResize}
          onPointerMove={handlePointerMoveResize}
          onPointerUp={handlePointerUpResize}
          className="absolute -bottom-2 -right-2 w-4 h-4 bg-indigo-600 hover:bg-indigo-700 border-2 border-white rounded-full cursor-nwse-resize flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition-opacity z-40"
          style={{ touchAction: 'none' }}
          title="Arrastra para redimensionar libremente"
        >
          <Maximize2 className="w-2 h-2 text-white" />
        </div>
      </div>
    </>
  )
}
