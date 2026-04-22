"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Search,
  Filter,
  Play,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Shield,
  Loader2,
  Calculator,
  FileText,
  Download,
  Eye,
  Info,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { type SampleAnalysis, type AnalysisStatus, type SamplePriority } from "@/lib/types"
import { toast } from "sonner"
import {
  DEFAULT_FORMULAS,
  evaluateFormula,
  prepareFormulaValues,
  validateFormulaInputs,
  type FormulaVariable,
} from "@/lib/formula-evaluator"
import { downloadReport, previewReport, type ReportData, type AnalysisResultData } from "@/lib/pdf-generator"

interface ExtendedAnalysis extends SampleAnalysis {
  sample?: {
    id: string
    sample_code: string
    product_name: string
    batch_number?: string
    reception_date: string
    collection_date?: string
    status: string
    priority: string
    notes?: string
    product_type_id?: string
    client_id?: string
    client?: {
      id: string
      name: string
      company?: string
      email?: string
      phone?: string
      address?: string
    }
    product_type?: {
      id: string
      name: string
      category: string
    }
  }
  analysis_type?: {
    id: string
    name: string
    code: string
    category: string
    unit?: string
    min_value?: number
    max_value?: number
    reference_standard?: string
  }
  results?: {
    id: string
    value?: number
    text_value?: string
    unit?: string
    is_compliant: boolean
    observations?: string
    analyst?: string
    verified_by?: string
    verified_at?: string
  }[]
}

interface AnalysisManagerProps {
  analyses: ExtendedAnalysis[]
}

const statusConfig: Record<AnalysisStatus, { label: string; color: string }> = {
  pending: { label: "Pendiente", color: "bg-slate-100 text-slate-700" },
  in_progress: { label: "En Progreso", color: "bg-blue-100 text-blue-700" },
  completed: { label: "Completado", color: "bg-amber-100 text-amber-700" },
  verified: { label: "Verificado", color: "bg-emerald-100 text-emerald-700" },
  cancelled: { label: "Cancelado", color: "bg-red-100 text-red-700" },
}

const priorityConfig: Record<SamplePriority, { label: string; color: string }> = {
  low: { label: "Baja", color: "bg-slate-100 text-slate-600" },
  normal: { label: "Normal", color: "bg-blue-100 text-blue-600" },
  high: { label: "Alta", color: "bg-orange-100 text-orange-600" },
  urgent: { label: "Urgente", color: "bg-red-100 text-red-600" },
}

