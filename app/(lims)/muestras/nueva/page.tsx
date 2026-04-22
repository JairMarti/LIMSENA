import { createClient } from "@/lib/supabase/server"
import { NewSampleForm } from "@/components/lims/new-sample-form"

export default async function NuevaMuestraPage() {
  const supabase = await createClient()

  const [{ data: clients }, { data: productTypes }, { data: analysisTypes }] = await Promise.all([
    supabase.from("clients").select("*").order("name"),
    supabase.from("product_types").select("*").order("category, name"),
    supabase.from("analysis_types").select("*").order("category, name"),
  ])

  return (
    <NewSampleForm
      clients={clients || []}
      productTypes={productTypes || []}
      analysisTypes={analysisTypes || []}
    />
  )
}
