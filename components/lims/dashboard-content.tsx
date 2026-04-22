"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  FlaskConical,
  TestTube2,
  CheckCircle2,
  Clock,
  Plus,
  ArrowRight,
  TrendingUp,
} from "lucide-react"
import { type DashboardStats, type Sample, type SampleStatus } from "@/lib/types"
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts"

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

const chartColors = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
]

interface DashboardContentProps {
  stats: DashboardStats
}

export function DashboardContent({ stats }: DashboardContentProps) {
  return (
    <div className="space-y-6">
      {/* Quick actions */}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/muestras/nueva">
            <Plus className="mr-2 h-4 w-4" />
            Nueva Muestra
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/muestras">
            Ver Todas las Muestras
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Muestras
            </CardTitle>
            <FlaskConical className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSamples}</div>
            <p className="text-xs text-muted-foreground">
              Registradas en el sistema
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              En Analisis
            </CardTitle>
            <TestTube2 className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.samplesInAnalysis}</div>
            <p className="text-xs text-muted-foreground">
              Muestras en proceso
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completadas Hoy
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedToday}</div>
            <p className="text-xs text-muted-foreground">
              Analisis finalizados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Analisis Pendientes
            </CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingAnalyses}</div>
            <p className="text-xs text-muted-foreground">
              Por iniciar
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and recent samples */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Analysis by category chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Tipos de Analisis
            </CardTitle>
            <CardDescription>
              Distribucion por categoria
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.analysisByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.analysisByCategory} layout="vertical">
                  <XAxis type="number" />
                  <YAxis dataKey="category" type="category" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)"
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {stats.analysisByCategory.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                No hay datos disponibles
              </div>
            )}
          </CardContent>
        </Card>

        {/* Samples by status chart */}
        <Card>
          <CardHeader>
            <CardTitle>Estado de Muestras</CardTitle>
            <CardDescription>
              Distribucion actual
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.samplesByStatus.length > 0 ? (
              <div className="flex items-center justify-center">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={stats.samplesByStatus.map((item) => ({
                        ...item,
                        name: statusLabels[item.status as SampleStatus] || item.status,
                      }))}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {stats.samplesByStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "var(--radius)"
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                No hay muestras registradas
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent samples table */}
      <Card>
        <CardHeader>
          <CardTitle>Muestras Recientes</CardTitle>
          <CardDescription>
            Ultimas muestras registradas en el sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentSamples.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-sm text-muted-foreground">
                    <th className="pb-3 font-medium">Codigo</th>
                    <th className="pb-3 font-medium">Producto</th>
                    <th className="pb-3 font-medium">Cliente</th>
                    <th className="pb-3 font-medium">Fecha Recepcion</th>
                    <th className="pb-3 font-medium">Estado</th>
                    <th className="pb-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stats.recentSamples.map((sample: Sample) => (
                    <tr key={sample.id} className="text-sm">
                      <td className="py-3 font-mono text-xs">{sample.sample_code}</td>
                      <td className="py-3">{sample.product_name}</td>
                      <td className="py-3 text-muted-foreground">
                        {sample.client?.company || sample.client?.name || "-"}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(sample.reception_date).toLocaleDateString("es-ES")}
                      </td>
                      <td className="py-3">
                        <Badge className={statusColors[sample.status]} variant="secondary">
                          {statusLabels[sample.status]}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/muestras/${sample.id}`}>
                            Ver
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              No hay muestras registradas. 
              <Link href="/muestras/nueva" className="ml-1 text-primary underline">
                Registrar primera muestra
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