export function AnalysisManager({ analyses: initialAnalyses }: AnalysisManagerProps) {
  const router = useRouter()
  const [analyses] = useState<ExtendedAnalysis[]>(initialAnalyses)
  const [filteredAnalyses, setFilteredAnalyses] = useState<ExtendedAnalysis[]>(initialAnalyses)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [loading, setLoading] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  // Result dialog state
  const [resultDialogOpen, setResultDialogOpen] = useState(false)
  const [selectedAnalysis, setSelectedAnalysis] = useState<ExtendedAnalysis | null>(null)
  const [activeTab, setActiveTab] = useState<"formula" | "manual">("formula")

  // Formula input values
  const [formulaInputs, setFormulaInputs] = useState<Record<string, string>>({})
  const [calculatedResult, setCalculatedResult] = useState<number | null>(null)
  const [currentFormula, setCurrentFormula] = useState<{
    name: string
    expression: string
    variables: FormulaVariable[]
    description?: string
    reference_method?: string
  } | null>(null)

  // Manual input
  const [resultForm, setResultForm] = useState({
    value: "",
    text_value: "",
    is_compliant: true,
    observations: "",
    analyst: "",
  })

  // Report dialog
  const [reportDialogOpen, setReportDialogOpen] = useState(false)
  const [reportSample, setReportSample] = useState<ExtendedAnalysis["sample"] | null>(null)
  const [reportResults, setReportResults] = useState<AnalysisResultData[]>([])

  // Get unique categories
  const categories = [...new Set(analyses.map((a) => a.analysis_type?.category).filter(Boolean))]

  // Filter analyses
  useEffect(() => {
    let filtered = analyses

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (a) =>
          a.sample?.sample_code?.toLowerCase().includes(term) ||
          a.sample?.product_name?.toLowerCase().includes(term) ||
          a.analysis_type?.name?.toLowerCase().includes(term) ||
          a.analysis_type?.code?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((a) => a.status === statusFilter)
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((a) => a.analysis_type?.category === categoryFilter)
    }

    setFilteredAnalyses(filtered)
  }, [analyses, searchTerm, statusFilter, categoryFilter])

  // Load formula when opening result dialog
  const openResultDialog = (analysis: ExtendedAnalysis) => {
    setSelectedAnalysis(analysis)
    setFormulaInputs({})
    setCalculatedResult(null)
    setResultForm({
      value: "",
      text_value: "",
      is_compliant: true,
      observations: "",
      analyst: "",
    })

    // Get formula for this analysis type
    const analysisCode = analysis.analysis_type?.code
    if (analysisCode && DEFAULT_FORMULAS[analysisCode]) {
      const formula = DEFAULT_FORMULAS[analysisCode]
      setCurrentFormula({
        name: formula.formula_name,
        expression: formula.formula_expression,
        variables: formula.variables,
        description: formula.description,
        reference_method: formula.reference_method,
      })
      setActiveTab("formula")

      // Initialize inputs with defaults
      const initialInputs: Record<string, string> = {}
      formula.variables.forEach((v) => {
        if (v.default !== undefined) {
          initialInputs[v.name] = v.default.toString()
        }
      })
      setFormulaInputs(initialInputs)
    } else {
      setCurrentFormula(null)
      setActiveTab("manual")
    }

    setResultDialogOpen(true)
  }

  // Calculate result using formula
  const calculateWithFormula = () => {
    if (!currentFormula || !selectedAnalysis) return

    const validation = validateFormulaInputs(
      { ...currentFormula, id: "", product_type_id: "", analysis_type_id: "" },
      formulaInputs
    )

    if (!validation.valid) {
      toast.error("Faltan datos", {
        description: `Complete los campos: ${validation.missing.join(", ")}`,
      })
      return
    }

    const values = prepareFormulaValues(
      { ...currentFormula, id: "", product_type_id: "", analysis_type_id: "" },
      formulaInputs
    )

    const result = evaluateFormula(currentFormula.expression, values)

    if (result === null) {
      toast.error("Error en el calculo", {
        description: "Verifique los valores ingresados",
      })
      return
    }

    setCalculatedResult(result)

    // Auto-check compliance
    const { min_value, max_value } = selectedAnalysis.analysis_type || {}
    let isCompliant = true
    if (min_value !== undefined && max_value !== undefined && min_value !== null && max_value !== null) {
      isCompliant = result >= min_value && result <= max_value
    }

    setResultForm((prev) => ({
      ...prev,
      value: result.toFixed(5),
      is_compliant: isCompliant,
    }))

    toast.success("Calculo completado", {
      description: `Resultado: ${result.toFixed(4)} ${selectedAnalysis.analysis_type?.unit || ""}`,
    })
  }

  // Handle formula input change
  const handleFormulaInputChange = (name: string, value: string) => {
    setFormulaInputs((prev) => ({ ...prev, [name]: value }))
    setCalculatedResult(null)
  }

  // Check compliance based on range
  const checkCompliance = (value: string, analysis: ExtendedAnalysis | null): boolean => {
    if (!value || !analysis?.analysis_type) return true
    const numValue = parseFloat(value)
    if (isNaN(numValue)) return true

    const { min_value, max_value } = analysis.analysis_type
    if (min_value !== null && min_value !== undefined && max_value !== null && max_value !== undefined) {
      return numValue >= min_value && numValue <= max_value
    }
    return true
  }

  // Handle manual value change
  const handleValueChange = (value: string) => {
    const isCompliant = checkCompliance(value, selectedAnalysis)
    setResultForm((prev) => ({ ...prev, value, is_compliant: isCompliant }))
  }

  // Start analysis
  const startAnalysis = async (analysis: ExtendedAnalysis) => {
    setLoadingId(analysis.id)
    try {
      const supabase = createClient()

      const { error: updateError } = await supabase
        .from("sample_analyses")
        .update({
          status: "in_progress",
          started_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", analysis.id)

      if (updateError) throw updateError

      await supabase
        .from("samples")
        .update({ status: "in_analysis", updated_at: new Date().toISOString() })
        .eq("id", analysis.sample_id)

      await supabase.from("sample_events").insert({
        sample_id: analysis.sample_id,
        event_type: "analysis_started",
        description: `Analisis ${analysis.analysis_type?.code} iniciado`,
        performed_by: "Usuario",
      })

      toast.success("Analisis iniciado", {
        description: `${analysis.analysis_type?.name} - ${analysis.sample?.sample_code}`,
      })
      router.refresh()
    } catch (error) {
      console.error("Error starting analysis:", error)
      toast.error("Error al iniciar analisis")
    } finally {
      setLoadingId(null)
    }
  }

  // Submit result
  const submitResult = async () => {
    if (!selectedAnalysis) return
    if (!resultForm.value && !resultForm.text_value) {
      toast.error("Debe ingresar un valor")
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      const { error: resultError } = await supabase.from("analysis_results").insert({
        sample_analysis_id: selectedAnalysis.id,
        value: resultForm.value ? parseFloat(resultForm.value) : null,
        text_value: resultForm.text_value || null,
        unit: selectedAnalysis.analysis_type?.unit,
        is_compliant: resultForm.is_compliant,
        observations: resultForm.observations || null,
        analyst: resultForm.analyst || "Usuario",
      })

      if (resultError) throw resultError

      const { error: updateError } = await supabase
        .from("sample_analyses")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          assigned_to: resultForm.analyst || "Usuario",
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedAnalysis.id)

      if (updateError) throw updateError

      // Create event with formula data if used
      const eventMetadata: Record<string, unknown> = {
        value: resultForm.value ? parseFloat(resultForm.value) : null,
        text_value: resultForm.text_value || null,
        is_compliant: resultForm.is_compliant,
      }

      if (currentFormula && activeTab === "formula") {
        eventMetadata.formula_used = currentFormula.name
        eventMetadata.formula_inputs = formulaInputs
      }

      await supabase.from("sample_events").insert({
        sample_id: selectedAnalysis.sample_id,
        event_type: "result_entered",
        description: `Resultado de ${selectedAnalysis.analysis_type?.code}: ${resultForm.value || resultForm.text_value} ${selectedAnalysis.analysis_type?.unit || ""} - ${resultForm.is_compliant ? "Cumple" : "No cumple"}`,
        performed_by: resultForm.analyst || "Usuario",
        metadata: eventMetadata,
      })

      // Check if all analyses are complete
      const { data: sampleAnalyses } = await supabase
        .from("sample_analyses")
        .select("status")
        .eq("sample_id", selectedAnalysis.sample_id)

      const allComplete = sampleAnalyses?.every(
        (a) => a.status === "completed" || a.status === "verified" || a.status === "cancelled"
      )

      if (allComplete) {
        await supabase
          .from("samples")
          .update({ status: "completed", updated_at: new Date().toISOString() })
          .eq("id", selectedAnalysis.sample_id)

        await supabase.from("sample_events").insert({
          sample_id: selectedAnalysis.sample_id,
          event_type: "all_analyses_completed",
          description: "Todos los analisis han sido completados",
          performed_by: "Sistema",
        })
      }

      toast.success("Resultado registrado", {
        description: `${selectedAnalysis.analysis_type?.name} - ${resultForm.is_compliant ? "Cumple" : "No cumple"}`,
      })

      setResultDialogOpen(false)
      router.refresh()
    } catch (error) {
      console.error("Error submitting result:", error)
      toast.error("Error al guardar resultado")
    } finally {
      setLoading(false)
    }
  }

  // Verify result
  const verifyResult = async (analysis: ExtendedAnalysis) => {
    setLoadingId(analysis.id)
    try {
      const supabase = createClient()

      const { error: updateError } = await supabase
        .from("sample_analyses")
        .update({
          status: "verified",
          updated_at: new Date().toISOString(),
        })
        .eq("id", analysis.id)

      if (updateError) throw updateError

      const result = analysis.results?.[0]
      if (result) {
        await supabase
          .from("analysis_results")
          .update({
            verified_by: "Supervisor",
            verified_at: new Date().toISOString(),
          })
          .eq("id", result.id)
      }

      await supabase.from("sample_events").insert({
        sample_id: analysis.sample_id,
        event_type: "result_verified",
        description: `Resultado de ${analysis.analysis_type?.code} verificado`,
        performed_by: "Supervisor",
      })

      toast.success("Resultado verificado")
      router.refresh()
    } catch (error) {
      console.error("Error verifying result:", error)
      toast.error("Error al verificar")
    } finally {
      setLoadingId(null)
    }
  }

  // Generate report for a sample
  const generateReport = async (sampleId: string) => {
    setLoading(true)
    try {
      const supabase = createClient()

      // Get all completed analyses for this sample
      const { data: sampleAnalyses, error } = await supabase
        .from("sample_analyses")
        .select(`
          *,
          sample:samples(
            *,
            client:clients(*),
            product_type:product_types(*)
          ),
          analysis_type:analysis_types(*),
          results:analysis_results(*)
        `)
        .eq("sample_id", sampleId)
        .in("status", ["completed", "verified"])

      if (error) throw error

      if (!sampleAnalyses || sampleAnalyses.length === 0) {
        toast.error("No hay resultados para generar el reporte")
        setLoading(false)
        return
      }

      const sample = sampleAnalyses[0].sample
      setReportSample(sample)

      const results: AnalysisResultData[] = sampleAnalyses.map((sa) => {
        const result = sa.results?.[0]
        return {
          analysis_name: sa.analysis_type?.name || "",
          analysis_code: sa.analysis_type?.code || "",
          category: sa.analysis_type?.category || "",
          value: result?.value ?? null,
          text_value: result?.text_value,
          unit: sa.analysis_type?.unit,
          min_value: sa.analysis_type?.min_value,
          max_value: sa.analysis_type?.max_value,
          is_compliant: result?.is_compliant ?? true,
          reference_method: sa.analysis_type?.reference_standard,
          analyst: result?.analyst,
          completed_at: sa.completed_at,
          verified_by: result?.verified_by,
          verified_at: result?.verified_at,
          observations: result?.observations,
        }
      })

      setReportResults(results)
      setReportDialogOpen(true)

      // Create report record
      const reportNumber = `INF-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
      await supabase.from("reports").insert({
        sample_id: sampleId,
        report_number: reportNumber,
        report_type: "analysis",
        generated_by: "Usuario",
      })

      await supabase.from("sample_events").insert({
        sample_id: sampleId,
        event_type: "report_generated",
        description: `Reporte ${reportNumber} generado`,
        performed_by: "Usuario",
      })

    } catch (error) {
      console.error("Error generating report:", error)
      toast.error("Error al generar reporte")
    } finally {
      setLoading(false)
    }
  }

  // Download PDF
  const handleDownloadPdf = () => {
    if (!reportSample) return

    const reportNumber = `INF-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
    const reportData: ReportData = {
      sample: {
        sample_code: reportSample.sample_code,
        product_name: reportSample.product_name,
        batch_number: reportSample.batch_number,
        reception_date: reportSample.reception_date,
        collection_date: reportSample.collection_date,
        status: reportSample.status,
        priority: reportSample.priority,
        notes: reportSample.notes,
        client: reportSample.client,
        product_type: reportSample.product_type,
      },
      results: reportResults,
      report_number: reportNumber,
      generated_at: new Date().toISOString(),
      generated_by: "Usuario",
      laboratory_name: "AgroLab LIMS",
      laboratory_address: "Laboratorio de Calidad Agroindustrial",
    }

    downloadReport(reportData)
    toast.success("PDF descargado")
  }

  // Preview PDF
  const handlePreviewPdf = () => {
    if (!reportSample) return

    const reportNumber = `INF-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
    const reportData: ReportData = {
      sample: {
        sample_code: reportSample.sample_code,
        product_name: reportSample.product_name,
        batch_number: reportSample.batch_number,
        reception_date: reportSample.reception_date,
        collection_date: reportSample.collection_date,
        status: reportSample.status,
        priority: reportSample.priority,
        notes: reportSample.notes,
        client: reportSample.client,
        product_type: reportSample.product_type,
      },
      results: reportResults,
      report_number: reportNumber,
      generated_at: new Date().toISOString(),
      generated_by: "Usuario",
      laboratory_name: "AgroLab LIMS",
      laboratory_address: "Laboratorio de Calidad Agroindustrial",
    }

    previewReport(reportData)
  }

  // Stats
  const stats = {
    pending: analyses.filter((a) => a.status === "pending").length,
    in_progress: analyses.filter((a) => a.status === "in_progress").length,
    completed: analyses.filter((a) => a.status === "completed").length,
    verified: analyses.filter((a) => a.status === "verified").length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestion de Analisis</h2>
        <p className="text-muted-foreground">
          Administra y registra los resultados de las pruebas de laboratorio
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pendientes</CardDescription>
            <CardTitle className="text-2xl">{stats.pending}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>En Progreso</CardDescription>
            <CardTitle className="text-2xl text-blue-600">{stats.in_progress}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completados</CardDescription>
            <CardTitle className="text-2xl text-amber-600">{stats.completed}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Verificados</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">{stats.verified}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5" />
            Cola de Analisis
          </CardTitle>
          <CardDescription>
            Gestione los analisis pendientes y registre resultados con formulas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por codigo, producto o analisis..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pending">Pendientes</SelectItem>
                  <SelectItem value="in_progress">En Progreso</SelectItem>
                  <SelectItem value="completed">Completados</SelectItem>
                  <SelectItem value="verified">Verificados</SelectItem>
                </SelectContent>
              </Select>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorias</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat!}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Analyses Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Muestra</TableHead>
                  <TableHead>Analisis</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAnalyses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No se encontraron analisis
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAnalyses.map((analysis) => (
                    <TableRow key={analysis.id}>
                      <TableCell>
                        <div className="font-medium">
                          <Link
                            href={`/muestras/${analysis.sample_id}`}
                            className="text-primary hover:underline"
                          >
                            {analysis.sample?.sample_code}
                          </Link>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {analysis.sample?.product_name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{analysis.analysis_type?.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {analysis.analysis_type?.code}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{analysis.analysis_type?.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusConfig[analysis.status].color}>
                          {statusConfig[analysis.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={priorityConfig[analysis.sample?.priority as SamplePriority || "normal"].color}>
                          {priorityConfig[analysis.sample?.priority as SamplePriority || "normal"].label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {analysis.results?.[0] ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm">
                              {analysis.results[0].value?.toFixed(2) || analysis.results[0].text_value}
                              {analysis.analysis_type?.unit && ` ${analysis.analysis_type.unit}`}
                            </span>
                            {analysis.results[0].is_compliant ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-red-500" />
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {analysis.status === "pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startAnalysis(analysis)}
                              disabled={loadingId === analysis.id}
                            >
                              {loadingId === analysis.id ? (
                                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                              ) : (
                                <Play className="mr-1 h-3 w-3" />
                              )}
                              Iniciar
                            </Button>
                          )}
                          {analysis.status === "in_progress" && (
                            <Button
                              size="sm"
                              onClick={() => openResultDialog(analysis)}
                              disabled={loading}
                            >
                              <Calculator className="mr-1 h-3 w-3" />
                              Resultado
                            </Button>
                          )}
                          {analysis.status === "completed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => verifyResult(analysis)}
                              disabled={loadingId === analysis.id}
                              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            >
                              {loadingId === analysis.id ? (
                                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                              ) : (
                                <Shield className="mr-1 h-3 w-3" />
                              )}
                              Verificar
                            </Button>
                          )}
                          {(analysis.status === "completed" || analysis.status === "verified") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => generateReport(analysis.sample_id)}
                              disabled={loading}
                              title="Generar Reporte PDF"
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Result Dialog with Formula */}
      <Dialog open={resultDialogOpen} onOpenChange={setResultDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Registrar Resultado - {selectedAnalysis?.analysis_type?.name}
            </DialogTitle>
            <DialogDescription>
              Muestra: {selectedAnalysis?.sample?.sample_code} |{" "}
              {selectedAnalysis?.sample?.product_name}
            </DialogDescription>
          </DialogHeader>

          {/* Analysis Info */}
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <div className="flex flex-wrap gap-4">
              <div>
                <span className="text-muted-foreground">Codigo:</span>{" "}
                <span className="font-medium">{selectedAnalysis?.analysis_type?.code}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Unidad:</span>{" "}
                <span className="font-medium">{selectedAnalysis?.analysis_type?.unit || "N/A"}</span>
              </div>
              {selectedAnalysis?.analysis_type?.min_value !== null &&
                selectedAnalysis?.analysis_type?.max_value !== null && (
                  <div>
                    <span className="text-muted-foreground">Rango:</span>{" "}
                    <span className="font-medium">
                      {selectedAnalysis?.analysis_type?.min_value} -{" "}
                      {selectedAnalysis?.analysis_type?.max_value}{" "}
                      {selectedAnalysis?.analysis_type?.unit}
                    </span>
                  </div>
                )}
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "formula" | "manual")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="formula" disabled={!currentFormula}>
                <Calculator className="mr-2 h-4 w-4" />
                Usar Formula
              </TabsTrigger>
              <TabsTrigger value="manual">
                <FlaskConical className="mr-2 h-4 w-4" />
                Entrada Manual
              </TabsTrigger>
            </TabsList>

            <TabsContent value="formula" className="space-y-4">
              {currentFormula && (
                <>
                  {/* Formula Info */}
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Info className="h-4 w-4 text-primary" />
                      <span className="font-medium text-primary">{currentFormula.name}</span>
                    </div>
                    <p className="mb-2 text-sm text-muted-foreground">{currentFormula.description}</p>
                    <div className="rounded bg-background p-2 font-mono text-sm">
                      {currentFormula.expression}
                    </div>
                    {currentFormula.reference_method && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Metodo de referencia: {currentFormula.reference_method}
                      </p>
                    )}
                  </div>

                  {/* Formula Variables */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {currentFormula.variables.map((variable) => (
                      <div key={variable.name} className="space-y-2">
                        <Label htmlFor={variable.name}>{variable.label}</Label>
                        <Input
                          id={variable.name}
                          type="number"
                          step="any"
                          value={formulaInputs[variable.name] || ""}
                          onChange={(e) => handleFormulaInputChange(variable.name, e.target.value)}
                          placeholder={variable.default !== undefined ? `Default: ${variable.default}` : ""}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Calculate Button */}
                  <Button onClick={calculateWithFormula} className="w-full" variant="secondary">
                    <Calculator className="mr-2 h-4 w-4" />
                    Calcular Resultado
                  </Button>

                  {/* Calculated Result */}
                  {calculatedResult !== null && (
                    <div className="rounded-lg border-2 border-primary bg-primary/10 p-4 text-center">
                      <p className="text-sm text-muted-foreground">Resultado Calculado</p>
                      <p className="text-3xl font-bold text-primary">
                        {calculatedResult.toFixed(4)} {selectedAnalysis?.analysis_type?.unit || ""}
                      </p>
                      <div className="mt-2 flex items-center justify-center gap-2">
                        {resultForm.is_compliant ? (
                          <>
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            <span className="font-medium text-emerald-600">Cumple con especificaciones</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-5 w-5 text-red-500" />
                            <span className="font-medium text-red-600">No cumple con especificaciones</span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="manual" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="value">Valor Numerico</Label>
                  <Input
                    id="value"
                    type="number"
                    step="any"
                    value={resultForm.value}
                    onChange={(e) => handleValueChange(e.target.value)}
                    placeholder={`Ej: 12.5 ${selectedAnalysis?.analysis_type?.unit || ""}`}
                    className={resultForm.value && !resultForm.is_compliant ? "border-red-300 focus-visible:ring-red-500" : ""}
                  />
                  {resultForm.value && !resultForm.is_compliant && (
                    <p className="flex items-center gap-1 text-xs text-red-600">
                      <AlertCircle className="h-3 w-3" />
                      Valor fuera del rango permitido
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="text_value">Valor Texto</Label>
                  <Input
                    id="text_value"
                    value={resultForm.text_value}
                    onChange={(e) => setResultForm((prev) => ({ ...prev, text_value: e.target.value }))}
                    placeholder="Ej: Negativo, Presente"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Common fields */}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_compliant"
                checked={resultForm.is_compliant}
                onCheckedChange={(checked) =>
                  setResultForm((prev) => ({ ...prev, is_compliant: checked as boolean }))
                }
              />
              <Label htmlFor="is_compliant">El resultado cumple con las especificaciones</Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="analyst">Analista</Label>
              <Input
                id="analyst"
                value={resultForm.analyst}
                onChange={(e) => setResultForm((prev) => ({ ...prev, analyst: e.target.value }))}
                placeholder="Nombre del analista"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observations">Observaciones</Label>
              <Textarea
                id="observations"
                value={resultForm.observations}
                onChange={(e) => setResultForm((prev) => ({ ...prev, observations: e.target.value }))}
                placeholder="Observaciones adicionales..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setResultDialogOpen(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button onClick={submitResult} disabled={loading || (!resultForm.value && !resultForm.text_value)}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Resultado
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Reporte de Analisis - {reportSample?.sample_code}
            </DialogTitle>
            <DialogDescription>
              {reportSample?.product_name} | {reportResults.length} analisis completados
            </DialogDescription>
          </DialogHeader>

          {/* Report Preview */}
          <div className="space-y-4">
            {/* Sample Info */}
            <div className="rounded-lg bg-muted/50 p-4">
              <h4 className="mb-2 font-semibold">Informacion de la Muestra</h4>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <div><span className="text-muted-foreground">Codigo:</span> {reportSample?.sample_code}</div>
                <div><span className="text-muted-foreground">Producto:</span> {reportSample?.product_name}</div>
                <div><span className="text-muted-foreground">Lote:</span> {reportSample?.batch_number || "N/A"}</div>
                <div><span className="text-muted-foreground">Tipo:</span> {reportSample?.product_type?.name || "N/A"}</div>
                <div><span className="text-muted-foreground">Cliente:</span> {reportSample?.client?.name || "N/A"}</div>
                <div><span className="text-muted-foreground">Empresa:</span> {reportSample?.client?.company || "N/A"}</div>
              </div>
            </div>

            {/* Results Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Analisis</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Rango</TableHead>
                    <TableHead>Cumplimiento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportResults.map((result, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <div className="font-medium">{result.analysis_name}</div>
                        <div className="text-xs text-muted-foreground">{result.analysis_code}</div>
                      </TableCell>
                      <TableCell className="font-mono">
                        {result.value?.toFixed(2) || result.text_value || "N/A"} {result.unit || ""}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {result.min_value !== undefined && result.max_value !== undefined
                          ? `${result.min_value} - ${result.max_value} ${result.unit || ""}`
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        {result.is_compliant ? (
                          <Badge className="bg-emerald-100 text-emerald-700">Cumple</Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700">No Cumple</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
              Cerrar
            </Button>
            <Button variant="secondary" onClick={handlePreviewPdf}>
              <Eye className="mr-2 h-4 w-4" />
              Vista Previa
            </Button>
            <Button onClick={handleDownloadPdf}>
              <Download className="mr-2 h-4 w-4" />
              Descargar PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
