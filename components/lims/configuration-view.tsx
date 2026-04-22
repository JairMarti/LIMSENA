"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Package, TestTube2, Settings } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { type ProductType, type AnalysisType } from "@/lib/types"

interface ConfigurationViewProps {
  productTypes: ProductType[]
  analysisTypes: AnalysisType[]
}

export function ConfigurationView({ productTypes, analysisTypes }: ConfigurationViewProps) {
  const router = useRouter()
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [analysisDialogOpen, setAnalysisDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    description: "",
  })

  const [analysisForm, setAnalysisForm] = useState({
    name: "",
    code: "",
    category: "",
    description: "",
    unit: "",
    min_value: "",
    max_value: "",
    reference_standard: "",
    turnaround_days: "3",
    price: "",
  })

  // Group by category
  const productsByCategory = productTypes.reduce((acc, product) => {
    if (!acc[product.category]) {
      acc[product.category] = []
    }
    acc[product.category].push(product)
    return acc
  }, {} as Record<string, ProductType[]>)

  const analysesByCategory = analysisTypes.reduce((acc, analysis) => {
    if (!acc[analysis.category]) {
      acc[analysis.category] = []
    }
    acc[analysis.category].push(analysis)
    return acc
  }, {} as Record<string, AnalysisType[]>)

  const handleAddProduct = async () => {
    setLoading(true)
    try {
      const supabase = createClient()
      await supabase.from("product_types").insert({
        name: productForm.name,
        category: productForm.category,
        description: productForm.description || null,
      })
      setProductDialogOpen(false)
      setProductForm({ name: "", category: "", description: "" })
      router.refresh()
    } catch (error) {
      console.error("Error adding product type:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddAnalysis = async () => {
    setLoading(true)
    try {
      const supabase = createClient()
      await supabase.from("analysis_types").insert({
        name: analysisForm.name,
        code: analysisForm.code,
        category: analysisForm.category,
        description: analysisForm.description || null,
        unit: analysisForm.unit || null,
        min_value: analysisForm.min_value ? parseFloat(analysisForm.min_value) : null,
        max_value: analysisForm.max_value ? parseFloat(analysisForm.max_value) : null,
        reference_standard: analysisForm.reference_standard || null,
        turnaround_days: parseInt(analysisForm.turnaround_days) || 3,
        price: analysisForm.price ? parseFloat(analysisForm.price) : null,
      })
      setAnalysisDialogOpen(false)
      setAnalysisForm({
        name: "",
        code: "",
        category: "",
        description: "",
        unit: "",
        min_value: "",
        max_value: "",
        reference_standard: "",
        turnaround_days: "3",
        price: "",
      })
      router.refresh()
    } catch (error) {
      console.error("Error adding analysis type:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Configuracion del Sistema</h2>
        <p className="text-muted-foreground">
          Administra los tipos de productos y analisis del laboratorio
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{productTypes.length}</div>
                <p className="text-sm text-muted-foreground">Tipos de Producto</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <TestTube2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{analysisTypes.length}</div>
                <p className="text-sm text-muted-foreground">Tipos de Analisis</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {Object.keys(analysesByCategory).length}
                </div>
                <p className="text-sm text-muted-foreground">Categorias de Analisis</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products" className="space-y-6">
        <TabsList>
          <TabsTrigger value="products" className="gap-2">
            <Package className="h-4 w-4" />
            Tipos de Producto
          </TabsTrigger>
          <TabsTrigger value="analyses" className="gap-2">
            <TestTube2 className="h-4 w-4" />
            Tipos de Analisis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Tipos de Producto</CardTitle>
                <CardDescription>
                  Categorias de productos que el laboratorio puede analizar
                </CardDescription>
              </div>
              <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar Tipo
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nuevo Tipo de Producto</DialogTitle>
                    <DialogDescription>
                      Agrega una nueva categoria de producto
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="product-name">Nombre *</Label>
                      <Input
                        id="product-name"
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        placeholder="Ej: Cafe Verde"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="product-category">Categoria *</Label>
                      <Input
                        id="product-category"
                        value={productForm.category}
                        onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                        placeholder="Ej: Bebidas"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="product-description">Descripcion</Label>
                      <Textarea
                        id="product-description"
                        value={productForm.description}
                        onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                        placeholder="Descripcion del tipo de producto..."
                        rows={2}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setProductDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleAddProduct}
                      disabled={loading || !productForm.name || !productForm.category}
                    >
                      {loading ? "Guardando..." : "Guardar"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {Object.entries(productsByCategory).map(([category, products]) => (
                  <div key={category}>
                    <h4 className="mb-3 font-medium">{category}</h4>
                    <div className="flex flex-wrap gap-2">
                      {products.map((product) => (
                        <Badge key={product.id} variant="secondary" className="px-3 py-1">
                          {product.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analyses">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Tipos de Analisis</CardTitle>
                <CardDescription>
                  Pruebas y analisis disponibles en el laboratorio
                </CardDescription>
              </div>
              <Dialog open={analysisDialogOpen} onOpenChange={setAnalysisDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar Analisis
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Nuevo Tipo de Analisis</DialogTitle>
                    <DialogDescription>
                      Agrega un nuevo tipo de prueba al catalogo
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="analysis-name">Nombre *</Label>
                      <Input
                        id="analysis-name"
                        value={analysisForm.name}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, name: e.target.value })}
                        placeholder="Ej: Determinacion de Humedad"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-code">Codigo *</Label>
                      <Input
                        id="analysis-code"
                        value={analysisForm.code}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, code: e.target.value })}
                        placeholder="Ej: HUM-002"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-category">Categoria *</Label>
                      <Input
                        id="analysis-category"
                        value={analysisForm.category}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, category: e.target.value })}
                        placeholder="Ej: Fisicoquimico"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-unit">Unidad</Label>
                      <Input
                        id="analysis-unit"
                        value={analysisForm.unit}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, unit: e.target.value })}
                        placeholder="Ej: %, mg/kg, UFC/g"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-min">Valor Minimo</Label>
                      <Input
                        id="analysis-min"
                        type="number"
                        step="any"
                        value={analysisForm.min_value}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, min_value: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-max">Valor Maximo</Label>
                      <Input
                        id="analysis-max"
                        type="number"
                        step="any"
                        value={analysisForm.max_value}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, max_value: e.target.value })}
                        placeholder="100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-standard">Norma de Referencia</Label>
                      <Input
                        id="analysis-standard"
                        value={analysisForm.reference_standard}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, reference_standard: e.target.value })}
                        placeholder="Ej: AOAC 925.10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="analysis-days">Dias de Entrega</Label>
                      <Input
                        id="analysis-days"
                        type="number"
                        value={analysisForm.turnaround_days}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, turnaround_days: e.target.value })}
                        placeholder="3"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="analysis-price">Precio (COP)</Label>
                      <Input
                        id="analysis-price"
                        type="number"
                        value={analysisForm.price}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, price: e.target.value })}
                        placeholder="25000"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="analysis-description">Descripcion</Label>
                      <Textarea
                        id="analysis-description"
                        value={analysisForm.description}
                        onChange={(e) => setAnalysisForm({ ...analysisForm, description: e.target.value })}
                        placeholder="Descripcion del analisis..."
                        rows={2}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setAnalysisDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={handleAddAnalysis}
                      disabled={loading || !analysisForm.name || !analysisForm.code || !analysisForm.category}
                    >
                      {loading ? "Guardando..." : "Guardar"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Codigo</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Unidad</TableHead>
                      <TableHead>Rango</TableHead>
                      <TableHead>Norma</TableHead>
                      <TableHead>Dias</TableHead>
                      <TableHead>Precio</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analysisTypes.map((analysis) => (
                      <TableRow key={analysis.id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {analysis.code}
                        </TableCell>
                        <TableCell className="font-medium">{analysis.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{analysis.category}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {analysis.unit || "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {analysis.min_value !== null && analysis.max_value !== null
                            ? `${analysis.min_value} - ${analysis.max_value}`
                            : "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {analysis.reference_standard || "-"}
                        </TableCell>
                        <TableCell>{analysis.turnaround_days}</TableCell>
                        <TableCell>
                          {analysis.price ? `$${analysis.price.toLocaleString()}` : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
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
