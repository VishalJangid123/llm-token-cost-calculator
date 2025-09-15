import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const presets = ['Custom','Chatbot Q&A','RAG Search','Agentic Tools','Batch Summarization']

export default function ScenarioPreset({
  value,
  onChange,
}: { value: string; onChange: (v:string)=>void }) {
  return (
    <div className="space-y-2">
      <Label>Scenario Preset</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue placeholder="Choose preset" /></SelectTrigger>
        <SelectContent>
          {presets.map(p=>(
            <SelectItem key={p} value={p}>{p}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
