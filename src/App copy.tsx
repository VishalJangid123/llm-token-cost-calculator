import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

import Papa from 'papaparse'
import { z } from 'zod'

import type { PricingRow, Workload } from '@/types'
import { computeRows } from '@/lib/math'

// --- Zod schema for CSV rows ---
const PricingRowSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  unit: z.enum(['tokens','chars','images','seconds_audio']).default('tokens'),
  in_per_1k: z.coerce.number().nonnegative(),
  out_per_1k: z.coerce.number().nonnegative(),
  input_granularity: z.coerce.number().positive().optional().or(z.literal(NaN)).transform(v=>Number.isNaN(v)?undefined:v),
  output_granularity: z.coerce.number().positive().optional().or(z.literal(NaN)).transform(v=>Number.isNaN(v)?undefined:v),
  context_limit: z.coerce.number().positive().optional().or(z.literal(NaN)).transform(v=>Number.isNaN(v)?undefined:v),
  notes: z.string().optional(),
})
type RowInput = z.input<typeof PricingRowSchema>

// --- Sample pricing (placeholder; replace via CSV import) ---
const SAMPLE: PricingRow[] = [
  { provider:'OpenAI',    model:'gpt-4o-mini',        unit:'tokens', in_per_1k:0.00015, out_per_1k:0.0006,  context_limit:128000,  notes:'Corrected per 1k' },
  { provider:'OpenAI',    model:'gpt-4.1',            unit:'tokens', in_per_1k:0.00025, out_per_1k:0.002,   context_limit:128000,  notes:'Corrected per 1k' },
  { provider:'Anthropic', model:'claude-3-5-sonnet',  unit:'tokens', in_per_1k:0.003,   out_per_1k:0.015,   context_limit:200000,  notes:'Corrected per 1k' },
  { provider:'Google',    model:'gemini-1.5-pro',     unit:'tokens', in_per_1k:0.00125, out_per_1k:0.005,   context_limit:1000000, notes:'Corrected per 1k (≤128k prompt tier)' },
]

