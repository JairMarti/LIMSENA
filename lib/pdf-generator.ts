// PDF Report Generator for Laboratory Analysis Results
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

export interface SampleData {
  sample_code: string
  product_name: string
  batch_number?: string
  reception_date: string
  collection_date?: string
  status: string
  priority: string
  notes?: string
  client?: {
    name: string
    company?: string
    email?: string
    phone?: string
    address?: string
  }
  product_type?: {
    name: string
    category: string
  }
}

export interface AnalysisResultData {
  analysis_name: string
  analysis_code: string
  category: string
  value: number | null
  text_value?: string
  unit?: string
  min_value?: number
  max_value?: number
  is_compliant: boolean
  reference_method?: string
  analyst?: string
  completed_at?: string
  verified_by?: string
  verified_at?: string
  observations?: string
}

export interface ReportData {
  sample: SampleData
  results: AnalysisResultData[]
  report_number: string
  generated_at: string
  generated_by: string
  laboratory_name?: string
  laboratory_address?: string
  laboratory_phone?: string
}

/**
 * Generates a PDF report for laboratory analysis results
 */
export function generateAnalysisReport(data: ReportData): jsPDF {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 15
  let yPos = margin

  // Helper functions
  const addText = (text: string, x: number, y: number, options: { fontSize?: number; fontStyle?: "normal" | "bold" | "italic"; align?: "left" | "center" | "right"; color?: [number, number, number] } = {}) => {
    const { fontSize = 10, fontStyle = "normal", align = "left", color = [0, 0, 0] } = options
    doc.setFontSize(fontSize)
    doc.setFont("helvetica", fontStyle)
    doc.setTextColor(...color)
    doc.text(text, x, y, { align })
  }

  const drawLine = (y: number, color: [number, number, number] = [200, 200, 200]) => {
    doc.setDrawColor(...color)
    doc.setLineWidth(0.5)
    doc.line(margin, y, pageWidth - margin, y)
  }

  // Header with laboratory info
  doc.setFillColor(20, 83, 45) // Dark green
  doc.rect(0, 0, pageWidth, 35, "F")

  addText(data.laboratory_name || "AgroLab LIMS", pageWidth / 2, 15, { 
    fontSize: 18, 
    fontStyle: "bold", 
    align: "center",
    color: [255, 255, 255]
  })
  addText("Laboratorio de Calidad Agroindustrial", pageWidth / 2, 23, { 
    fontSize: 10, 
    align: "center",
    color: [200, 230, 200]
  })
  addText(data.laboratory_address || "Sistema de Gestión de Laboratorio", pageWidth / 2, 30, { 
    fontSize: 8, 
    align: "center",
    color: [180, 210, 180]
  })

  yPos = 45

  // Report title and number
  doc.setFillColor(245, 245, 245)
  doc.rect(margin, yPos - 5, pageWidth - 2 * margin, 15, "F")
  
  addText("INFORME DE RESULTADOS DE ANÁLISIS", pageWidth / 2, yPos + 3, { 
    fontSize: 14, 
    fontStyle: "bold", 
    align: "center",
    color: [20, 83, 45]
  })

  yPos += 18

  // Report metadata
  addText(`No. Informe: ${data.report_number}`, margin, yPos, { fontSize: 10, fontStyle: "bold" })
  addText(`Fecha: ${new Date(data.generated_at).toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" })}`, pageWidth - margin, yPos, { fontSize: 10, align: "right" })

  yPos += 12

  // Sample Information Section
  drawLine(yPos)
  yPos += 8
  addText("INFORMACIÓN DE LA MUESTRA", margin, yPos, { fontSize: 11, fontStyle: "bold", color: [20, 83, 45] })
  yPos += 8

  // Two column layout for sample info
  const col1X = margin
  const col2X = pageWidth / 2 + 10
  const labelWidth = 45

  const addLabelValue = (label: string, value: string, x: number, y: number) => {
    addText(`${label}:`, x, y, { fontSize: 9, fontStyle: "bold" })
    addText(value || "N/A", x + labelWidth, y, { fontSize: 9 })
  }

  addLabelValue("Código Muestra", data.sample.sample_code, col1X, yPos)
  addLabelValue("Fecha Recepción", new Date(data.sample.reception_date).toLocaleDateString("es-CO"), col2X, yPos)
  yPos += 6

  addLabelValue("Producto", data.sample.product_name, col1X, yPos)
  addLabelValue("Tipo Producto", data.sample.product_type?.name || "N/A", col2X, yPos)
  yPos += 6

  addLabelValue("No. Lote", data.sample.batch_number || "N/A", col1X, yPos)
  addLabelValue("Categoría", data.sample.product_type?.category || "N/A", col2X, yPos)
  yPos += 6

  if (data.sample.collection_date) {
    addLabelValue("Fecha Toma", new Date(data.sample.collection_date).toLocaleDateString("es-CO"), col1X, yPos)
    yPos += 6
  }

  yPos += 4

  // Client Information
  if (data.sample.client) {
    drawLine(yPos)
    yPos += 8
    addText("INFORMACIÓN DEL CLIENTE", margin, yPos, { fontSize: 11, fontStyle: "bold", color: [20, 83, 45] })
    yPos += 8

    addLabelValue("Cliente", data.sample.client.name, col1X, yPos)
    addLabelValue("Empresa", data.sample.client.company || "N/A", col2X, yPos)
    yPos += 6

    if (data.sample.client.email || data.sample.client.phone) {
      addLabelValue("Email", data.sample.client.email || "N/A", col1X, yPos)
      addLabelValue("Teléfono", data.sample.client.phone || "N/A", col2X, yPos)
      yPos += 6
    }

    yPos += 4
  }

  // Results Table
  drawLine(yPos)
  yPos += 8
  addText("RESULTADOS DE ANÁLISIS", margin, yPos, { fontSize: 11, fontStyle: "bold", color: [20, 83, 45] })
  yPos += 6

  // Group results by category
  const groupedResults: Record<string, AnalysisResultData[]> = {}
  data.results.forEach((result) => {
    if (!groupedResults[result.category]) {
      groupedResults[result.category] = []
    }
    groupedResults[result.category].push(result)
  })

  // Create table data
  const tableBody: (string | { content: string; styles: { textColor: number[]; fontStyle: string } })[][] = []

  Object.entries(groupedResults).forEach(([category, results]) => {
    // Category header row
    tableBody.push([
      { content: category.toUpperCase(), styles: { textColor: [255, 255, 255], fontStyle: "bold" } },
      { content: "", styles: { textColor: [255, 255, 255], fontStyle: "bold" } },
      { content: "", styles: { textColor: [255, 255, 255], fontStyle: "bold" } },
      { content: "", styles: { textColor: [255, 255, 255], fontStyle: "bold" } },
      { content: "", styles: { textColor: [255, 255, 255], fontStyle: "bold" } },
    ])

    results.forEach((result) => {
      const resultValue = result.value !== null 
        ? `${result.value.toFixed(result.unit === "UFC/g" || result.unit === "NMP/g" ? 0 : 2)} ${result.unit || ""}`
        : result.text_value || "N/A"
      
      const referenceRange = result.min_value !== null && result.max_value !== null
        ? `${result.min_value} - ${result.max_value} ${result.unit || ""}`
        : "N/A"

      const compliance = result.is_compliant ? "CUMPLE" : "NO CUMPLE"
      const complianceColor = result.is_compliant ? [20, 120, 60] : [180, 30, 30]

      tableBody.push([
        `${result.analysis_name}\n(${result.analysis_code})`,
        result.reference_method || "N/A",
        resultValue,
        referenceRange,
        { content: compliance, styles: { textColor: complianceColor, fontStyle: "bold" } },
      ])
    })
  })

  autoTable(doc, {
    startY: yPos,
    head: [["Análisis", "Método", "Resultado", "Rango Ref.", "Cumplimiento"]],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [20, 83, 45],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { cellWidth: 35 },
      2: { cellWidth: 35 },
      3: { cellWidth: 35 },
      4: { cellWidth: 25, halign: "center" },
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
    didParseCell: function (data) {
      // Style category rows
      if (data.row.raw && Array.isArray(data.row.raw) && data.row.raw[0]?.styles?.fontStyle === "bold") {
        data.cell.styles.fillColor = [20, 83, 45]
        data.cell.styles.textColor = [255, 255, 255]
        data.cell.styles.fontStyle = "bold"
      }
    },
    margin: { left: margin, right: margin },
  })

  // Get final Y position after table
  yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // Check if we need a new page for footer
  if (yPos > pageHeight - 50) {
    doc.addPage()
    yPos = margin
  }

  // Observations section
  if (data.sample.notes || data.results.some(r => r.observations)) {
    drawLine(yPos)
    yPos += 8
    addText("OBSERVACIONES", margin, yPos, { fontSize: 11, fontStyle: "bold", color: [20, 83, 45] })
    yPos += 6

    if (data.sample.notes) {
      addText(`Muestra: ${data.sample.notes}`, margin, yPos, { fontSize: 9 })
      yPos += 5
    }

    data.results.forEach((result) => {
      if (result.observations) {
        addText(`${result.analysis_code}: ${result.observations}`, margin, yPos, { fontSize: 9 })
        yPos += 5
      }
    })

    yPos += 4
  }

  // Signatures section
  drawLine(yPos)
  yPos += 15

  const signatureWidth = (pageWidth - 3 * margin) / 2

  // Analyst signature
  doc.setDrawColor(100, 100, 100)
  doc.line(margin, yPos + 15, margin + signatureWidth - 10, yPos + 15)
  addText("Analista Responsable", margin + (signatureWidth - 10) / 2, yPos + 22, { fontSize: 9, align: "center" })
  
  const analysts = [...new Set(data.results.map(r => r.analyst).filter(Boolean))]
  if (analysts.length > 0) {
    addText(analysts.join(", "), margin + (signatureWidth - 10) / 2, yPos + 28, { fontSize: 8, align: "center" })
  }

  // Supervisor signature
  doc.line(pageWidth - margin - signatureWidth + 10, yPos + 15, pageWidth - margin, yPos + 15)
  addText("Supervisor / Verificador", pageWidth - margin - (signatureWidth - 10) / 2, yPos + 22, { fontSize: 9, align: "center" })
  
  const verifiers = [...new Set(data.results.map(r => r.verified_by).filter(Boolean))]
  if (verifiers.length > 0) {
    addText(verifiers.join(", "), pageWidth - margin - (signatureWidth - 10) / 2, yPos + 28, { fontSize: 8, align: "center" })
  }

  // Footer
  const footerY = pageHeight - 15
  doc.setFillColor(245, 245, 245)
  doc.rect(0, footerY - 5, pageWidth, 20, "F")
  
  addText(`Generado por: ${data.generated_by}`, margin, footerY, { fontSize: 8 })
  addText(`Fecha de emisión: ${new Date(data.generated_at).toLocaleString("es-CO")}`, pageWidth / 2, footerY, { fontSize: 8, align: "center" })
  addText("Página 1 de 1", pageWidth - margin, footerY, { fontSize: 8, align: "right" })
  
  addText("Este documento es generado electrónicamente y es válido sin firma física.", pageWidth / 2, footerY + 6, { fontSize: 7, align: "center", color: [100, 100, 100] })

  return doc
}

/**
 * Downloads the PDF report
 */
export function downloadReport(data: ReportData): void {
  const doc = generateAnalysisReport(data)
  doc.save(`Informe_${data.report_number}_${data.sample.sample_code}.pdf`)
}

/**
 * Opens the PDF report in a new tab
 */
export function previewReport(data: ReportData): void {
  const doc = generateAnalysisReport(data)
  const pdfBlob = doc.output("blob")
  const url = URL.createObjectURL(pdfBlob)
  window.open(url, "_blank")
}
