import type { FontFamilyType, FontSizeScale } from '../models/Slide'

const FONT_FAMILY_CSS: Record<FontFamilyType, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
}

const FONT_SIZE_CSS: Record<FontSizeScale, string> = {
  sm: '0.85em',
  md: '1em',
  lg: '1.3em',
  xl: '1.65em',
}

export interface InlineStylePatch {
  fontFamily?: FontFamilyType
  fontSize?: FontSizeScale
  toggleBold?: boolean
  toggleItalic?: boolean
}

/**
 * Si el usuario tiene texto seleccionado dentro de un RichTextBlock (`[data-rich-field]`),
 * envuelve únicamente el fragmento seleccionado en un `<span>` con el estilo elegido
 * y dispara el evento `input` para sincronizar el estado de la diapositiva.
 *
 * @returns `'title' | 'content'` si se aplicó a una selección parcial, o `null` si no había texto seleccionado.
 */
export function applyStyleToActiveSelection(patch: InlineStylePatch): 'title' | 'content' | null {
  if (typeof window === 'undefined') return null
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null
  }

  const range = selection.getRangeAt(0)
  const anchorEl =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as HTMLElement)
      : range.commonAncestorContainer.parentElement

  const fieldRoot = anchorEl?.closest('[data-rich-field]') as HTMLElement | null
  if (!fieldRoot) return null

  const fieldType = fieldRoot.getAttribute('data-rich-field') as 'title' | 'content' | null
  if (!fieldType) return null

  const span = document.createElement('span')
  if (patch.fontFamily) {
    span.style.fontFamily = FONT_FAMILY_CSS[patch.fontFamily]
  }
  if (patch.fontSize) {
    span.style.fontSize = FONT_SIZE_CSS[patch.fontSize]
  }
  if (patch.toggleBold) {
    const parentWeight = anchorEl ? window.getComputedStyle(anchorEl).fontWeight : '400'
    const isCurrentlyBold = Number(parentWeight) >= 600 || parentWeight === 'bold'
    span.style.fontWeight = isCurrentlyBold ? '400' : '700'
  }
  if (patch.toggleItalic) {
    const parentStyle = anchorEl ? window.getComputedStyle(anchorEl).fontStyle : 'normal'
    span.style.fontStyle = parentStyle === 'italic' ? 'normal' : 'italic'
  }

  try {
    const extracted = range.extractContents()
    span.appendChild(extracted)
    range.insertNode(span)

    // Mantener la selección sobre el texto recién formateado
    selection.removeAllRanges()
    const newRange = document.createRange()
    newRange.selectNodeContents(span)
    selection.addRange(newRange)

    // Notificar al componente React que el HTML cambió
    fieldRoot.dispatchEvent(new Event('input', { bubbles: true }))
    return fieldType
  } catch {
    return null
  }
}

/**
 * Detecta qué bloque (`title` o `content`) tiene actualmente el foco o la selección.
 */
export function getActiveRichField(): 'title' | 'content' | null {
  if (typeof document === 'undefined') return null
  const active = document.activeElement as HTMLElement | null
  const fromFocus = active?.closest?.('[data-rich-field]')?.getAttribute('data-rich-field')
  if (fromFocus === 'title' || fromFocus === 'content') return fromFocus

  const sel = window.getSelection()
  if (sel && sel.rangeCount > 0) {
    const node = sel.getRangeAt(0).commonAncestorContainer
    const el = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement
    const fromSel = el?.closest?.('[data-rich-field]')?.getAttribute('data-rich-field')
    if (fromSel === 'title' || fromSel === 'content') return fromSel
  }
  return null
}
