export interface Client {
  id: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  address: string | null
  created_at: string
  updated_at: string
}

export interface ProductType {
  id: string
  name: string
  category: string
  description: string | null
  created_at: string
}

export interface AnalysisType {
  id: string
  name: string
  code: string
  category: string
  description: string | null
  unit: string | null
  min_value: number | null
  max_value: number | null
  reference_standard: string | null
  turnaround_days: number
  price: number | null
  created_at: string
}

export interface Sample {
  id: string
  sample_code: string
  client_id: string | null
  product_type_id: string | null
  product_name: string
  batch_number: string | null
  reception_date: string
  collection_date: string | null
  expiry_date: string | null
  quantity: string | null
  storage_condition: string | null
  status: SampleStatus
  priority: SamplePriority
  notes: string | null
  received_by: string | null
  created_at: string
  updated_at: string
  // Relations
  client?: Client
  product_type?: ProductType
  sample_analyses?: SampleAnalysis[]
}

export type SampleStatus = 'received' | 'in_analysis' | 'completed' | 'approved' | 'rejected' | 'on_hold'
export type SamplePriority = 'low' | 'normal' | 'high' | 'urgent'

export interface SampleAnalysis {
  id: string
  sample_id: string
  analysis_type_id: string
  status: AnalysisStatus
  assigned_to: string | null
  started_at: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  // Relations
  analysis_type?: AnalysisType
  results?: AnalysisResult[]
}

export type AnalysisStatus = 'pending' | 'in_progress' | 'completed' | 'verified' | 'cancelled'

export interface AnalysisResult {
  id: string
  sample_analysis_id: string
  value: number | null
  text_value: string | null
  unit: string | null
  is_compliant: boolean | null
  observations: string | null
  analyst: string | null
  verified_by: string | null
  verified_at: string | null
  created_at: string
  updated_at: string
}

export interface SampleEvent {
  id: string
  sample_id: string
  event_type: string
  description: string
  performed_by: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface Report {
  id: string
  sample_id: string
  report_number: string
  report_type: string
  generated_at: string
  generated_by: string | null
  notes: string | null
  created_at: string
}

export interface DashboardStats {
  totalSamples: number
  samplesInAnalysis: number
  completedToday: number
  pendingAnalyses: number
  recentSamples: Sample[]
  analysisByCategory: { category: string; count: number }[]
  samplesByStatus: { status: string; count: number }[]
}
