import React from 'react'
import type { Slide } from '../../models/Slide'
import { getTypographyClasses } from '../../utils/typographyStyles'
import { RichTextBlock } from './RichTextBlock'

export interface LayoutProps {
  slide: Slide
  isEditable?: boolean
  onUpdate?: (partial: Partial<Slide>) => void
}

/**
 * Layout 1: Solo Texto (Capa View)
 * Enfoque en tipografía limpia, jerarquía de títulos y contenido narrativo con formato personalizable
 * tanto por bloque independiente como por selección parcial de texto.
 */
export const LayoutTextOnly: React.FC<LayoutProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  const styles = getTypographyClasses(slide.typography)

  if (isEditable) {
    return (
      <div className="flex flex-col h-full justify-center space-y-4 max-w-3xl mx-auto w-full overflow-hidden">
        <RichTextBlock
          field="title"
          slideId={slide.id}
          plainText={slide.title}
          html={slide.titleHtml}
          placeholder="Escribe el título de la diapositiva..."
          isEditable={true}
          onChange={(title, titleHtml) => onUpdate?.({ title, titleHtml })}
          className={`${styles.titleCombined} text-slate-800 tracking-tight bg-transparent border-b-2 border-transparent hover:border-slate-300 focus:border-indigo-600 transition-colors w-full pb-1 min-h-[2.5rem] break-words`}
        />
        <RichTextBlock
          field="content"
          slideId={slide.id}
          plainText={slide.content}
          html={slide.contentHtml}
          placeholder="Ingresa aquí las ideas clave, puntos o texto explicativo..."
          isEditable={true}
          onChange={(content, contentHtml) => onUpdate?.({ content, contentHtml })}
          className={`${styles.contentCombined} text-slate-600 leading-relaxed bg-transparent border border-dashed border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-lg p-3 min-h-[9rem] max-h-[42vh] overflow-y-auto transition-colors whitespace-pre-wrap break-words`}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full justify-center max-w-3xl mx-auto w-full space-y-5 animate-fadeIn">
      <RichTextBlock
        field="title"
        slideId={slide.id}
        plainText={slide.title}
        html={slide.titleHtml}
        isEditable={false}
        className={`${styles.titleCombined} text-slate-900 tracking-tight leading-tight break-words`}
      />
      <RichTextBlock
        field="content"
        slideId={slide.id}
        plainText={slide.content}
        html={slide.contentHtml}
        isEditable={false}
        className={`${styles.contentCombined} text-slate-600 leading-relaxed whitespace-pre-line break-words`}
      />
    </div>
  )
}
