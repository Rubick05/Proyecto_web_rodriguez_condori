import { jsPDF } from 'jspdf'
import type { Project } from '../models/Project'
import type { IExporter, ExportResult } from '../models/ports/IExporter'

const TITLE_PT: Record<string, number> = { sm: 16, md: 20, lg: 24, xl: 30 }
const BODY_PT: Record<string, number> = { sm: 10, md: 12, lg: 15, xl: 18 }

/**
 * Adaptador de Infraestructura: Exportador a Archivo PDF Directo
 *
 * Implementa el puerto IExporter (Clean Architecture).
 * Genera un PDF vectorial 16:9 apaisado respetando tipografía independiente,
 * modo imagen completo y elementos complementarios en capas.
 */
export class PdfPresentationExporter implements IExporter {
  readonly formatName = 'Documento PDF'
  readonly extension = 'pdf'

  async export(project: Project): Promise<ExportResult> {
    // Relación de aspecto 16:9 apaisada: 297mm x 167.06mm
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 167.06],
    })

    const slideW = 297
    const slideH = 167.06

    project.slides.forEach((slide, index) => {
      if (index > 0) {
        doc.addPage([slideW, slideH], 'landscape')
      }

      const slideTitle = slide.title || `Diapositiva ${index + 1}`
      const imgUrl = slide.imageConfig?.url || slide.imageUrl || ''
      const imgCaption = slide.imageConfig?.caption || slide.imageCaption || ''

      const typo = slide.typography
      const titleFont =
        typo?.fontFamily === 'serif' ? 'times' : typo?.fontFamily === 'mono' ? 'courier' : 'helvetica'
      const titleStyle = typo?.isItalic
        ? typo.isBold !== false
          ? 'bolditalic'
          : 'italic'
        : typo?.isBold !== false
          ? 'bold'
          : 'normal'

      const cFamily = typo?.contentFontFamily ?? typo?.fontFamily
      const bodyFont = cFamily === 'serif' ? 'times' : cFamily === 'mono' ? 'courier' : 'helvetica'
      const bodyStyle = typo?.contentIsItalic
        ? typo.contentIsBold
          ? 'bolditalic'
          : 'italic'
        : typo?.contentIsBold
          ? 'bold'
          : 'normal'

      const titlePt = TITLE_PT[typo?.titleSize || 'lg'] || 24
      const bodyPt = BODY_PT[typo?.contentSize || 'md'] || 12

      switch (slide.layout) {
        case 'image-only': {
          const xMm = ((slide.imageConfig?.x ?? 10) / 100) * slideW
          const yMm = ((slide.imageConfig?.y ?? 10) / 100) * slideH
          const wMm = Math.min(slideW - Math.max(0, xMm), ((slide.imageConfig?.width ?? 80) / 100) * slideW)
          const hMm = Math.min(slideH - Math.max(0, yMm), Math.max(40, wMm * 0.56))

          doc.setFillColor(241, 245, 249)
          doc.roundedRect(Math.max(0, xMm), Math.max(0, yMm), Math.max(20, wMm), hMm, 3, 3, 'F')
          doc.setDrawColor(203, 213, 225)
          doc.roundedRect(Math.max(0, xMm), Math.max(0, yMm), Math.max(20, wMm), hMm, 3, 3, 'D')

          doc.setFont('helvetica', 'italic')
          doc.setFontSize(10)
          doc.setTextColor(100, 116, 139)
          doc.text(
            imgUrl ? `[Imagen / Video]` : '[Imagen Principal]',
            Math.max(0, xMm) + Math.max(20, wMm) / 2,
            Math.max(0, yMm) + hMm / 2,
            { align: 'center' },
          )

          if (imgCaption) {
            doc.text(
              imgCaption,
              Math.max(0, xMm) + Math.max(20, wMm) / 2,
              Math.min(slideH - 6, Math.max(0, yMm) + hMm + 6),
              { align: 'center' },
            )
          }
          break
        }

        case 'text-and-image': {
          // Columna Izquierda: Texto
          doc.setFont(titleFont, titleStyle)
          doc.setFontSize(Math.min(titlePt, 24))
          doc.setTextColor(15, 23, 42)
          const titleLines = doc.splitTextToSize(slideTitle, 120)
          doc.text(titleLines, 20, 34)

          doc.setFont(bodyFont, bodyStyle)
          doc.setFontSize(bodyPt)
          doc.setTextColor(71, 85, 105)
          const contentLines = doc.splitTextToSize(slide.content || '', 120)
          doc.text(contentLines, 20, 56)

          // Columna Derecha: Ilustración
          const colLeft = 152
          const colW = 130
          const boxX = colLeft + ((slide.imageConfig?.x ?? 10) / 100) * colW
          const boxY = ((slide.imageConfig?.y ?? 15) / 100) * slideH
          const boxW = Math.min(slideW - boxX, ((slide.imageConfig?.width ?? 80) / 100) * colW)
          const boxH = Math.min(slideH - Math.max(8, boxY), Math.max(45, boxW * 0.65))

          doc.setFillColor(241, 245, 249)
          doc.roundedRect(Math.max(colLeft, boxX), Math.max(8, boxY), Math.max(20, boxW), boxH, 3, 3, 'F')
          doc.setDrawColor(203, 213, 225)
          doc.roundedRect(Math.max(colLeft, boxX), Math.max(8, boxY), Math.max(20, boxW), boxH, 3, 3, 'D')

          doc.setFont('helvetica', 'italic')
          doc.setFontSize(9)
          doc.setTextColor(100, 116, 139)
          doc.text(
            imgUrl ? `[Imagen / Video]` : '[Soporte Visual]',
            Math.max(colLeft, boxX) + Math.max(20, boxW) / 2,
            Math.max(8, boxY) + boxH / 2,
            { align: 'center' },
          )

          if (imgCaption) {
            doc.text(
              imgCaption,
              Math.max(colLeft, boxX) + Math.max(20, boxW) / 2,
              Math.min(slideH - 6, Math.max(8, boxY) + boxH + 6),
              { align: 'center' },
            )
          }
          break
        }

        case 'text-only':
        default: {
          doc.setFont(titleFont, titleStyle)
          doc.setFontSize(titlePt)
          doc.setTextColor(15, 23, 42)
          const titleLines = doc.splitTextToSize(slideTitle, 250)
          doc.text(titleLines, 22, 36)

          doc.setFont(bodyFont, bodyStyle)
          doc.setFontSize(bodyPt)
          doc.setTextColor(71, 85, 105)
          const contentLines = doc.splitTextToSize(slide.content || '', 250)
          doc.text(contentLines, 22, 62)
          break
        }
      }

      // Capas complementarias dentro del recuadro del slide
      ;(slide.elements || []).forEach((el) => {
        const elX = (el.x / 100) * slideW
        const elY = (el.y / 100) * slideH
        const elW = (el.width / 100) * slideW
        if (elX + elW < 0 || elX > slideW || elY > slideH) return
        doc.setDrawColor(99, 102, 241)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        doc.setTextColor(79, 70, 229)
        const label = el.type === 'icon' ? `[${el.iconName || 'Icono'}]` : '[Imagen capa]'
        doc.text(label, Math.max(4, elX), Math.max(8, elY + 6))
      })
    })

    const pdfBlob = doc.output('blob')
    const sanitizedFilename = (project.title || 'presentacion')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')

    return {
      filename: `${sanitizedFilename}_${new Date().toISOString().slice(0, 10)}.pdf`,
      mimeType: 'application/pdf',
      content: pdfBlob,
    }
  }
}
