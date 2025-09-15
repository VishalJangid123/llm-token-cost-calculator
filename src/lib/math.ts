import type { PricingRow, Workload, CalculationRow } from '@/types'

function applyGranularity(units1k: number, granularity: number | undefined, rounding: 'ceil'|'exact') {
  if (rounding === 'exact' || !granularity || granularity <= 1) return units1k
  const block = granularity / 1000 // tokens -> 1k units
  return Math.ceil(units1k / block) * block
}

export function computeRows(pricing: PricingRow[], w: Workload): CalculationRow[] {
  const retryMult = 1 + (w.retries_pct || 0) / 100

  const totalInTokens  = (w.prompt_tokens * w.messages_per_request) + (w.tool_calls_per_request * w.tool_call_tokens)
  const totalOutTokens = (w.completion_tokens * w.messages_per_request)

  const in1k  = (totalInTokens  * retryMult) / 1000
  const out1k = (totalOutTokens * retryMult) / 1000

  const rows = pricing.map(p => {
    const inGran  = w.override_input_granularity ?? p.input_granularity
    const outGran = w.override_output_granularity ?? p.output_granularity

    const billedIn1k  = applyGranularity(in1k,  inGran,  w.rounding_mode)
    const billedOut1k = applyGranularity(out1k, outGran, w.rounding_mode)

    const costIn  = billedIn1k  * p.in_per_1k
    const costOut = billedOut1k * p.out_per_1k
    const cpr = costIn + costOut
    const grand = cpr * w.requests

    const exceeds = p.context_limit
      ? (w.prompt_tokens + w.completion_tokens) > p.context_limit
      : false

    return {
      provider: p.provider,
      model: p.model,
      context_limit: p.context_limit,
      billed_in_1k: +billedIn1k.toFixed(6),
      billed_out_1k: +billedOut1k.toFixed(6),
      cost_in: +costIn.toFixed(6),
      cost_out: +costOut.toFixed(6),
      cost_per_request: +cpr.toFixed(6),
      requests: w.requests,
      grand_total: +grand.toFixed(6),
      notes: p.notes,
      exceeds_context: exceeds,
    }
  })

  return rows.sort((a,b)=> a.grand_total - b.grand_total)
}
