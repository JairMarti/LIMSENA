import { createClient } from "@/lib/supabase/server"
import { DashboardContent } from "@/components/lims/dashboard-content"

export default async function DashboardPage() {
  const supabase = await createClient()

  // Fetch dashboard stats
  const [
    { count: totalSamples },
    { count: samplesInAnalysis },
    { count: pendingAnalyses },
    { data: recentSamples },
    { data: analysisByCategory },
    { data: samplesByStatus },
  ] = await Promise.all([
    supabase.from("samples").select("*", { count: "exact", head: true }),
    supabase.from("samples").select("*", { count: "exact", head: true }).eq("status", "in_analysis"),
    supabase.from("sample_analyses").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("samples")
      .select(`
        *,
        client:clients(*),
        product_type:product_types(*)
      `)
      .order("reception_date", { ascending: false })
      .limit(5),
    supabase
      .from("analysis_types")
      .select("category"),
    supabase
      .from("samples")
      .select("status"),
  ])

  // Count completed today
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const { count: completedToday } = await supabase
    .from("samples")
    .select("*", { count: "exact", head: true })
    .eq("status", "completed")
    .gte("updated_at", today.toISOString())

  // Process category counts
  const categoryMap = new Map<string, number>()
  analysisByCategory?.forEach((item) => {
    const count = categoryMap.get(item.category) || 0
    categoryMap.set(item.category, count + 1)
  })
  const categoryData = Array.from(categoryMap.entries()).map(([category, count]) => ({
    category,
    count,
  }))

  // Process status counts
  const statusMap = new Map<string, number>()
  samplesByStatus?.forEach((item) => {
    const count = statusMap.get(item.status) || 0
    statusMap.set(item.status, count + 1)
  })
  const statusData = Array.from(statusMap.entries()).map(([status, count]) => ({
    status,
    count,
  }))

  const stats = {
    totalSamples: totalSamples || 0,
    samplesInAnalysis: samplesInAnalysis || 0,
    completedToday: completedToday || 0,
    pendingAnalyses: pendingAnalyses || 0,
    recentSamples: recentSamples || [],
    analysisByCategory: categoryData,
    samplesByStatus: statusData,
  }

  return <DashboardContent stats={stats} />
}
