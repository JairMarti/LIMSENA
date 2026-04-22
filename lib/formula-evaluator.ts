// Formula evaluator for laboratory calculations
// Safely evaluates mathematical expressions with provided variables

export interface FormulaVariable {
  name: string
  label: string
  type: "number" | "text"
  default?: number
}

export interface AnalysisFormula {
  id: string
  product_type_id: string
  analysis_type_id: string
  formula_name: string
  formula_expression: string
  variables: FormulaVariable[]
  description?: string
  reference_method?: string
}

/**
 * Safely evaluates a mathematical formula expression with provided variable values
 * @param expression - The formula expression (e.g., "((a - b) / a) * 100")
 * @param variables - Object containing variable names and their values
 * @returns The calculated result or null if evaluation fails
 */
export function evaluateFormula(
  expression: string,
  variables: Record<string, number>
): number | null {
  try {
    // Replace variable names with their values
    let evalExpression = expression

    // Sort variable names by length (descending) to avoid partial replacements
    const sortedVarNames = Object.keys(variables).sort((a, b) => b.length - a.length)

    for (const varName of sortedVarNames) {
      const value = variables[varName]
      if (typeof value !== "number" || isNaN(value)) {
        return null
      }
      // Use word boundary to ensure exact matches
      const regex = new RegExp(`\\b${varName}\\b`, "g")
      evalExpression = evalExpression.replace(regex, value.toString())
    }

    // Validate that the expression only contains safe characters
    // Allow: numbers, operators, parentheses, decimal points, spaces
    if (!/^[\d\s+\-*/().]+$/.test(evalExpression)) {
      console.error("Invalid characters in expression:", evalExpression)
      return null
    }

    // Use Function constructor for safer evaluation than eval()
    const result = new Function(`return (${evalExpression})`)()

    if (typeof result !== "number" || isNaN(result) || !isFinite(result)) {
      return null
    }

    // Round to 5 decimal places
    return Math.round(result * 100000) / 100000
  } catch (error) {
    console.error("Error evaluating formula:", error)
    return null
  }
}

/**
 * Validates that all required variables have values
 */
