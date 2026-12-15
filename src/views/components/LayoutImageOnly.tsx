import React from 'react'
import type { Slide } from '../../models/Slide'
import { InteractiveCanvasImage } from './InteractiveCanvasImage'

export interface LayoutProps {
  slide: Slide
  isEditable?: boolean
  onUpdate?: (partial: Partial<Slide>) => void
}

/**
 * Layout 2: Solo Imagen (Capa View)
 * Ocupa el 100% del slide 16:9 sin título ni marcos forzados, permitiendo
 * mover y redimensionar la imagen libremente a gusto (incluso rebasando bordes en edición).
 */
export const LayoutImageOnly: React.FC<LayoutProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  return (
    <div className="relative w-full h-full">
      <InteractiveCanvasImage
        imageConfig={slide.imageConfig}
        fallbackUrl={slide.imageUrl}
        altText={slide.title}
        isEditable={isEditable}
        allowOverflow={true}
        onUpdateImage={(updated) => onUpdate?.(updated)}
      />
    </div>
  )
}
