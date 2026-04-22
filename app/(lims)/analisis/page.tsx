import { createClient } from "@/lib/supabase/server"
import { AnalysisManager } from "@/components/lims/analysis-manager"

export default async function AnalisisPage() {
  const supabase = await createClient()

  const { data: analyses } = await supabase
    .from("sample_analyses")
    .select(`
      *,
      sample:samples(
        id,
        sample_code,
        product_name,
        priority,
        client:clients(name, company)
      ),
      analysis_type:analysis_types(*),
      results:analysis_results(*)
    `)
    .order("created_at", { ascending: false })

  return <AnalysisManager analyses={analyses || []} />
}
