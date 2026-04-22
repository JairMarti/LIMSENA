"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Search,
  FileText,
  CheckCircle2,
  AlertCircle,
  Download,
  FlaskConical,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { downloadReport } from "@/lib/pdf-generator"
import { type AnalysisResult, type Report } from "@/lib/types"

interface ExtendedResult extends AnalysisResult {
  sample_analysis?: {
    sample?: {
      id: string
      sample_code: string
      product_name: string
      client?: { name: string; company: string | null }
    }
    analysis_type?: {
      name: string
      code: string
      category: string
      unit: string | null
      min_value: number | null
      max_value: number | null
    }
  }
}

interface ExtendedReport extends Report {
  sample?: {
    id: string
    sample_code: string
    product_name: string
    client?: { name: string; company: string | null }
  }
}

interface ResultsOverviewProps {
  results: ExtendedResult[]
  reports: ExtendedReport[]
}

export function ResultsOverview({ results, reports }: ResultsOverviewProps) {
  const [search, setSearch] = useState("")
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const filteredResults = results.filter((result) => {
    return (
      result.sample_analysis?.sample?.sample_code?.toLowerCase().includes(search.toLowerCase()) ||
      result.sample_analysis?.sample?.product_name?.toLowerCase().includes(search.toLowerCase()) ||
      result.sample_analysis?.analysis_type?.name?.toLowerCase().includes(search.toLowerCase())
    )
  })

  const filteredReports = reports.filter((report) => {
    return (
      report.sample?.sample_code?.toLowerCase().includes(search.toLowerCase()) ||
      report.sample?.product_name?.toLowerCase().includes(search.toLowerCase()) ||
      report.report_number?.toLowerCase().includes(search.toLowerCase())
    )
  })

  const compliantCount = results.filter((r) => r.is_compliant === true).length
  const nonCompliantCount = results.filter((r) => r.is_compliant === false).length

  const handleDownload = async (report: ExtendedReport) => {
    setDownloadingId(report.id)
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from("sample_analyses")
        .select(`*, analysis_type:analysis_types(*), results:analysis_results(*)`)
        .eq("sample_id", report.sample?.id)
        .in("status", ["completed", "verified"])

      if (!data || data.length === 0) {
        alert("No hay resultados completados para descargar")
        return
      }

      downloadReport({
        sample: {
          sample_code: report.sample?.sample_code || "",
          product_name: report.sample?.product_name || "",
          client: report.sample?.client,
        },
        results: data.map((sa: any) => ({
          analysis_name: sa.analysis_type?.name || "",
          analysis_code: sa.analysis_type?.code || "",
          category: sa.analysis_type?.category || "",
          value: sa.results?.[0]?.value ?? null,
          text_value: sa.results?.[0]?.text_value,
          unit: sa.analysis_type?.unit,
          min_value: sa.analysis_type?.min_value,
          max_value: sa.analysis_type?.max_value,
          is_compliant: sa.results?.[0]?.is_compliant ?? true,
          reference_method: sa.analysis_type?.reference_standard,
          analyst: sa.results?.[0]?.analyst,
          completed_at: sa.completed_at,
          observations: sa.results?.[0]?.observations,
        })),
        report_number: report.report_number || "",
        generated_at: new Date().toISOString(),
        generated_by: report.generated_by || "Usuario",
        laboratory_name: "AgroLab LIMS",
        laboratory_address: "Laboratorio de Calidad Agroindustrial",
      })
    } catch (error) {
      console.error("Error downloading report:", error)
      alert("Error al descargar el reporte")
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Resultados y Reportes</h2>
        <p className="text-muted-foreground">
          Consulta los resultados de analisis y reportes generados
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{results.length}</div>
            <p className="text-sm text-muted-foreground">Resultados Totales</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-500" />
              <span className="text-2xl font-bold">{compliantCount}</span>
            </div>
            <p className="text-sm text-muted-foreground">Cumplen Especificacion</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-6 w-6 text-red-500" />
              <span className="text-2xl font-bold">{nonCompliantCount}</span>
            </div>
            <p className="text-sm text-muted-foreground">No Cumplen</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{reports.length}</div>
            <p className="text-sm text-muted-foreground">Reportes Generados</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por muestra, producto o analisis..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="results" className="space-y-6">
        <TabsList>
          <TabsTrigger value="results" className="gap-2">
            <FlaskConical className="h-4 w-4" />
            Resultados ({filteredResults.length})
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-2">
            <FileText className="h-4 w-4" />
            Reportes ({filteredReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="results">
          <Card>
            <CardHeader>
              <CardTitle>Resultados de Analisis</CardTitle>
              <CardDescription>
                Ultimos resultados registrados en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Muestra</TableHead>
                      <TableHead>Producto</TableHead>
                      <TableHead>Analisis</TableHead>
                      <TableHead>Resultado</TableHead>
                      <TableHead>Rango</TableHead>
                      <TableHead>Cumple</TableHead>
                      <TableHead>Analista</TableHead>
                      <TableHead>Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredResults.length > 0 ? (
                      filteredResults.map((result) => (
                        <TableRow key={result.id}>
                          <TableCell>
                            <Link
                              href={`/muestras/${result.sample_analysis?.sample?.id}`}
                              className="font-mono text-xs font-medium text-primary hover:underline"
                            >
                              {result.sample_analysis?.sample?.sample_code}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate">
                            {result.sample_analysis?.sample?.product_name}
                          </TableCell>
                          <TableCell>
                            <div>
                              <span className="font-medium">
                                {result.sample_analysis?.analysis_type?.name}
                              </span>
                              <Badge variant="outline" className="ml-2 font-mono text-xs">
                                {result.sample_analysis?.analysis_type?.code}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono">
                            {result.value !== null
                              ? `${result.value} ${result.unit || ""}`
                              : result.text_value || "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {result.sample_analysis?.analysis_type?.min_value !== null &&
                              result.sample_analysis?.analysis_type?.max_value !== null
                              ? `${result.sample_analysis.analysis_type.min_value} - ${result.sample_analysis.analysis_type.max_value}`
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {result.is_compliant !== null ? (
                              result.is_compliant ? (
                                <Badge className="bg-green-100 text-green-800" variant="secondary">
                                  Cumple
                                </Badge>
                              ) : (
                                <Badge className="bg-red-100 text-red-800" variant="secondary">
                                  No Cumple
                                </Badge>
                              )
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {result.analyst || "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(result.created_at).toLocaleDateString("es-ES")}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                          No se encontraron resultados
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>Reportes Generados</CardTitle>
              <CardDescription>
                Historial de reportes de analisis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numero de Reporte</TableHead>
                      <TableHead>Muestra</TableHead>
                      <TableHead>Producto</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Generado por</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.length > 0 ? (
                      filteredReports.map((report) => (
                        <TableRow key={report.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {report.report_number}
                          </TableCell>
                          <TableCell>
                            <Link
                              href={`/muestras/${report.sample?.id}`}
                              className="font-mono text-xs text-primary hover:underline"
                            >
                              {report.sample?.sample_code}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate">
                            {report.sample?.product_name}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {report.sample?.client?.company || report.sample?.client?.name || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {report.report_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(report.generated_at).toLocaleDateString("es-ES")}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {report.generated_by || "-"}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={downloadingId === report.id}
                              onClick={() => handleDownload(report)}
                            >
                              <Download className="mr-2 h-4 w-4" />
                              {downloadingId === report.id ? "Descargando..." : "Descargar"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                          No se encontraron reportes
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}