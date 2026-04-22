import { createClient } from "@/lib/supabase/server"
import { TraceabilityView } from "@/components/lims/traceability-view"

export default async function TrazabilidadPage() {
  const supabase = await createClient()

  const { data: events } = await supabase
    .from("sample_events")
    .select(`
      *,
      sample:samples(
        id,
        sample_code,
        product_name,
        status,
        client:clients(name, company)
      )
    `)
    .order("created_at", { ascending: false })
    .limit(200)

  const { data: samples } = await supabase
    .from("samples")
    .select(`
      id,
      sample_code,
      product_name,
      status,
      client:clients(name, company)
    `)
    .order("reception_date", { ascending: false })
    .limit(100)

  return <TraceabilityView events={events || []} samples={samples || []} />
}
