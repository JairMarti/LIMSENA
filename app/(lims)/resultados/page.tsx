import { createClient } from "@/lib/supabase/server"
import { ResultsOverview } from "@/components/lims/results-overview"

export default async function ResultadosPage() {
  const supabase = await createClient()

  const { data: results } = await supabase
    .from("analysis_results")
    .select(`
      *,
      sample_analysis:sample_analyses(
        *,
        sample:samples(
          id,
          sample_code,
          product_name,
          status,
          client:clients(name, company)
        ),
        analysis_type:analysis_types(*)
      )
    `)
    .order("created_at", { ascending: false })
    .limit(100)

  const { data: reports } = await supabase
    .from("reports")
    .select(`
      *,
      sample:samples(
        id,
        sample_code,
        product_name,
        client:clients(name, company)
      )
    `)
    .order("generated_at", { ascending: false })
    .limit(50)

  return <ResultsOverview results={results || []} reports={reports || []} />
}
