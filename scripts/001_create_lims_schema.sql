-- ============================================
-- LIMS Schema - AgroLab
-- ============================================

-- Extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CLIENTES
-- ============================================
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  company VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TIPOS DE PRODUCTO
-- ============================================
CREATE TABLE IF NOT EXISTS product_types (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- CATEGORIAS DE ANALISIS
-- ============================================
CREATE TABLE IF NOT EXISTS analysis_categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TIPOS DE ANALISIS
-- ============================================
CREATE TABLE IF NOT EXISTS analysis_types (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  category VARCHAR(255) NOT NULL,
  description TEXT,
  unit VARCHAR(50),
  min_value DECIMAL(10,4),
  max_value DECIMAL(10,4),
  reference_standard VARCHAR(255),
  turnaround_days INTEGER DEFAULT 1,
  price DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- MUESTRAS
-- ============================================
CREATE TABLE IF NOT EXISTS samples (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sample_code VARCHAR(100) UNIQUE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  product_type_id UUID REFERENCES product_types(id) ON DELETE SET NULL,
  product_name VARCHAR(255),
  batch_number VARCHAR(100),
  collection_date DATE,
  received_date DATE DEFAULT CURRENT_DATE,
  status VARCHAR(50) DEFAULT 'recibida',
  priority VARCHAR(20) DEFAULT 'normal',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ANALISIS (asignados a muestras)
-- ============================================
CREATE TABLE IF NOT EXISTS analyses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sample_id UUID REFERENCES samples(id) ON DELETE CASCADE,
  analysis_type_id UUID REFERENCES analysis_types(id) ON DELETE SET NULL,
  status VARCHAR(50) DEFAULT 'pendiente',
  assigned_to VARCHAR(255),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  due_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- RESULTADOS
-- ============================================
CREATE TABLE IF NOT EXISTS results (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  analysis_id UUID REFERENCES analyses(id) ON DELETE CASCADE,
  value DECIMAL(10,4),
  text_value TEXT,
  unit VARCHAR(50),
  is_within_range BOOLEAN,
  notes TEXT,
  recorded_by VARCHAR(255),
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDICES para mejor rendimiento
-- ============================================
CREATE INDEX IF NOT EXISTS idx_samples_client_id ON samples(client_id);
CREATE INDEX IF NOT EXISTS idx_samples_status ON samples(status);
CREATE INDEX IF NOT EXISTS idx_analyses_sample_id ON analyses(sample_id);
CREATE INDEX IF NOT EXISTS idx_analyses_status ON analyses(status);
CREATE INDEX IF NOT EXISTS idx_results_analysis_id ON results(analysis_id);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);