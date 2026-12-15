import React from 'react'
import type { Slide, SlideCanvasElement } from '../../models/Slide'
import { LayoutTextOnly } from './LayoutTextOnly'
import { LayoutImageOnly } from './LayoutImageOnly'
import { LayoutTextAndImage } from './LayoutTextAndImage'
import { InteractiveCanvasElement } from './InteractiveCanvasElement'

export interface SlideRendererProps {
  slide: Slide
  isEditable?: boolean
  onUpdate?: (partial: Partial<Slide>) => void
  projectTitle?: string
  author?: string
  currentSlideIndex: number
  totalSlides: number
  aspectRatio?: '16:9' | '4:3' | 'free'
}

/**
 * SlideRenderer (Capa View)
 *
 * Renderiza el lienzo limpio 16:9 sin encabezados ni pies de página forzados:
 * - En Modo Edición (`isEditable`): usa `overflow-visible` para permitir arrastrar/redimensionar
 *   imágenes e iconos incluso fuera del recuadro del slide.
 * - En Modo Presentación (`!isEditable`): usa `overflow-hidden` para recortar todo lo que quede
 *   fuera del recuadro del slide.
 */
export const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  const renderLayout = () => {
    switch (slide.layout) {
      case 'image-only':
        return <LayoutImageOnly slide={slide} isEditable={isEditable} onUpdate={onUpdate} />
      case 'text-and-image':
        return <LayoutTextAndImage slide={slide} isEditable={isEditable} onUpdate={onUpdate} />
      case 'text-only':
      default:
        return <LayoutTextOnly slide={slide} isEditable={isEditable} onUpdate={onUpdate} />
    }
  }

  const handleUpdateElement = (updated: SlideCanvasElement) => {
    if (!onUpdate) return
    const next = (slide.elements || []).map((el) => (el.id === updated.id ? updated : el))
    onUpdate({ elements: next })
  }

  const handleDeleteElement = (id: string) => {
    if (!onUpdate) return
    const next = (slide.elements || []).filter((el) => el.id !== id)
    onUpdate({ elements: next })
  }

  return (
    <div
      data-slide-canvas="true"
      className={`relative w-full h-full bg-white rounded-2xl shadow-xl flex flex-col transition-all duration-300 ${
        isEditable
          ? 'overflow-visible border-2 border-indigo-300/70 ring-4 ring-slate-200/40'
          : 'overflow-hidden border border-slate-200/80'
      }`}
    >
      {/* Contenido del Layout principal */}
      <div className="relative w-full h-full flex-1">
        {renderLayout()}
      </div>

      {/* Capa de elementos complementarios libres (múltiples imágenes e iconos) */}
      {(slide.elements || []).map((el) => (
        <InteractiveCanvasElement
          key={el.id}
          element={el}
          isEditable={isEditable}
          onUpdate={handleUpdateElement}
          onDelete={handleDeleteElement}
        />
      ))}
    </div>
  )
}
