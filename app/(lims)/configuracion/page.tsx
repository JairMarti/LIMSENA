import { createClient } from "@/lib/supabase/server"
import { ConfigurationView } from "@/components/lims/configuration-view"

export default async function ConfiguracionPage() {
  const supabase = await createClient()

  const [{ data: productTypes }, { data: analysisTypes }] = await Promise.all([
    supabase.from("product_types").select("*").order("category, name"),
    supabase.from("analysis_types").select("*").order("category, name"),
  ])

  return (
    <ConfigurationView
      productTypes={productTypes || []}
      analysisTypes={analysisTypes || []}
    />
  )
}
