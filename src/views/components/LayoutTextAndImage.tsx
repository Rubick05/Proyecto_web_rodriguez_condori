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
 * Layout 3: Texto e Imagen combinados (Capa View)
 * Diseño a dos columnas equilibrado con formato independiente por bloque/selección y multimedia interactiva.
 */
export const LayoutTextAndImage: React.FC<LayoutProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  const styles = getTypographyClasses(slide.typography)

  if (isEditable) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full items-center max-w-5xl mx-auto w-full">
        {/* Columna Izquierda: Textos con formato dinámico */}
        <div className="flex flex-col space-y-4">
          <RichTextBlock
            field="title"
            slideId={slide.id}
            plainText={slide.title}
            html={slide.titleHtml}
            placeholder="Título de la diapositiva..."
            isEditable={true}
            onChange={(title, titleHtml) => onUpdate?.({ title, titleHtml })}
            className={`${styles.titleCombined} text-slate-800 leading-tight bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 transition-colors w-full pb-1 break-words`}
          />
          <RichTextBlock
            field="content"
            slideId={slide.id}
            plainText={slide.content}
            html={slide.contentHtml}
            placeholder="Puntos clave, explicación o viñetas..."
            isEditable={true}
            onChange={(content, contentHtml) => onUpdate?.({ content, contentHtml })}
            className={`${styles.contentCombined} text-slate-600 leading-relaxed bg-transparent border border-dashed border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-lg p-3 min-h-[7rem] max-h-[38vh] overflow-y-auto transition-colors whitespace-pre-wrap break-words`}
          />
        </div>

        {/* Columna Derecha: Canvas de Imagen */}
        <div className="relative h-64 sm:h-72 w-full rounded-2xl bg-slate-50/70 border-2 border-dashed border-slate-200/80 overflow-hidden shadow-inner flex items-center justify-center">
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full items-center max-w-5xl mx-auto w-full">
      <div className="flex flex-col space-y-4">
        <RichTextBlock
          field="title"
          slideId={slide.id}
          plainText={slide.title}
          html={slide.titleHtml}
          isEditable={false}
          className={`${styles.titleCombined} text-slate-900 tracking-tight leading-snug break-words`}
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

      <div className="relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden flex items-center justify-center">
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
