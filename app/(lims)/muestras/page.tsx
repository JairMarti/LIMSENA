import { createClient } from "@/lib/supabase/server"
import { SamplesTable } from "@/components/lims/samples-table"

export default async function MuestrasPage() {
  const supabase = await createClient()

  const { data: samples } = await supabase
    .from("samples")
    .select(`
      *,
      client:clients(*),
      product_type:product_types(*),
      sample_analyses(
        *,
        analysis_type:analysis_types(*)
      )
    `)
    .order("reception_date", { ascending: false })

  return <SamplesTable samples={samples || []} />
}
