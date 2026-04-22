"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  History,
  FlaskConical,
  TestTube2,
  CheckCircle2,
  FileText,
  Package,
  Clock,
  AlertTriangle,
} from "lucide-react"
import { type SampleEvent, type Sample, type SampleStatus } from "@/lib/types"

const eventIcons: Record<string, typeof History> = {
  sample_received: Package,
  analysis_started: TestTube2,
  result_entered: FlaskConical,
  status_changed: Clock,
  report_generated: FileText,
  verified: CheckCircle2,
  alert: AlertTriangle,
}

const eventColors: Record<string, string> = {
  sample_received: "bg-blue-100 text-blue-600",
  analysis_started: "bg-amber-100 text-amber-600",
  result_entered: "bg-green-100 text-green-600",
  status_changed: "bg-purple-100 text-purple-600",
  report_generated: "bg-cyan-100 text-cyan-600",
  verified: "bg-emerald-100 text-emerald-600",
  alert: "bg-red-100 text-red-600",
}

const eventLabels: Record<string, string> = {
  sample_received: "Muestra Recibida",
  analysis_started: "Analisis Iniciado",
  result_entered: "Resultado Registrado",
  status_changed: "Estado Modificado",
  report_generated: "Reporte Generado",
  verified: "Verificacion",
  alert: "Alerta",
}

const statusLabels: Record<SampleStatus, string> = {
  received: "Recibida",
  in_analysis: "En Analisis",
  completed: "Completada",
  approved: "Aprobada",
  rejected: "Rechazada",
  on_hold: "En Espera",
}

interface ExtendedEvent extends SampleEvent {
  sample?: {
    id: string
    sample_code: string
    product_name: string
    status: SampleStatus
    client?: { name: string; company: string | null }
  }
}

interface ExtendedSample extends Sample {
  client?: { name: string; company: string | null }
}

interface TraceabilityViewProps {
  events: ExtendedEvent[]
  samples: ExtendedSample[]
}

export function TraceabilityView({ events, samples }: TraceabilityViewProps) {
  const [search, setSearch] = useState("")
  const [selectedSample, setSelectedSample] = useState<string>("all")
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("all")

  const eventTypes = [...new Set(events.map((e) => e.event_type))]

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.sample?.sample_code?.toLowerCase().includes(search.toLowerCase()) ||
      event.sample?.product_name?.toLowerCase().includes(search.toLowerCase()) ||
      event.description?.toLowerCase().includes(search.toLowerCase())

    const matchesSample = selectedSample === "all" || event.sample_id === selectedSample
    const matchesType = eventTypeFilter === "all" || event.event_type === eventTypeFilter

    return matchesSearch && matchesSample && matchesType
  })

  // Group events by date
  const eventsByDate = filteredEvents.reduce((acc, event) => {
    const date = new Date(event.created_at).toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push(event)
    return acc
  }, {} as Record<string, ExtendedEvent[]>)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Trazabilidad</h2>
        <p className="text-muted-foreground">
          Historial completo de eventos y acciones del laboratorio
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{events.length}</div>
            <p className="text-sm text-muted-foreground">Eventos Totales</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {events.filter((e) => e.event_type === "sample_received").length}
            </div>
            <p className="text-sm text-muted-foreground">Muestras Recibidas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {events.filter((e) => e.event_type === "result_entered").length}
            </div>
            <p className="text-sm text-muted-foreground">Resultados Registrados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {events.filter((e) => e.event_type === "report_generated").length}
            </div>
            <p className="text-sm text-muted-foreground">Reportes Generados</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros de Busqueda</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar eventos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={selectedSample} onValueChange={setSelectedSample}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Todas las muestras" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las muestras</SelectItem>
                {samples.map((sample) => (
                  <SelectItem key={sample.id} value={sample.id}>
                    {sample.sample_code} - {sample.product_name.slice(0, 20)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Tipo de evento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {eventTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {eventLabels[type] || type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Linea de Tiempo
          </CardTitle>
          <CardDescription>
            {filteredEvents.length} eventos encontrados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {Object.keys(eventsByDate).length > 0 ? (
            <div className="space-y-8">
              {Object.entries(eventsByDate).map(([date, dateEvents]) => (
                <div key={date}>
                  <h3 className="mb-4 text-sm font-semibold text-muted-foreground">{date}</h3>
                  <div className="space-y-4">
                    {dateEvents.map((event, index) => {
                      const Icon = eventIcons[event.event_type] || History
                      const colorClass = eventColors[event.event_type] || "bg-gray-100 text-gray-600"

                      return (
                        <div key={event.id} className="flex gap-4">
                          <div className="relative flex flex-col items-center">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-full ${colorClass}`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            {index < dateEvents.length - 1 && (
                              <div className="absolute top-10 h-full w-px bg-border" />
                            )}
                          </div>
                          <div className="flex-1 rounded-lg border bg-card p-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline">
                                    {eventLabels[event.event_type] || event.event_type}
                                  </Badge>
                                  {event.sample && (
                                    <Link
                                      href={`/muestras/${event.sample.id}`}
                                      className="font-mono text-xs text-primary hover:underline"
                                    >
                                      {event.sample.sample_code}
                                    </Link>
                                  )}
                                </div>
                                <p className="text-sm">{event.description}</p>
                                {event.sample && (
                                  <p className="text-xs text-muted-foreground">
                                    {event.sample.product_name}
                                    {event.sample.client && (
                                      <> - {event.sample.client.company || event.sample.client.name}</>
                                    )}
                                  </p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">
                                  {new Date(event.created_at).toLocaleTimeString("es-ES", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </p>
                                {event.performed_by && (
                                  <p className="text-xs text-muted-foreground">
                                    por {event.performed_by}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No se encontraron eventos con los filtros seleccionados
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
