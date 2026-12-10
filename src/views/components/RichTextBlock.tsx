import React, { useRef, useEffect } from 'react'
import { sanitizeInlineHtml } from '../../utils/typographyStyles'

export interface RichTextBlockProps {
  field: 'title' | 'content'
  slideId: string
  plainText: string
  html?: string
  placeholder?: string
  className?: string
  isEditable?: boolean
  onChange?: (plainText: string, html: string) => void
  onFocusField?: (field: 'title' | 'content') => void
}

function escapeToHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
}

/**
 * Bloque de texto enriquecido (Título o Contenido):
 * - En modo edición permite seleccionar fragmentos de texto específicos para aplicarles
 *   fuente, tamaño, negrita o cursiva de forma independiente.
 * - En modo presentación renderiza el HTML inline sanitizado.
 */
export const RichTextBlock: React.FC<RichTextBlockProps> = ({
  field,
  slideId,
  plainText,
  html,
  placeholder = '',
  className = '',
  isEditable = false,
  onChange,
  onFocusField,
}) => {
  const editorRef = useRef<HTMLDivElement>(null)
  const isFocusedRef = useRef(false)
  const lastSlideIdRef = useRef(slideId)

  const resolvedHtml = sanitizeInlineHtml(html || escapeToHtml(plainText || ''))

  useEffect(() => {
    const el = editorRef.current
    if (!el) return
    const slideChanged = lastSlideIdRef.current !== slideId
    lastSlideIdRef.current = slideId

    if (slideChanged || !isFocusedRef.current) {
      if (el.innerHTML !== resolvedHtml) {
        el.innerHTML = resolvedHtml
      }
    }
  }, [slideId, resolvedHtml])

  if (!isEditable) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: resolvedHtml }}
      />
    )
  }

  const handleInput = () => {
    const el = editorRef.current
    if (!el || !onChange) return
    const cleanText = el.innerText.replace(/\r\n/g, '\n')
    const cleanHtml = sanitizeInlineHtml(el.innerHTML)
    onChange(cleanText, cleanHtml)
  }

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      data-rich-field={field}
      data-placeholder={placeholder}
      onFocus={() => {
        isFocusedRef.current = true
        onFocusField?.(field)
        window.dispatchEvent(new CustomEvent('rich-field-focus', { detail: field }))
      }}
      onBlur={() => {
        isFocusedRef.current = false
        handleInput()
      }}
      onInput={handleInput}
      className={`${className} outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none`}
    />
  )
}
