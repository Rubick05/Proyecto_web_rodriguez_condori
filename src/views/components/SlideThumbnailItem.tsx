import React, { useRef, useState, useEffect } from 'react'
import type { Slide } from '../../models/Slide'
import { SlideRenderer } from './SlideRenderer'
import { ChevronUp, ChevronDown, Trash2 } from 'lucide-react'

export interface SlideThumbnailItemProps {
  slide: Slide
  index: number
  totalSlides: number
  isActive: boolean
  onSelect: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
}

const VIRTUAL_SLIDE_WIDTH = 960
const VIRTUAL_SLIDE_HEIGHT = 540

/**
 * Miniatura visual 16:9 en tiempo real para ubicar las diapositivas por su diseño real.
 */
export const SlideThumbnailItem: React.FC<SlideThumbnailItemProps> = React.memo(
  ({
    slide,
    index,
    totalSlides,
    isActive,
    onSelect,
    onMoveUp,
    onMoveDown,
    onDelete,
  }) => {
    const boxRef = useRef<HTMLDivElement>(null)
    const [scale, setScale] = useState(0.22)

    useEffect(() => {
      const el = boxRef.current
      if (!el) return
      const updateScale = () => {
        if (el.clientWidth > 0) {
          setScale(el.clientWidth / VIRTUAL_SLIDE_WIDTH)
        }
      }
      updateScale()
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(updateScale)
        observer.observe(el)
        return () => observer.disconnect()
      }
    }, [])

    return (
      <div
        onClick={onSelect}
        className={`group relative rounded-xl cursor-pointer transition-all p-1.5 border ${
          isActive
            ? 'bg-indigo-50/80 border-indigo-500 shadow-sm ring-2 ring-indigo-500/20'
            : 'bg-white/80 hover:bg-white border-slate-200 hover:border-slate-300'
        }`}
      >
        {/* Vista previa visual real 16:9 escalada */}
        <div
          ref={boxRef}
          className="relative w-full aspect-[16/9] rounded-lg overflow-hidden bg-white border border-slate-200/80 shadow-xs"
        >
          <div
            className="origin-top-left pointer-events-none select-none"
            style={{
              width: `${VIRTUAL_SLIDE_WIDTH}px`,
              height: `${VIRTUAL_SLIDE_HEIGHT}px`,
              transform: `scale(${scale})`,
            }}
          >
            <SlideRenderer
              slide={slide}
              isEditable={false}
              currentSlideIndex={index}
              totalSlides={totalSlides}
            />
          </div>

          {/* Indicador discreto de orden en esquina */}
          <span
            className={`absolute bottom-1 left-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shadow-xs ${
              isActive
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900/75 text-white'
            }`}
          >
            {index + 1}
          </span>

          {/* Acciones flotantes de reordenar / eliminar */}
          <div className="absolute top-1 right-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 flex items-center gap-0.5 bg-slate-900/80 backdrop-blur-xs rounded-md p-0.5 transition-opacity">
            <button
              type="button"
              disabled={index === 0}
              onClick={(e) => {
                e.stopPropagation()
                onMoveUp()
              }}
              className="p-0.5 text-slate-200 hover:text-white disabled:opacity-30"
              title="Subir"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={index === totalSlides - 1}
              onClick={(e) => {
                e.stopPropagation()
                onMoveDown()
              }}
              className="p-0.5 text-slate-200 hover:text-white disabled:opacity-30"
              title="Bajar"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={totalSlides <= 1}
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="p-0.5 text-slate-200 hover:text-rose-400 disabled:opacity-30"
              title="Eliminar"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    )
  },
)
