import React, { useState, useEffect } from 'react'
import type { SlideTypography, FontFamilyType, FontSizeScale, TextAlignType } from '../../models/Slide'
import { applyStyleToActiveSelection, getActiveRichField } from '../../utils/richTextSelection'
import { ICON_CATALOG } from '../../utils/iconCatalog'
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  ImagePlus,
  Sparkles,
} from 'lucide-react'

export interface FormattingToolbarProps {
  typography?: SlideTypography
  onUpdateTypography: (updated: SlideTypography) => void
  onAddImageElement?: () => void
  onAddIconElement?: (iconName: string) => void
}

const DEFAULT_TYPOGRAPHY: SlideTypography = {
  fontFamily: 'sans',
  titleSize: 'lg',
  contentSize: 'md',
  isBold: true,
  isItalic: false,
  textAlign: 'left',
}

/**
 * Sub-Navbar secundario de formato y elementos (fondo oscuro contrastante).
 * Se ubica debajo del navbar principal y controla:
 * - Tipografía independiente (Título vs Texto) o por selección parcial de texto.
 * - Inserción ilimitada de imágenes e iconos complementarios.
 */
export const FormattingToolbar: React.FC<FormattingToolbarProps> = ({
  typography = DEFAULT_TYPOGRAPHY,
  onUpdateTypography,
  onAddImageElement,
  onAddIconElement,
}) => {
  const current = { ...DEFAULT_TYPOGRAPHY, ...typography }
  const [target, setTarget] = useState<'title' | 'content'>('title')
  const [showIconPicker, setShowIconPicker] = useState(false)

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
    <div className="w-full bg-slate-900 border-b border-slate-800 px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-100 select-none z-20 shadow-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Selector de Bloque Objetivo (Título vs Texto) */}
        <div className="flex items-center gap-0.5 bg-slate-800 rounded-md p-0.5 border border-slate-700">
          <button
            type="button"
            onMouseDown={keepSelection}
            onClick={() => setTarget('title')}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
              target === 'title'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-slate-700'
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
                : 'text-slate-300 hover:text-white hover:bg-slate-700'
            }`}
            title="Aplicar formato al Texto (o selecciona texto específico)"
          >
            Texto
          </button>
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        {/* Selector de Fuente */}
        <div className="flex items-center gap-0.5 bg-slate-800 rounded-md p-0.5 border border-slate-700">
          {(['sans', 'serif', 'mono'] as FontFamilyType[]).map((fam) => (
            <button
              key={fam}
              type="button"
              onMouseDown={keepSelection}
              onClick={() => handleFontFamily(fam)}
              className={`px-2 py-0.5 rounded text-[11px] font-${fam} font-medium capitalize transition-colors ${
                activeFontFamily === fam
                  ? 'bg-slate-100 text-slate-900 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
              title={`Fuente ${fam} (para selección o bloque activo)`}
            >
              {fam}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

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
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
              title={`Tamaño ${sz.toUpperCase()} (para selección o bloque activo)`}
            >
              {sz}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        {/* Negrita e Itálica */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onMouseDown={keepSelection}
            onClick={handleBoldToggle}
            className={`p-1 rounded transition-colors ${
              activeBold
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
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
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Cursiva (selección o bloque activo)"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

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
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                title={item.title}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            )
          })}
        </div>
      </div>

      {/* Inserción libre de imágenes e iconos complementarios */}
      {(onAddImageElement || onAddIconElement) && (
        <div className="flex items-center gap-1.5 relative">
          {onAddImageElement && (
            <button
              type="button"
              onClick={onAddImageElement}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-[11px] transition-colors"
              title="Añadir otra imagen libre a esta diapositiva"
            >
              <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
              <span>+ Imagen</span>
            </button>
          )}

          {onAddIconElement && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowIconPicker(!showIconPicker)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] transition-colors shadow-xs"
                title="Añadir icono complementario a esta diapositiva"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Icono</span>
              </button>

              {showIconPicker && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowIconPicker(false)}
                  />
                  <div className="absolute right-0 top-full mt-1.5 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2.5 z-40 grid grid-cols-4 gap-1.5">
                    {ICON_CATALOG.map((item) => {
                      const IconComp = item.Component
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => {
                            onAddIconElement(item.name)
                            setShowIconPicker(false)
                          }}
                          className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-slate-800/80 hover:bg-indigo-600 text-slate-200 hover:text-white transition-colors"
                          title={item.label}
                        >
                          <IconComp className="w-4 h-4" />
                          <span className="text-[9px] truncate max-w-full">{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
