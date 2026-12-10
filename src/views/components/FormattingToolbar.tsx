import React, { useState, useEffect } from 'react'
import type { SlideTypography, FontFamilyType, FontSizeScale, TextAlignType } from '../../models/Slide'
import { applyStyleToActiveSelection, getActiveRichField } from '../../utils/richTextSelection'
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
} from 'lucide-react'

export interface FormattingToolbarProps {
  typography?: SlideTypography
  onUpdateTypography: (updated: SlideTypography) => void
}

const DEFAULT_TYPOGRAPHY: SlideTypography = {
  fontFamily: 'sans',
  titleSize: 'lg',
  contentSize: 'md',
  isBold: true,
  isItalic: false,
  textAlign: 'left',
}

export const FormattingToolbar: React.FC<FormattingToolbarProps> = ({
  typography = DEFAULT_TYPOGRAPHY,
  onUpdateTypography,
}) => {
  const current = { ...DEFAULT_TYPOGRAPHY, ...typography }
  const [target, setTarget] = useState<'title' | 'content'>('title')

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<'title' | 'content'>).detail
      if (detail === 'title' || detail === 'content') {
        setTarget(detail)
      }
    }
    window.addEventListener('rich-field-focus', handler)
    return () => window.removeEventListener('rich-field-focus', handler)
  }, [])

  const resolveBlockTarget = (): 'title' | 'content' => getActiveRichField() || target

  const activeFontFamily =
    target === 'content'
      ? current.contentFontFamily ?? current.fontFamily
      : current.fontFamily

  const activeSize = target === 'content' ? current.contentSize : current.titleSize
  const activeBold = target === 'content' ? Boolean(current.contentIsBold) : current.isBold
  const activeItalic =
    target === 'content' ? Boolean(current.contentIsItalic) : current.isItalic
  const activeAlign =
    target === 'content' ? current.contentTextAlign ?? current.textAlign : current.textAlign

  const handleFontFamily = (family: FontFamilyType) => {
    const appliedInline = applyStyleToActiveSelection({ fontFamily: family })
    if (appliedInline) return

    const block = resolveBlockTarget()
    if (block === 'content') {
      onUpdateTypography({ ...current, contentFontFamily: family })
    } else {
      onUpdateTypography({ ...current, fontFamily: family })
    }
  }

  const handleSize = (size: FontSizeScale) => {
    const appliedInline = applyStyleToActiveSelection({ fontSize: size })
    if (appliedInline) return

    const block = resolveBlockTarget()
    if (block === 'content') {
      onUpdateTypography({ ...current, contentSize: size })
    } else {
      onUpdateTypography({ ...current, titleSize: size })
    }
  }

  const handleBoldToggle = () => {
    const appliedInline = applyStyleToActiveSelection({ toggleBold: true })
    if (appliedInline) return

    const block = resolveBlockTarget()
    if (block === 'content') {
      onUpdateTypography({ ...current, contentIsBold: !current.contentIsBold })
    } else {
      onUpdateTypography({ ...current, isBold: !current.isBold })
    }
  }

  const handleItalicToggle = () => {
    const appliedInline = applyStyleToActiveSelection({ toggleItalic: true })
    if (appliedInline) return

    const block = resolveBlockTarget()
    if (block === 'content') {
      onUpdateTypography({ ...current, contentIsItalic: !current.contentIsItalic })
    } else {
      onUpdateTypography({ ...current, isItalic: !current.isItalic })
    }
  }

  const handleAlign = (align: TextAlignType) => {
    const block = resolveBlockTarget()
    if (block === 'content') {
      onUpdateTypography({ ...current, contentTextAlign: align })
    } else {
      onUpdateTypography({ ...current, textAlign: align })
    }
  }

  const keepSelection = (e: React.MouseEvent) => e.preventDefault()

  return (
    <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200/90 shadow-sm rounded-lg p-1 text-xs select-none z-10 transition-all">
      {/* Selector de Bloque Objetivo (Título vs Contenido) */}
      <div className="flex items-center gap-0.5 bg-indigo-50/70 rounded-md p-0.5 border border-indigo-100">
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={() => setTarget('title')}
          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
            target === 'title'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-indigo-700 hover:bg-indigo-100'
          }`}
          title="Aplicar formato al Título (o selecciona texto específico)"
        >
          Título
        </button>
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={() => setTarget('content')}
          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
            target === 'content'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-indigo-700 hover:bg-indigo-100'
          }`}
          title="Aplicar formato al Contenido (o selecciona texto específico)"
        >
          Texto
        </button>
      </div>

      <div className="h-4 w-px bg-slate-200 mx-0.5" />

      {/* Selector de Fuente */}
      <div className="flex items-center gap-0.5 bg-slate-100 rounded-md p-0.5 border border-slate-200">
        {(['sans', 'serif', 'mono'] as FontFamilyType[]).map((fam) => (
          <button
            key={fam}
            type="button"
            onMouseDown={keepSelection}
            onClick={() => handleFontFamily(fam)}
            className={`px-2 py-0.5 rounded text-[11px] font-${fam} font-medium capitalize transition-colors ${
              activeFontFamily === fam
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title={`Fuente ${fam} (para selección o bloque activo)`}
          >
            {fam}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-slate-200 mx-0.5" />

      {/* Escala de Tamaño */}
      <div className="flex items-center gap-0.5">
        <Type className="w-3.5 h-3.5 text-slate-400 ml-1 mr-0.5" />
        {(['sm', 'md', 'lg', 'xl'] as FontSizeScale[]).map((sz) => (
          <button
            key={sz}
            type="button"
            onMouseDown={keepSelection}
            onClick={() => handleSize(sz)}
            className={`px-1.5 py-0.5 rounded uppercase text-[10px] font-bold transition-colors ${
              activeSize === sz
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
            title={`Tamaño ${sz.toUpperCase()} (para selección o bloque activo)`}
          >
            {sz}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-slate-200 mx-0.5" />

      {/* Negrita e Itálica */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={handleBoldToggle}
          className={`p-1 rounded transition-colors ${
            activeBold
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
          title="Negrita (selección o bloque activo)"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={keepSelection}
          onClick={handleItalicToggle}
          className={`p-1 rounded transition-colors ${
            activeItalic
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
          title="Cursiva (selección o bloque activo)"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="h-4 w-px bg-slate-200 mx-0.5" />

      {/* Alineación */}
      <div className="flex items-center gap-0.5">
        {(
          [
            { id: 'left', icon: AlignLeft, title: 'Alinear a la izquierda' },
            { id: 'center', icon: AlignCenter, title: 'Centrar texto' },
            { id: 'right', icon: AlignRight, title: 'Alinear a la derecha' },
          ] as { id: TextAlignType; icon: React.FC<{ className?: string }>; title: string }[]
        ).map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onMouseDown={keepSelection}
              onClick={() => handleAlign(item.id)}
              className={`p-1 rounded transition-colors ${
                activeAlign === item.id
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
              title={item.title}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
