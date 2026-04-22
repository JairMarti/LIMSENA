-- Seed data for LIMS

-- Insertar tipos de producto agroindustrial
INSERT INTO product_types (name, category, description) VALUES
  ('Maíz', 'granos', 'Grano de maíz para consumo o procesamiento'),
  ('Trigo', 'granos', 'Grano de trigo para panificación'),
  ('Soja', 'granos', 'Grano de soja para extracción de aceite'),
  ('Arroz', 'granos', 'Arroz en sus diferentes variedades'),
  ('Café', 'granos', 'Granos de café verde o tostado'),
  ('Manzana', 'frutas', 'Manzanas frescas de diferentes variedades'),
  ('Naranja', 'frutas', 'Cítricos para consumo fresco o jugo'),
  ('Uva', 'frutas', 'Uvas para consumo o vinificación'),
  ('Tomate', 'hortalizas', 'Tomates frescos o para procesamiento'),
  ('Papa', 'hortalizas', 'Papa para consumo o procesamiento industrial'),
  ('Leche Cruda', 'lacteos', 'Leche sin procesar'),
  ('Queso', 'lacteos', 'Productos lácteos fermentados'),
  ('Yogurt', 'lacteos', 'Leche fermentada con cultivos lácticos'),
  ('Carne Bovina', 'carnes', 'Carne de res en diferentes cortes'),
  ('Carne Porcina', 'carnes', 'Carne de cerdo en diferentes presentaciones'),
  ('Pollo', 'carnes', 'Carne de ave'),
  ('Aceite de Oliva', 'aceites', 'Aceite extraído de aceitunas'),
  ('Aceite de Girasol', 'aceites', 'Aceite vegetal de semilla de girasol'),
  ('Miel', 'otros', 'Miel de abeja natural'),
  ('Azúcar', 'otros', 'Azúcar refinada o sin refinar')
ON CONFLICT DO NOTHING;

