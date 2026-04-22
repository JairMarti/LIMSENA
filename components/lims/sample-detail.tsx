"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  ArrowLeft,
  FlaskConical,
  TestTube2,
  FileText,
  History,
  Calendar,
  Building2,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  type Sample,
  type SampleEvent,
  type Report,
  type SampleStatus,
  type SamplePriority,
  type AnalysisStatus,
  type SampleAnalysis,
} from "@/lib/types"

const statusLabels: Record<SampleStatus, string> = {
  received: "Recibida",
  in_analysis: "En Analisis",
  completed: "Completada",
  approved: "Aprobada",
  rejected: "Rechazada",
  on_hold: "En Espera",
}

const statusColors: Record<SampleStatus, string> = {
  received: "bg-blue-100 text-blue-800",
  in_analysis: "bg-amber-100 text-amber-800",
  completed: "bg-green-100 text-green-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  on_hold: "bg-gray-100 text-gray-800",
}

const priorityLabels: Record<SamplePriority, string> = {
  low: "Baja",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
}

const analysisStatusLabels: Record<AnalysisStatus, string> = {
  pending: "Pendiente",
  in_progress: "En Progreso",
  completed: "Completado",
  verified: "Verificado",
  cancelled: "Cancelado",
}

const analysisStatusColors: Record<AnalysisStatus, string> = {
  pending: "bg-gray-100 text-gray-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  verified: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
}

interface SampleDetailProps {
  sample: Sample & { sample_analyses: SampleAnalysis[] }
  events: SampleEvent[]
  reports: Report[]
}

export function SampleDetail({ sample, events, reports }: SampleDetailProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const updateStatus = async (newStatus: SampleStatus) => {
    setLoading(true)
    try {
      const supabase = createClient()
      
      await supabase
        .from("samples")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", sample.id)

      await supabase.from("sample_events").insert({
        sample_id: sample.id,
        event_type: "status_changed",
        description: `Estado cambiado a: ${statusLabels[newStatus]}`,
        performed_by: "Usuario",
      })

      router.refresh()
    } catch (error) {
      console.error("Error updating status:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateReport = async () => {
    setLoading(true)
    try {
      const supabase = createClient()
      
      const reportNumber = `RPT-${sample.sample_code}-${Date.now().toString().slice(-4)}`
      
      await supabase.from("reports").insert({
        sample_id: sample.id,
        report_number: reportNumber,
        report_type: "analysis",
        generated_by: "Usuario",
      })

      await supabase.from("sample_events").insert({
        sample_id: sample.id,
        event_type: "report_generated",
        description: `Reporte ${reportNumber} generado`,
        performed_by: "Usuario",
      })

      router.refresh()
    } catch (error) {
      console.error("Error generating report:", error)
    } finally {
      setLoading(false)
    }
  }

  const completedAnalyses = sample.sample_analyses?.filter(
    (a) => a.status === "completed" || a.status === "verified"
  ).length || 0
  const totalAnalyses = sample.sample_analyses?.length || 0
  const progress = totalAnalyses > 0 ? (completedAnalyses / totalAnalyses) * 100 : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/muestras">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight font-mono">
                {sample.sample_code}
              </h2>
              <Badge className={statusColors[sample.status]} variant="secondary">
                {statusLabels[sample.status]}
              </Badge>
            </div>
            <p className="text-muted-foreground">{sample.product_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={sample.status}
            onValueChange={(value) => updateStatus(value as SampleStatus)}
            disabled={loading}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(statusLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={generateReport} disabled={loading}>
            <FileText className="mr-2 h-4 w-4" />
            Generar Reporte
          </Button>
        </div>
      </div>

      {/* Progress bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Progreso de Analisis</span>
            <span className="text-muted-foreground">
              {completedAnalyses} de {totalAnalyses} completados
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="info" className="space-y-6">
        <TabsList>
          <TabsTrigger value="info" className="gap-2">
            <FlaskConical className="h-4 w-4" />
            Informacion
          </TabsTrigger>
          <TabsTrigger value="analyses" className="gap-2">
            <TestTube2 className="h-4 w-4" />
            Analisis ({totalAnalyses})
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-2">
            <FileText className="h-4 w-4" />
            Reportes ({reports.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            Historial ({events.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Sample info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Datos de la Muestra</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Tipo de Producto</p>
                    <p className="font-medium">{sample.product_type?.name || "-"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Cliente</p>
                    <p className="font-medium">
                      {sample.client?.company || sample.client?.name || "-"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Fecha de Recepcion</p>
                    <p className="font-medium">
                      {new Date(sample.reception_date).toLocaleDateString("es-ES", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Prioridad</p>
                    <p className="font-medium">{priorityLabels[sample.priority]}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Additional details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Detalles Adicionales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lote</span>
                  <span className="font-medium">{sample.batch_number || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cantidad</span>
                  <span className="font-medium">{sample.quantity || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Almacenamiento</span>
                  <span className="font-medium">{sample.storage_condition || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vencimiento</span>
                  <span className="font-medium">
                    {sample.expiry_date
                      ? new Date(sample.expiry_date).toLocaleDateString("es-ES")
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recibido por</span>
                  <span className="font-medium">{sample.received_by || "-"}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {sample.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Observaciones</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{sample.notes}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analyses">
          <Card>
            <CardHeader>
              <CardTitle>Analisis Solicitados</CardTitle>
              <CardDescription>
                Estado de cada prueba asignada a la muestra
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Codigo</TableHead>
                    <TableHead>Analisis</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Cumple</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sample.sample_analyses?.map((analysis) => {
                    const result = analysis.results?.[0]
                    return (
                      <TableRow key={analysis.id}>
                        <TableCell className="font-mono text-xs">
                          {analysis.analysis_type?.code}
                        </TableCell>
                        <TableCell className="font-medium">
                          {analysis.analysis_type?.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {analysis.analysis_type?.category}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={analysisStatusColors[analysis.status]}
                            variant="secondary"
                          >
                            {analysisStatusLabels[analysis.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {result ? (
                            <span className="font-mono">
                              {result.value !== null
                                ? `${result.value} ${result.unit || analysis.analysis_type?.unit || ""}`
                                : result.text_value || "-"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {result?.is_compliant !== null ? (
                            result.is_compliant ? (
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-red-500" />
                            )
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>Reportes Generados</CardTitle>
              <CardDescription>
                Historial de reportes emitidos para esta muestra
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reports.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numero</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Generado por</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {report.report_number}
                        </TableCell>
                        <TableCell className="capitalize">{report.report_type}</TableCell>
                        <TableCell>
                          {new Date(report.generated_at).toLocaleDateString("es-ES")}
                        </TableCell>
                        <TableCell>{report.generated_by || "-"}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Download className="mr-2 h-4 w-4" />
                            Descargar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No hay reportes generados para esta muestra
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Eventos</CardTitle>
              <CardDescription>
                Trazabilidad completa de la muestra
              </CardDescription>
            </CardHeader>
            <CardContent>
              {events.length > 0 ? (
                <div className="space-y-4">
                  {events.map((event, index) => (
                    <div key={event.id} className="flex gap-4">
                      <div className="relative flex flex-col items-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                          <History className="h-4 w-4 text-primary" />
                        </div>
                        {index < events.length - 1 && (
                          <div className="absolute top-8 h-full w-px bg-border" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{event.description}</p>
                          <span className="text-xs text-muted-foreground">
                            {new Date(event.created_at).toLocaleString("es-ES")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {event.performed_by || "Sistema"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No hay eventos registrados
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