export function validateFormulaInputs(
  formula: AnalysisFormula,
  values: Record<string, string>
): { valid: boolean; missing: string[] } {
  const missing: string[] = []

  for (const variable of formula.variables) {
    const value = values[variable.name]
    if (!value && variable.default === undefined) {
      missing.push(variable.label)
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  }
}

/**
 * Prepares variable values for formula evaluation
 * Applies defaults and converts to numbers
 */
export function prepareFormulaValues(
  formula: AnalysisFormula,
  inputValues: Record<string, string>
): Record<string, number> {
  const values: Record<string, number> = {}

  for (const variable of formula.variables) {
    const inputValue = inputValues[variable.name]
    if (inputValue && inputValue.trim() !== "") {
      values[variable.name] = parseFloat(inputValue)
    } else if (variable.default !== undefined) {
      values[variable.name] = variable.default
    }
  }

  return values
}

/**
 * Default formulas for common analyses
 * Used when no custom formula is defined in the database
 */
export const DEFAULT_FORMULAS: Record<string, Omit<AnalysisFormula, "id" | "product_type_id" | "analysis_type_id">> = {
  "HUM-001": {
    formula_name: "Humedad por Secado",
    formula_expression: "((peso_inicial - peso_final) / peso_inicial) * 100",
    variables: [
      { name: "peso_inicial", label: "Peso inicial (g)", type: "number" },
      { name: "peso_final", label: "Peso final (g)", type: "number" },
    ],
    description: "Determinación de humedad por diferencia de peso",
    reference_method: "NTC 529 / AOAC 925.10",
  },
  "PRO-001": {
    formula_name: "Proteína Kjeldahl",
    formula_expression: "((volumen_muestra - volumen_blanco) * normalidad_acido * 14.007 * factor_conversion / peso_muestra) * 100",
    variables: [
      { name: "volumen_muestra", label: "Vol. HCl muestra (mL)", type: "number" },
      { name: "volumen_blanco", label: "Vol. HCl blanco (mL)", type: "number" },
      { name: "normalidad_acido", label: "Normalidad HCl (N)", type: "number", default: 0.1 },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
      { name: "factor_conversion", label: "Factor conversión", type: "number", default: 6.25 },
    ],
    description: "Determinación de nitrógeno total por método Kjeldahl",
    reference_method: "AOAC 2001.11",
  },
  "GRA-001": {
    formula_name: "Grasa Cruda Soxhlet",
    formula_expression: "((peso_matraz_grasa - peso_matraz_vacio) / peso_muestra) * 100",
    variables: [
      { name: "peso_matraz_grasa", label: "Peso matraz con grasa (g)", type: "number" },
      { name: "peso_matraz_vacio", label: "Peso matraz vacío (g)", type: "number" },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
    ],
    description: "Extracción de grasa con éter de petróleo",
    reference_method: "AOAC 920.39",
  },
  "CEN-001": {
    formula_name: "Cenizas por Calcinación",
    formula_expression: "((peso_crisol_cenizas - peso_crisol_vacio) / peso_muestra) * 100",
    variables: [
      { name: "peso_crisol_cenizas", label: "Peso crisol con cenizas (g)", type: "number" },
      { name: "peso_crisol_vacio", label: "Peso crisol vacío (g)", type: "number" },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
    ],
    description: "Incineración a 550°C hasta peso constante",
    reference_method: "AOAC 923.03",
  },
  "FIB-001": {
    formula_name: "Fibra Cruda",
    formula_expression: "((peso_crisol_fibra - peso_crisol_cenizas) / peso_muestra) * 100",
    variables: [
      { name: "peso_crisol_fibra", label: "Peso crisol con fibra (g)", type: "number" },
      { name: "peso_crisol_cenizas", label: "Peso crisol con cenizas (g)", type: "number" },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
    ],
    description: "Digestión ácida y alcalina secuencial",
    reference_method: "AOAC 962.09",
  },
  "PH-001": {
    formula_name: "pH Potenciométrico",
    formula_expression: "lectura_ph",
    variables: [
      { name: "lectura_ph", label: "Lectura pH", type: "number" },
    ],
    description: "Medición directa con potenciómetro",
    reference_method: "AOAC 981.12",
  },
  "ACI-001": {
    formula_name: "Acidez Titulable",
    formula_expression: "(volumen_naoh * normalidad_naoh * 90.08 / volumen_muestra) * 100",
    variables: [
      { name: "volumen_naoh", label: "Vol. NaOH gastado (mL)", type: "number" },
      { name: "normalidad_naoh", label: "Normalidad NaOH (N)", type: "number", default: 0.1 },
      { name: "volumen_muestra", label: "Vol. muestra (mL)", type: "number", default: 10 },
    ],
    description: "Titulación con NaOH y fenolftaleína",
    reference_method: "NTC 4623",
  },
  "BRX-001": {
    formula_name: "Sólidos Solubles (Brix)",
    formula_expression: "lectura_refractometro + correccion_temperatura",
    variables: [
      { name: "lectura_refractometro", label: "Lectura refractómetro (°Brix)", type: "number" },
      { name: "correccion_temperatura", label: "Corrección temperatura", type: "number", default: 0 },
    ],
    description: "Lectura directa en refractómetro",
    reference_method: "AOAC 932.12",
  },
  "PER-001": {
    formula_name: "Índice de Peróxido",
    formula_expression: "((volumen_muestra - volumen_blanco) * normalidad_tiosulfato * 1000) / peso_muestra",
    variables: [
      { name: "volumen_muestra", label: "Vol. tiosulfato muestra (mL)", type: "number" },
      { name: "volumen_blanco", label: "Vol. tiosulfato blanco (mL)", type: "number" },
      { name: "normalidad_tiosulfato", label: "Normalidad Na2S2O3 (N)", type: "number", default: 0.01 },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
    ],
    description: "Titulación yodométrica",
    reference_method: "AOAC 965.33",
  },
  "IAC-001": {
    formula_name: "Índice de Acidez",
    formula_expression: "(volumen_koh * normalidad_koh * 56.1) / peso_muestra",
    variables: [
      { name: "volumen_koh", label: "Vol. KOH gastado (mL)", type: "number" },
      { name: "normalidad_koh", label: "Normalidad KOH (N)", type: "number", default: 0.1 },
      { name: "peso_muestra", label: "Peso muestra (g)", type: "number" },
    ],
    description: "Titulación con KOH alcohólico",
    reference_method: "AOAC 940.28",
  },
  "RAM-001": {
    formula_name: "Recuento en Placa",
    formula_expression: "(colonias_contadas * factor_dilucion) / volumen_inoculo",
    variables: [
      { name: "colonias_contadas", label: "Colonias contadas", type: "number" },
      { name: "factor_dilucion", label: "Factor dilución", type: "number", default: 1 },
      { name: "volumen_inoculo", label: "Vol. inóculo (mL)", type: "number", default: 1 },
    ],
    description: "Recuento estándar de colonias en placa",
    reference_method: "ISO 4833",
  },
  "COL-001": {
    formula_name: "NMP Coliformes",
    formula_expression: "nmp_tabla",
    variables: [
      { name: "nmp_tabla", label: "Valor NMP de tabla", type: "number" },
    ],
    description: "Número más probable según tabla estadística",
    reference_method: "AOAC 966.24",
  },
  "ECO-001": {
    formula_name: "Recuento E. coli",
    formula_expression: "(colonias_contadas * factor_dilucion) / volumen_inoculo",
    variables: [
      { name: "colonias_contadas", label: "Colonias contadas", type: "number" },
      { name: "factor_dilucion", label: "Factor dilución", type: "number", default: 1 },
      { name: "volumen_inoculo", label: "Vol. inóculo (mL)", type: "number", default: 1 },
    ],
    description: "Recuento de colonias características",
    reference_method: "ISO 16649",
  },
  "MOL-001": {
    formula_name: "Recuento Mohos y Levaduras",
    formula_expression: "(colonias_contadas * factor_dilucion) / volumen_inoculo",
    variables: [
      { name: "colonias_contadas", label: "Colonias contadas", type: "number" },
      { name: "factor_dilucion", label: "Factor dilución", type: "number", default: 1 },
      { name: "volumen_inoculo", label: "Vol. inóculo (mL)", type: "number", default: 1 },
    ],
    description: "Recuento de mohos y levaduras en placa",
    reference_method: "ISO 21527",
  },
}
