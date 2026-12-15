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
 * Columna izquierda con texto enriquecido y columna derecha donde la imagen
 * puede expandirse libremente hasta los márgenes completos de su mitad.
 */
export const LayoutTextAndImage: React.FC<LayoutProps> = ({
  slide,
  isEditable = false,
  onUpdate,
}) => {
  const styles = getTypographyClasses(slide.typography)

  if (isEditable) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 h-full w-full">
        {/* Columna Izquierda: Textos con formato dinámico */}
        <div className="flex flex-col justify-center space-y-4 p-6 sm:p-10 z-10">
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
            className={`${styles.contentCombined} text-slate-600 leading-relaxed bg-transparent border border-dashed border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-lg p-3 min-h-[8rem] max-h-[50vh] overflow-y-auto transition-colors whitespace-pre-wrap break-words`}
          />
        </div>

        {/* Columna Derecha: Área completa de imagen expandible hasta los márgenes */}
        <div className="relative h-full w-full min-h-[220px] border-l border-dashed border-slate-200/70">
          <InteractiveCanvasImage
            imageConfig={slide.imageConfig}
            fallbackUrl={slide.imageUrl}
            altText={slide.title}
            isEditable={true}
            allowOverflow={true}
            onUpdateImage={(updated) => onUpdate?.(updated)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 h-full w-full">
      <div className="flex flex-col justify-center space-y-4 p-6 sm:p-10">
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

      <div className="relative h-full w-full min-h-[220px]">
        <InteractiveCanvasImage
          imageConfig={slide.imageConfig}
          fallbackUrl={slide.imageUrl}
          altText={slide.title}
          isEditable={false}
          allowOverflow={true}
          onUpdateImage={() => {}}
        />
      </div>
    </div>
  )
}
