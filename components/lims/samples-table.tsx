"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, Search, MoreHorizontal, Eye, FileText, History, Filter } from "lucide-react"
import { type Sample, type SampleStatus, type SamplePriority } from "@/lib/types"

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

const priorityColors: Record<SamplePriority, string> = {
  low: "bg-gray-100 text-gray-700",
  normal: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
}

interface SamplesTableProps {
  samples: Sample[]
}

export function SamplesTable({ samples }: SamplesTableProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")

  const filteredSamples = samples.filter((sample) => {
    const matchesSearch =
      sample.sample_code.toLowerCase().includes(search.toLowerCase()) ||
      sample.product_name.toLowerCase().includes(search.toLowerCase()) ||
      sample.client?.company?.toLowerCase().includes(search.toLowerCase()) ||
      sample.client?.name?.toLowerCase().includes(search.toLowerCase())

    const matchesStatus = statusFilter === "all" || sample.status === statusFilter
    const matchesPriority = priorityFilter === "all" || sample.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Registro de Muestras</h2>
          <p className="text-muted-foreground">
            Gestiona todas las muestras del laboratorio
          </p>
        </div>
        <Button asChild>
          <Link href="/muestras/nueva">
            <Plus className="mr-2 h-4 w-4" />
            Nueva Muestra
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por codigo, producto o cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Prioridad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las prioridades</SelectItem>
                {Object.entries(priorityLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Muestras</CardTitle>
          <CardDescription>
            {filteredSamples.length} muestras encontradas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Codigo</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Recepcion</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Analisis</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSamples.length > 0 ? (
                  filteredSamples.map((sample) => (
                    <TableRow key={sample.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {sample.sample_code}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate font-medium">
                        {sample.product_name}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {sample.client?.company || sample.client?.name || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {sample.product_type?.name || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(sample.reception_date).toLocaleDateString("es-ES")}
                      </TableCell>
                      <TableCell>
                        <Badge className={priorityColors[sample.priority]} variant="secondary">
                          {priorityLabels[sample.priority]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[sample.status]} variant="secondary">
                          {statusLabels[sample.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {sample.sample_analyses?.length || 0} pruebas
                        </span>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/muestras/${sample.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                Ver Detalle
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/analisis?sample=${sample.id}`}>
                                <FileText className="mr-2 h-4 w-4" />
                                Ver Analisis
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/trazabilidad?sample=${sample.id}`}>
                                <History className="mr-2 h-4 w-4" />
                                Trazabilidad
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">
                      No se encontraron muestras.
                      {samples.length === 0 && (
                        <Link href="/muestras/nueva" className="ml-1 text-primary underline">
                          Registrar primera muestra
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
