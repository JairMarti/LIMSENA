import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { SampleDetail } from "@/components/lims/sample-detail"

interface Props {
  params: Promise<{ id: string }>
}

export default async function SampleDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: sample } = await supabase
    .from("samples")
    .select(`
      *,
      client:clients(*),
      product_type:product_types(*),
      sample_analyses(
        *,
        analysis_type:analysis_types(*),
        results:analysis_results(*)
      )
    `)
    .eq("id", id)
    .single()

  if (!sample) {
    notFound()
  }

  const { data: events } = await supabase
    .from("sample_events")
    .select("*")
    .eq("sample_id", id)
    .order("created_at", { ascending: false })

  const { data: reports } = await supabase
    .from("reports")
    .select("*")
    .eq("sample_id", id)
    .order("generated_at", { ascending: false })

  return (
    <SampleDetail
      sample={sample}
      events={events || []}
      reports={reports || []}
    />
  )
}
