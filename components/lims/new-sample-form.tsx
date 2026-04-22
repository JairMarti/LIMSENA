"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Save, FlaskConical, TestTube2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { type Client, type ProductType, type AnalysisType } from "@/lib/types"

interface NewSampleFormProps {
  clients: Client[]
  productTypes: ProductType[]
  analysisTypes: AnalysisType[]
}

export function NewSampleForm({ clients, productTypes, analysisTypes }: NewSampleFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [selectedAnalyses, setSelectedAnalyses] = useState<string[]>([])
  
  const [formData, setFormData] = useState({
    client_id: "",
    product_type_id: "",
    product_name: "",
    batch_number: "",
    collection_date: "",
    expiry_date: "",
    quantity: "",
    storage_condition: "",
    priority: "normal",
    notes: "",
    received_by: "",
  })

  // Group analysis types by category
  const analysisByCategory = analysisTypes.reduce((acc, analysis) => {
    if (!acc[analysis.category]) {
      acc[analysis.category] = []
    }
    acc[analysis.category].push(analysis)
    return acc
  }, {} as Record<string, AnalysisType[]>)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const supabase = createClient()
      
      // Generate sample code
      const date = new Date()
      const year = date.getFullYear().toString().slice(-2)
      const month = (date.getMonth() + 1).toString().padStart(2, "0")
      const day = date.getDate().toString().padStart(2, "0")
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, "0")
      const sampleCode = `M${year}${month}${day}-${random}`

      // Create sample
      const { data: sample, error: sampleError } = await supabase
        .from("samples")
        .insert({
          sample_code: sampleCode,
          client_id: formData.client_id || null,
          product_type_id: formData.product_type_id || null,
          product_name: formData.product_name,
          batch_number: formData.batch_number || null,
          collection_date: formData.collection_date || null,
          expiry_date: formData.expiry_date || null,
          quantity: formData.quantity || null,
          storage_condition: formData.storage_condition || null,
          priority: formData.priority,
          notes: formData.notes || null,
          received_by: formData.received_by || null,
          status: "received",
        })
        .select()
        .single()

      if (sampleError) throw sampleError

      // Create sample analyses
      if (selectedAnalyses.length > 0) {
        const analyses = selectedAnalyses.map((analysisTypeId) => ({
          sample_id: sample.id,
          analysis_type_id: analysisTypeId,
          status: "pending",
        }))

        const { error: analysesError } = await supabase
          .from("sample_analyses")
          .insert(analyses)

        if (analysesError) throw analysesError
      }

      // Create event for traceability
      await supabase.from("sample_events").insert({
        sample_id: sample.id,
        event_type: "sample_received",
        description: `Muestra ${sampleCode} registrada en el sistema`,
        performed_by: formData.received_by || "Sistema",
        metadata: {
          analyses_count: selectedAnalyses.length,
          priority: formData.priority,
        },
      })

      router.push(`/muestras/${sample.id}`)
      router.refresh()
    } catch (error) {
      console.error("Error creating sample:", error)
      alert("Error al crear la muestra. Por favor intente nuevamente.")
    } finally {
      setLoading(false)
    }
  }

  const toggleAnalysis = (id: string) => {
    setSelectedAnalyses((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    )
  }

  const totalPrice = selectedAnalyses.reduce((sum, id) => {
    const analysis = analysisTypes.find((a) => a.id === id)
    return sum + (analysis?.price || 0)
  }, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/muestras">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Nueva Muestra</h2>
          <p className="text-muted-foreground">
            Registra una nueva muestra para analisis
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main form */}
          <div className="space-y-6 lg:col-span-2">
            {/* Sample info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FlaskConical className="h-5 w-5" />
                  Informacion de la Muestra
                </CardTitle>
                <CardDescription>
                  Datos basicos de la muestra a analizar
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="client_id">Cliente</Label>
                  <Select
                    value={formData.client_id}
                    onValueChange={(value) => setFormData({ ...formData, client_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.company || client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product_type_id">Tipo de Producto</Label>
                  <Select
                    value={formData.product_type_id}
                    onValueChange={(value) => setFormData({ ...formData, product_type_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {productTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name} ({type.category})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="product_name">Nombre del Producto *</Label>
                  <Input
                    id="product_name"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    placeholder="Ej: Maiz amarillo para exportacion"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batch_number">Numero de Lote</Label>
                  <Input
                    id="batch_number"
                    value={formData.batch_number}
                    onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                    placeholder="Ej: LOT-2024-001"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Cantidad</Label>
                  <Input
                    id="quantity"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder="Ej: 500 g"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collection_date">Fecha de Recoleccion</Label>
                  <Input
                    id="collection_date"
                    type="date"
                    value={formData.collection_date}
                    onChange={(e) => setFormData({ ...formData, collection_date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiry_date">Fecha de Vencimiento</Label>
                  <Input
                    id="expiry_date"
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="storage_condition">Condicion de Almacenamiento</Label>
                  <Select
                    value={formData.storage_condition}
                    onValueChange={(value) => setFormData({ ...formData, storage_condition: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar condicion" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ambiente">Temperatura Ambiente</SelectItem>
                      <SelectItem value="refrigerado">Refrigerado (2-8°C)</SelectItem>
                      <SelectItem value="congelado">Congelado (-18°C)</SelectItem>
                      <SelectItem value="ultracongelado">Ultracongelado (-40°C)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Prioridad</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Baja</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">Alta</SelectItem>
                      <SelectItem value="urgent">Urgente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="received_by">Recibido por</Label>
                  <Input
                    id="received_by"
                    value={formData.received_by}
                    onChange={(e) => setFormData({ ...formData, received_by: e.target.value })}
                    placeholder="Nombre del receptor"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="notes">Observaciones</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Notas adicionales sobre la muestra..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Analysis selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TestTube2 className="h-5 w-5" />
                  Analisis Solicitados
                </CardTitle>
                <CardDescription>
                  Selecciona los analisis a realizar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {Object.entries(analysisByCategory).map(([category, analyses]) => (
                  <div key={category}>
                    <h4 className="mb-3 font-medium text-foreground">{category}</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {analyses.map((analysis) => (
                        <label
                          key={analysis.id}
                          className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                        >
                          <Checkbox
                            checked={selectedAnalyses.includes(analysis.id)}
                            onCheckedChange={() => toggleAnalysis(analysis.id)}
                          />
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{analysis.name}</span>
                              <Badge variant="outline" className="ml-2 font-mono text-xs">
                                {analysis.code}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {analysis.description}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span>{analysis.turnaround_days} dias</span>
                              {analysis.price && (
                                <span className="font-medium text-foreground">
                                  ${analysis.price.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Summary sidebar */}
          <div className="space-y-6">
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle>Resumen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Analisis seleccionados</span>
                    <span className="font-medium">{selectedAnalyses.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Costo estimado</span>
                    <span className="font-medium">${totalPrice.toLocaleString()}</span>
                  </div>
                </div>

                {selectedAnalyses.length > 0 && (
                  <div className="space-y-2 border-t pt-4">
                    <p className="text-sm font-medium">Analisis:</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedAnalyses.map((id) => {
                        const analysis = analysisTypes.find((a) => a.id === id)
                        return (
                          <Badge key={id} variant="secondary" className="text-xs">
                            {analysis?.code}
                          </Badge>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t pt-4">
                  <Button type="submit" className="w-full" disabled={loading || !formData.product_name}>
                    <Save className="mr-2 h-4 w-4" />
                    {loading ? "Guardando..." : "Registrar Muestra"}
                  </Button>
                  <Button type="button" variant="outline" className="w-full" asChild>
                    <Link href="/muestras">Cancelar</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  )
}
