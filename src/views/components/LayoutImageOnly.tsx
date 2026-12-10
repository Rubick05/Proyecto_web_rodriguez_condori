import React from 'react'
import type { Slide } from '../../models/Slide'
import { InteractiveCanvasImage } from './InteractiveCanvasImage'
import { getTypographyClasses } from '../../utils/typographyStyles'
import { RichTextBlock } from './RichTextBlock'

export interface LayoutProps {
  slide: Slide
  isEditable?: boolean
  onUpdate?: (partial: Partial<Slide>) => void
}

/**
 * Layout 2: Solo Imagen (Capa View)
 * Permite mover y redimensionar la imagen interactivamente dentro del canvas 16:9,
 * además de subir fotos o videos a Cloudinary / PC.
 */
export const LayoutImageOnly: React.FC<LayoutProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  const styles = getTypographyClasses(slide.typography)

  if (isEditable) {
    return (
      <div className="flex flex-col h-full justify-between max-w-5xl mx-auto w-full space-y-2 relative">
        <RichTextBlock
          field="title"
          slideId={slide.id}
          plainText={slide.title}
          html={slide.titleHtml}
          placeholder="Título del gráfico o imagen..."
          isEditable={true}
          onChange={(title, titleHtml) => onUpdate?.({ title, titleHtml })}
          className={`${styles.titleCombined} text-slate-800 leading-snug bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 transition-colors w-full pb-1 shrink-0 break-words`}
        />

        {/* Canvas de Imagen Interactivo con límites estrictos */}
        <div className="relative flex-1 w-full min-h-[300px] max-h-[55vh] bg-slate-50/70 rounded-2xl border-2 border-dashed border-slate-200/80 overflow-hidden shadow-inner flex items-center justify-center">
          <InteractiveCanvasImage
            imageConfig={slide.imageConfig}
            fallbackUrl={slide.imageUrl}
            altText={slide.title}
            isEditable={true}
            onUpdateImage={(updated) => onUpdate?.(updated)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full justify-between max-w-5xl mx-auto w-full space-y-2 relative">
      {(slide.title || slide.titleHtml) && (
        <RichTextBlock
          field="title"
          slideId={slide.id}
          plainText={slide.title}
          html={slide.titleHtml}
          isEditable={false}
          className={`${styles.titleCombined} text-slate-900 tracking-tight leading-snug shrink-0 break-words`}
        />
      )}
      <div className="relative flex-1 w-full min-h-[300px] max-h-[55vh] overflow-hidden rounded-2xl flex items-center justify-center">
        <InteractiveCanvasImage
          imageConfig={slide.imageConfig}
          fallbackUrl={slide.imageUrl}
          altText={slide.title}
          isEditable={false}
          onUpdateImage={() => {}}
        />
      </div>
    </div>
  )
}