-- Insertar tipos de análisis comunes en laboratorio agroindustrial
INSERT INTO analysis_types (name, code, category, description, unit, min_value, max_value, reference_standard, turnaround_days, price) VALUES
  -- Análisis Fisicoquímicos
  ('Humedad', 'HUM-001', 'fisicoquimico', 'Determinación del contenido de agua', '%', 0, 100, 'NMX-F-083-1986', 1, 50.00),
  ('Proteína Total', 'PROT-001', 'fisicoquimico', 'Determinación de proteína por método Kjeldahl', '%', 0, 100, 'AOAC 920.87', 2, 85.00),
  ('Grasa Total', 'GRAS-001', 'fisicoquimico', 'Extracto etéreo por método Soxhlet', '%', 0, 100, 'AOAC 920.39', 2, 75.00),
  ('Cenizas', 'CEN-001', 'fisicoquimico', 'Residuo mineral fijo', '%', 0, 100, 'AOAC 923.03', 2, 55.00),
  ('Fibra Cruda', 'FIB-001', 'fisicoquimico', 'Contenido de fibra dietética', '%', 0, 100, 'AOAC 962.09', 2, 70.00),
  ('pH', 'PH-001', 'fisicoquimico', 'Potencial de hidrógeno', 'unidades pH', 0, 14, 'AOAC 981.12', 1, 25.00),
  ('Acidez Titulable', 'ACID-001', 'fisicoquimico', 'Acidez expresada como ácido predominante', '%', 0, 100, 'AOAC 942.15', 1, 35.00),
  ('Sólidos Totales', 'SOL-001', 'fisicoquimico', 'Contenido de sólidos totales', '%', 0, 100, 'AOAC 925.23', 1, 45.00),
  ('Grados Brix', 'BRIX-001', 'fisicoquimico', 'Contenido de azúcares solubles', '°Brix', 0, 100, 'AOAC 932.12', 1, 25.00),
  ('Índice de Peróxido', 'PEROX-001', 'fisicoquimico', 'Oxidación de grasas', 'meq O2/kg', 0, 100, 'AOAC 965.33', 2, 65.00),
  ('Índice de Acidez', 'IACID-001', 'fisicoquimico', 'Acidez libre en aceites', 'mg KOH/g', 0, 10, 'AOAC 940.28', 1, 55.00),
  
  -- Análisis Microbiológicos
  ('Coliformes Totales', 'COLI-001', 'microbiologico', 'Recuento de coliformes totales', 'UFC/g', 0, NULL, 'NOM-113-SSA1-1994', 3, 95.00),
  ('Coliformes Fecales', 'COLIF-001', 'microbiologico', 'Recuento de coliformes fecales', 'UFC/g', 0, NULL, 'NOM-113-SSA1-1994', 3, 95.00),
  ('E. coli', 'ECOLI-001', 'microbiologico', 'Detección de Escherichia coli', 'UFC/g', 0, NULL, 'NOM-145-SSA1-1995', 3, 110.00),
  ('Salmonella', 'SAL-001', 'microbiologico', 'Detección de Salmonella spp.', 'Presencia/25g', NULL, NULL, 'NOM-114-SSA1-1994', 5, 150.00),
  ('Hongos y Levaduras', 'HONG-001', 'microbiologico', 'Recuento de mohos y levaduras', 'UFC/g', 0, NULL, 'NOM-111-SSA1-1994', 5, 85.00),
  ('Mesófilos Aerobios', 'MESO-001', 'microbiologico', 'Cuenta total de bacterias', 'UFC/g', 0, NULL, 'NOM-092-SSA1-1994', 3, 80.00),
  ('Staphylococcus aureus', 'STAPH-001', 'microbiologico', 'Recuento de S. aureus', 'UFC/g', 0, NULL, 'NOM-115-SSA1-1994', 3, 120.00),
  
  -- Análisis Organolépticos
  ('Evaluación Sensorial', 'SENS-001', 'organoleptico', 'Evaluación de características sensoriales', 'Puntuación', 0, 100, 'ISO 6658:2017', 1, 60.00),
  ('Color', 'COL-001', 'organoleptico', 'Determinación instrumental de color', 'Unidades L*a*b*', NULL, NULL, 'CIE L*a*b*', 1, 40.00),
  ('Textura', 'TEXT-001', 'organoleptico', 'Análisis de perfil de textura', 'N', NULL, NULL, 'ISO 11036:2020', 1, 55.00),
  
  -- Análisis de Contaminantes
  ('Aflatoxinas', 'AFLA-001', 'contaminantes', 'Determinación de aflatoxinas totales', 'ppb', 0, 20, 'NOM-188-SSA1-2002', 5, 200.00),
  ('Pesticidas Organoclorados', 'PEST-001', 'contaminantes', 'Residuos de pesticidas', 'mg/kg', 0, NULL, 'EN 15662:2008', 7, 350.00),
  ('Metales Pesados', 'MET-001', 'contaminantes', 'Plomo, cadmio, arsénico, mercurio', 'mg/kg', 0, NULL, 'AOAC 999.10', 5, 280.00)
ON CONFLICT DO NOTHING;

-- Insertar algunos clientes de ejemplo
INSERT INTO clients (name, company, email, phone, address) VALUES
  ('Juan Pérez', 'Agrícola El Sol S.A.', 'jperez@agricolasol.com', '+52 555 123 4567', 'Av. Principal 123, Ciudad'),
  ('María García', 'Procesadora del Valle', 'mgarcia@provalle.com', '+52 555 234 5678', 'Calle Industrial 456, Zona Industrial'),
  ('Carlos López', 'Lácteos del Norte', 'clopez@lacteosdn.com', '+52 555 345 6789', 'Km 5 Carretera Norte, Rancho Nuevo'),
  ('Ana Martínez', 'Frutas Selectas', 'amartinez@frutaselect.com', '+52 555 456 7890', 'Mercado Central Local 78'),
  ('Roberto Sánchez', 'Cárnicos Premium', 'rsanchez@carnicosprem.com', '+52 555 567 8901', 'Parque Industrial Sur, Nave 12')
ON CONFLICT DO NOTHING;