export default function App() {
  // --- state ---
  const [pricingSource, setPricingSource] = useState('Built-in sample')
  const [pricing, setPricing] = useState<PricingRow[]>(SAMPLE)
  const [selected, setSelected] = useState<{provider:string; model:string}[]>([])
  const [results, setResults] = useState<any[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const [workload, setWorkload] = useState<Workload>({
    prompt_tokens: 2000,
    completion_tokens: 800,
    messages_per_request: 1,
    requests: 1000,
    retries_pct: 5,
    tool_calls_per_request: 0,
    tool_call_tokens: 0,
    rounding_mode: 'ceil',
    override_input_granularity: null,
    override_output_granularity: null,
  })

  // --- derived ---
  const modelOptions = useMemo(()=> pricing.map(p=> ({ provider:p.provider, model:p.model })), [pricing])
  const activePricing = useMemo(()=>{
    if (!selected.length) return []
    const keyset = new Set(selected.map(s=> s.provider+'::'+s.model))
    return pricing.filter(p => keyset.has(p.provider+'::'+p.model))
  }, [selected, pricing])

  // --- actions ---
  function addSelected(v: {provider:string; model:string}) {
    setSelected(s => s.find(x=> x.provider===v.provider && x.model===v.model) ? s : [...s, v])
  }
  function removeSelected(v: {provider:string; model:string}) {
    setSelected(s => s.filter(x=> !(x.provider===v.provider && x.model===v.model)))
  }
  function calculate() {
    setResults(computeRows(activePricing, workload))
  }
  function clearAll() {
    setSelected([])
    setResults([])
  }

  function importPricing() {
    fileRef.current?.click()
  }
  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    Papa.parse<RowInput>(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, errors }) => {
        if (errors.length) {
          alert('CSV parse error: ' + errors[0].message)
          return
        }
        const validated: PricingRow[] = []
        for (const d of data) {
          const parsed = PricingRowSchema.safeParse(d)
          if (!parsed.success) {
            alert('Invalid row: ' + JSON.stringify(parsed.error.issues[0], null, 2))
            return
          }
          const v = parsed.data
          validated.push({
            provider: v.provider,
            model: v.model,
            unit: v.unit,
            in_per_1k: v.in_per_1k,
            out_per_1k: v.out_per_1k,
            input_granularity: v.input_granularity,
            output_granularity: v.output_granularity,
            context_limit: v.context_limit,
            notes: v.notes,
          })
        }
        setPricing(validated)
        setPricingSource(file.name)
        setSelected([])
        setResults([])
      }
    })
    e.target.value = ''
  }

  function exportResultsCsv() {
    if (!results.length) return
    const headers = Object.keys(results[0])
    const csv = [headers.join(',')]
      .concat(results.map((r:any)=> headers.map(h=> r[h]).join(',')))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'llm_cost_results.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />

      {/* HEADER */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-3">
          <h1 className="text-lg font-semibold">Tokonometer</h1>
          <Separator orientation="vertical" className="h-6" />
          <div className="ml-auto flex items-center gap-2">
            <Button variant="secondary" onClick={importPricing}>Import Pricing CSV</Button>
            <Button variant="secondary" onClick={exportResultsCsv}>Download Results</Button>
            <Button variant="outline" onClick={clearAll}>Reset</Button>
          </div>
        </div>
      </header>

      {/* BODY */}
      <main className="mx-auto max-w-7xl w-full px-4 py-6 grid lg:grid-cols-2 gap-6">
        {/* LEFT: Inputs */}
        <section className="space-y-4">
          {/* Model Picker */}
          <Card>
            <CardHeader><CardTitle>Models</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Add a model</Label>
                <Select onValueChange={(v)=>{
                  const [provider, model] = v.split('::')
                  addSelected({ provider, model })
                }}>
                  <SelectTrigger><SelectValue placeholder="Choose provider/model" /></SelectTrigger>
                  <SelectContent>
                    {modelOptions.map(o=>(
                      <SelectItem key={o.provider+o.model} value={`${o.provider}::${o.model}`}>
                        {o.provider} · {o.model}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* selected badges */}
              <div className="flex flex-wrap gap">
                {selected.length ? selected.map(s=>(
                  <span key={s.provider+s.model} className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm">
                    <span className="font-medium">{s.provider}</span> · {s.model}
                    <button className="text-xs opacity-70 hover:opacity-100" onClick={()=>removeSelected(s)}>✕</button>
                  </span>
                )) : <p className="text-sm text-muted-foreground">No models selected.</p>}
              </div>
            </CardContent>
          </Card>

          {/* Workload */}
          <Card>
            <CardHeader><CardTitle>Workload</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div><Label>Prompt tokens (avg)</Label>
                <Input type="number" value={workload.prompt_tokens} onChange={e=>setWorkload(w=>({...w, prompt_tokens:+e.target.value||0}))}/>
              </div>
              <div><Label>Completion tokens (avg)</Label>
                <Input type="number" value={workload.completion_tokens} onChange={e=>setWorkload(w=>({...w, completion_tokens:+e.target.value||0}))}/>
              </div>
              <div><Label>Messages per request</Label>
                <Input type="number" value={workload.messages_per_request} onChange={e=>setWorkload(w=>({...w, messages_per_request:+e.target.value||1}))}/>
              </div>
              <div><Label>Requests</Label>
                <Input type="number" value={workload.requests} onChange={e=>setWorkload(w=>({...w, requests:+e.target.value||1}))}/>
              </div>
              <div><Label>Retries (%)</Label>
                <Input type="number" value={workload.retries_pct} onChange={e=>setWorkload(w=>({...w, retries_pct:+e.target.value||0}))}/>
              </div>
              <div><Label>Tool calls / request</Label>
                <Input type="number" value={workload.tool_calls_per_request} onChange={e=>setWorkload(w=>({...w, tool_calls_per_request:+e.target.value||0}))}/>
              </div>
              <div><Label>Tokens per tool call</Label>
                <Input type="number" value={workload.tool_call_tokens} onChange={e=>setWorkload(w=>({...w, tool_call_tokens:+e.target.value||0}))}/>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <Button onClick={calculate} disabled={!selected.length}>Calculate</Button>
                <Button variant="outline" onClick={clearAll}>Clear</Button>
              </div>
            </CardContent>
          </Card>

          {/* Advanced */}
          <Card>
            <CardHeader><CardTitle>Advanced</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Rounding mode</Label>
                <RadioGroup
                  value={workload.rounding_mode}
                  onValueChange={(v)=> setWorkload(w=> ({...w, rounding_mode: v as 'ceil'|'exact'}))}
                  className="flex gap-6 mt-2"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="ceil" value="ceil" /><Label htmlFor="ceil">Ceil (respect granularity)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem id="exact" value="exact" /><Label htmlFor="exact">Exact</Label>
                  </div>
                </RadioGroup>
              </div>
              <div>
                <Label>Override input granularity (tokens)</Label>
                <Input type="number" value={workload.override_input_granularity ?? ''} placeholder="leave blank"
                  onChange={e=> setWorkload(w=> ({...w, override_input_granularity: e.target.value===''? null : (+e.target.value||null)}))}/>
              </div>
              <div>
                <Label>Override output granularity (tokens)</Label>
                <Input type="number" value={workload.override_output_granularity ?? ''} placeholder="leave blank"
                  onChange={e=> setWorkload(w=> ({...w, override_output_granularity: e.target.value===''? null : (+e.target.value||null)}))}/>
              </div>
            </CardContent>
          </Card>

          {/* Pricing preview */}
          <Card>
            <CardHeader><CardTitle>Pricing Data</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="text-sm">Source: <span className="font-medium">{pricingSource}</span></div>
              <div className="overflow-x-auto rounded border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead><TableHead>Model</TableHead>
                      <TableHead>In/1k</TableHead><TableHead>Out/1k</TableHead>
                      <TableHead>In gran.</TableHead><TableHead>Out gran.</TableHead>
                      <TableHead>Context</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pricing.slice(0,8).map((r,i)=>(
                      <TableRow key={r.provider+r.model+i}>
                        <TableCell className="font-medium">{r.provider}</TableCell>
                        <TableCell>{r.model}</TableCell>
                        <TableCell>${r.in_per_1k}</TableCell>
                        <TableCell>${r.out_per_1k}</TableCell>
                        <TableCell>{r.input_granularity ?? '—'}</TableCell>
                        <TableCell>{r.output_granularity ?? '—'}</TableCell>
                        <TableCell>{r.context_limit ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                    {!pricing.length && (
                      <TableRow><TableCell colSpan={7} className="text-center text-sm text-muted-foreground">No pricing loaded.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground">Showing first {Math.min(pricing.length, 8)} rows.</p>
            </CardContent>
          </Card>
        </section>

        {/* RIGHT: Results */}
        <section className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
            <CardContent>
              {results.length ? (
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs text-muted-foreground">Cheapest model</div>
                    <div className="font-medium">{results[0].provider} · {results[0].model}</div>
                    <div className="text-2xl mt-1">${results[0].grand_total.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground mt-1">per-request: ${results[0].cost_per_request.toFixed(4)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Average total</div>
                    <div className="text-2xl">
                      ${ (results.reduce((s:any,r:any)=>s+r.grand_total,0)/results.length).toLocaleString() }
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Models compared</div>
                    <div className="text-2xl">{results.length}</div>
                  </div>
                </div>
              ) : <p className="text-sm text-muted-foreground">No results yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Cost Table</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="overflow-x-auto rounded border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead><TableHead>Model</TableHead>
                      <TableHead>Context</TableHead><TableHead>In (1k)</TableHead><TableHead>Out (1k)</TableHead>
                      <TableHead>Cost In</TableHead><TableHead>Cost Out</TableHead>
                      <TableHead>$/Req</TableHead><TableHead>Requests</TableHead><TableHead>Grand Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((r:any)=>(
                      <TableRow key={r.provider+r.model} className={r.exceeds_context ? 'bg-red-50/60' : ''}>
                        <TableCell className="font-medium">{r.provider}</TableCell>
                        <TableCell>{r.model}</TableCell>
                        <TableCell>{r.context_limit ?? '—'}</TableCell>
                        <TableCell>{r.billed_in_1k.toFixed(3)}</TableCell>
                        <TableCell>{r.billed_out_1k.toFixed(3)}</TableCell>
                        <TableCell>${r.cost_in.toFixed(4)}</TableCell>
                        <TableCell>${r.cost_out.toFixed(4)}</TableCell>
                        <TableCell>${r.cost_per_request.toFixed(4)}</TableCell>
                        <TableCell>{r.requests}</TableCell>
                        <TableCell className="font-semibold">${r.grand_total.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                    {!results.length && (
                      <TableRow><TableCell colSpan={10} className="text-center text-sm text-muted-foreground">No results yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground">Red rows exceed the model’s context window.</p>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            Estimates only. Replace with official pricing. Granularity rounding may increase costs.
          </p>
        </section>
      </main>
    </div>
  )
}
