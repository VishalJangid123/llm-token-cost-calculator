export type Unit = 'tokens' | 'chars' | 'images' | 'seconds_audio'

export type PricingRow = {
  provider: string
  model: string
  unit: Unit
  in_per_1k: number
  out_per_1k: number
  input_granularity?: number
  output_granularity?: number
  context_limit?: number
  notes?: string
}

export type Workload = {
  prompt_tokens: number
  completion_tokens: number
  messages_per_request: number
  requests: number
  retries_pct: number
  tool_calls_per_request: number
  tool_call_tokens: number
  rounding_mode: 'ceil' | 'exact'
  override_input_granularity?: number | null
  override_output_granularity?: number | null
}

export type CalculationRow = {
  provider: string
  model: string
  context_limit?: number
  billed_in_1k: number
  billed_out_1k: number
  cost_in: number
  cost_out: number
  cost_per_request: number
  requests: number
  grand_total: number
  notes?: string
  exceeds_context?: boolean
}
