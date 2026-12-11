import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { EditorView, type EditorViewProps } from '../views/containers/EditorView'
import { createDefaultProject } from '../models/Project'
import { createDefaultSlide } from '../models/Slide'

function renderizarEditor(onDeleteSlide: EditorViewProps['onDeleteSlide']) {
  const proyecto = createDefaultProject('Prueba eliminar')
  const slides = [proyecto.slides[0], { ...createDefaultSlide(1), title: 'Segunda' }]
  const asincrono = async () => {}

  render(
    <EditorView
      project={{ ...proyecto, slides }}
      slides={slides}
      currentIndex={0}
      activeSlide={slides[0]}
      onSelectSlide={() => {}}
      onAddSlide={() => {}}
      onDeleteSlide={onDeleteSlide}
      onUpdateActiveSlide={() => {}}
      onReorderSlides={() => {}}
      onUpdateProjectMeta={() => {}}
      onSaveProject={asincrono}
      onStartPresentation={() => {}}
      onExportHtml={asincrono}
      onExportJson={asincrono}
      onDownloadPdf={asincrono}
      onPrint={() => {}}
      onImportProject={asincrono}
    />,
  )
}

describe('EditorView (Confirmación al eliminar diapositiva)', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('no debe eliminar la diapositiva si el usuario cancela', () => {
    const onDeleteSlide = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderizarEditor(onDeleteSlide)

    fireEvent.click(screen.getAllByTitle('Eliminar')[1])

    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Segunda'))
    expect(onDeleteSlide).not.toHaveBeenCalled()
  })

  it('debe eliminar la diapositiva si el usuario confirma', () => {
    const onDeleteSlide = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderizarEditor(onDeleteSlide)

    fireEvent.click(screen.getAllByTitle('Eliminar')[1])

    expect(onDeleteSlide).toHaveBeenCalledWith(1)
  })
})
