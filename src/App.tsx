"use client";

import { useMemo, useState } from "react";
import { DEFAULT_MODELS, type ModelConfig } from "@/lib/models";
import { calcCostUSD, formatCost } from "@/lib/pricing";
import { roughTokenEstimate, preciseTokenCount, type LoadedImage } from "@/lib/tokenize";
import { downloadCSV } from "@/lib/csv";
import { sumImageTokens } from "@/lib/vision";
import { setCurrency, getCurrency } from "@/lib/pricing";
import { Section } from "@/components/ui/Section";
import CompareChart from "@/components/CompareChart";
import ImagePicker from "@/components/ImagePicker";

import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { ScrollArea } from "@/components/ui/scroll-area";

type Mode = "manual" | "estimate";

export default function App() {
  const [models, setModels] = useState<ModelConfig[]>(DEFAULT_MODELS);
  const [selectedIds, setSelectedIds] = useState<string[]>([models[0].id]);

  // manual mode
  const [inputTokens, setInputTokens] = useState(1_000);
  const [outputTokens, setOutputTokens] = useState(500);

  // estimate mode
  const [prompt, setPrompt] = useState("Summarize the following article about...");
  const [completion, setCompletion] = useState("");
  const [usePrecise, setUsePrecise] = useState(false);

  // images
  const [images, setImages] = useState<LoadedImage[]>([]);
  const [includeImageTokens, setIncludeImageTokens] = useState(false);

  const [mode, setMode] = useState<Mode>("manual");
  const selected = models.filter(m => selectedIds.includes(m.id));
  const anyVisionSelected = selected.some(m => m.visionTokenPolicy !== "none");

  // derived tokens from estimate mode
  const [estInput, setEstInput] = useState(0);
  const [estOutput, setEstOutput] = useState(0);


  // --- BA Scenario state ---
const [scenarioTaskIn, setScenarioTaskIn] = useState(800);
const [scenarioTaskOut, setScenarioTaskOut] = useState(200);
const [scenarioTasksPerDay, setScenarioTasksPerDay] = useState(5000);

// tweakable calendar assumptions
const [scenarioDaysPerWeek, setScenarioDaysPerWeek] = useState(7);
const [scenarioDaysPerMonth, setScenarioDaysPerMonth] = useState(30);


  async function recomputeEstimates() {
    const countFn = usePrecise ? preciseTokenCount : async (t: string) => roughTokenEstimate(t);
    const [tin, tout] = await Promise.all([countFn(prompt), countFn(completion)]);
    setEstInput(tin);
    setEstOutput(tout);
  }
  useMemo(() => { (async () => { await recomputeEstimates(); })(); }, [prompt, completion, usePrecise]);

  // compute rows per model (adds image tokens if enabled & model supports vision)
  const rows = selected.map(m => {
    const baseInOut = mode === "manual"
      ? { inTok: inputTokens, outTok: outputTokens }
      : { inTok: estInput, outTok: estOutput };

    // per-model image tokens via tiles
    let imageTiles = 0;
    let imageTokens = 0;
    if (includeImageTokens && m.visionTokenPolicy === "tiles" && m.visionTiles && images.length) {
      const dims = images.map(img => ({ width: img.width, height: img.height }));
      const sum = sumImageTokens(dims, m.visionTiles);
      imageTiles = sum.tiles;
      imageTokens = sum.tokens;
    }

    const totalInputTokens = baseInOut.inTok + imageTokens;
    const cost = calcCostUSD(m, { inputTokens: totalInputTokens, outputTokens: baseInOut.outTok });

    return {
      id: m.id,
      model: `${m.vendor} • ${m.name}`,
      inputTokens: baseInOut.inTok,
      outputTokens: baseInOut.outTok,
      imageTiles,
      imageTokens,
      totalInputTokens,
      cost,
    };
  });

  const totalCompare = rows.map(r => ({ label: r.model, cost: r.cost }));

  function exportCSV() {
    downloadCSV("llm-costs.csv", rows.map(r => ({
      Model: r.model,
      "Base Input Tokens": r.inputTokens,
      "Image Tokens": r.imageTokens,
      "Total Input Tokens": r.totalInputTokens,
      "Output Tokens": r.outputTokens,
      "Image Tiles": r.imageTiles,
      "Total Cost (USD)": r.cost,
    })));
  }
  function toggleSelect(id: string) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  // --- Scenario rows (only used when mode === "scenario") ---
const scenarioRows = selected.map(m => {
  // image tokens per model (optional)
  let imageTokens = 0;
  let imageTiles = 0;

  if (includeImageTokens && m.visionTokenPolicy !== "none" && m.visionTiles && images.length) {
    const dims = images.map(img => ({ width: img.width, height: img.height }));
    const sum = sumImageTokens(dims, m.visionTiles);
    imageTiles = sum.tiles;
    imageTokens = sum.tokens;
  }

  const perTaskInput = scenarioTaskIn + imageTokens;
  const perTaskOutput = scenarioTaskOut;

  const perTaskCost = calcCostUSD(m, { inputTokens: perTaskInput, outputTokens: perTaskOutput });
  const perDayCost   = perTaskCost * scenarioTasksPerDay;
  const perWeekCost  = perTaskCost * scenarioTasksPerDay * scenarioDaysPerWeek;
  const perMonthCost = perTaskCost * scenarioTasksPerDay * scenarioDaysPerMonth;
  const perYearCost  = perTaskCost * scenarioTasksPerDay * 365;

  return {
    id: m.id,
    model: `${m.vendor} • ${m.name}`,
    perTaskInput, perTaskOutput, imageTiles, imageTokens,
    perTaskCost, perDayCost, perWeekCost, perMonthCost, perYearCost,
  };
});

// function ModelPicker({ models, selectedIds, toggleSelect }: {
//   models: ModelConfig[];
//   selectedIds: string[];
//   toggleSelect: (id: string) => void;
// }) {
  const [open, setOpen] = useState(false);

function exportScenarioCSV() {
  downloadCSV("llm-scenario-costs.csv", scenarioRows.map(r => ({
    Model: r.model,
    "Per Task — Input Tokens": r.perTaskInput,
    "Per Task — Output Tokens": r.perTaskOutput,
    "Per Task — Image Tiles": r.imageTiles,
    "Per Task — Image Tokens": r.imageTokens,
    "Cost — Per Task (USD)": r.perTaskCost,
    "Cost — Per Day (USD)": r.perDayCost,
    "Cost — Per Week (USD)": r.perWeekCost,
    "Cost — Per Month (USD)": r.perMonthCost,
    "Cost — Per Year (USD)": r.perYearCost,
  })));
}

const scenarioCompareMonthly = scenarioRows.map(r => ({ label: r.model, cost: r.perMonthCost }));


  return (
    <main className="container mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold">LLM Token Cost Calculator</h1>
     

      {/* Model Picker */}
      <Section title="Choose models to calculate / compare">
        <Select
          value={getCurrency()}
          onValueChange={(val) => setCurrency(val as "THB" | "USD")}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="THB">THB (฿)</SelectItem>
            <SelectItem value="USD">USD ($)</SelectItem>
          </SelectContent>
        </Select>
       {/* Model Picker — Multiselect (searchable) */}
 <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-[260px] justify-between">
                <span>
                  Choose models{selectedIds.length ? ` — ${selectedIds.length} selected` : ""}
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-60" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 011.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </Button>
            </PopoverTrigger>

            {/* align/side are optional; modal={false} helps scrolling on iOS */}
            <PopoverContent className="p-0 w-[560px]" align="start" side="bottom" sideOffset={6}>
              <Command>
                <div className="p-2">
                  <CommandInput placeholder="Search models…" />
                </div>
                <CommandEmpty className="px-3 pb-3">No models found.</CommandEmpty>

                <CommandGroup heading="Available models">
                  {/* scroll container */}
                  <ScrollArea className="max-h-[360px]">
                    <div className="p-1">
                      {models.map((m) => {
                        const checked = selectedIds.includes(m.id);
                        const isVision = m.visionTokenPolicy !== "none";
                        return (
                          <CommandItem
                            key={m.id}
                            // keep popover OPEN when selecting a row
                            onSelect={(/* value */) => {
                              // prevent default close behavior of Command
                              // (cmdk triggers "value" select -> usually closes popover)
                              // we’re mapping selection to checkbox behavior
                              // NOTE: cmdk passes a string value but we don’t need it here
                            }}
                            // allow text selection/scrolling
                            className="px-2 py-2 aria-selected:bg-transparent"
                          >
                            <div className="flex items-start gap-3 w-full">
                              <Checkbox
                                checked={checked}
                                // stop bubbling into CommandItem (prevents popover close)
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.stopPropagation()}
                                onCheckedChange={() => {
                                  toggleSelect(m.id);
                                  // keep the popover open
                                  setOpen(true);
                                }}
                                className="mt-0.5"
                              />
                              <div
                                className="min-w-0 flex-1"
                                // clicking anywhere in the row toggles, but keep popover open
                                onClick={(e) => {
                                  e.preventDefault();
                                  toggleSelect(m.id);
                                  setOpen(true);
                                }}
                              >
                                <div className="flex items-center gap-2">
                                  <div className="font-medium truncate">
                                    {m.vendor} • {m.name}
                                  </div>
                                  {isVision ? (
                                    <Badge variant="secondary" className="shrink-0">Vision</Badge>
                                  ) : (
                                    <Badge variant="outline" className="shrink-0">Text-only</Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground flex gap-2 flex-wrap mt-0.5">
                                  <span>Context: {m.contextWindow.toLocaleString()}</span>
                                  <span>In: ${m.inputPer1MUSD}/1M</span>
                                  <span>Out: ${m.outputPer1MUSD}/1M</span>
                                  {m.visionTiles && isVision && (
                                    <span>
                                      tiles {m.visionTiles.tileSizePx}px • {m.visionTiles.tokensPerTile} tok/tile
                                    </span>
                                  )}
                                </div>
                                {m.notes && (
                                  <div className="text-[11px] text-muted-foreground/80 mt-1 line-clamp-1">
                                    {m.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </CommandItem>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>

          {/* Selected chips */}
          <div className="flex flex-wrap gap-2">
            {models.filter(m => selectedIds.includes(m.id)).map(m => (
              <Badge key={m.id} variant="secondary" className="flex items-center gap-1">
                {m.name}
                <button
                  aria-label={`Remove ${m.name}`}
                  className="ml-1 opacity-70 hover:opacity-100"
                  onClick={() => toggleSelect(m.id)}
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        </div>

        {/* (Optional) summary table for selected models */}
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Context</TableHead>
                <TableHead className="text-right">In $/1M</TableHead>
                <TableHead className="text-right">Out $/1M</TableHead>
                <TableHead>Vision</TableHead>
                <TableHead>Tile spec</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {models.filter(m => selectedIds.includes(m.id)).map(m => (
                <TableRow key={m.id}>
                  <TableCell className="whitespace-nowrap">{m.vendor} • {m.name}</TableCell>
                  <TableCell className="text-right">{m.contextWindow.toLocaleString()}</TableCell>
                  <TableCell className="text-right">${m.inputPer1MUSD}</TableCell>
                  <TableCell className="text-right">${m.outputPer1MUSD}</TableCell>
                  <TableCell>
                    {m.visionTokenPolicy !== "none" ? (
                      <Badge variant="secondary">Vision</Badge>
                    ) : (
                      <Badge variant="outline">Text-only</Badge>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {m.visionTiles
                      ? `tiles ${m.visionTiles.tileSizePx}px • ${m.visionTiles.tokensPerTile} tok/tile`
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      </Section>
            {/* Input Modes */}
      <Section title="Provide tokens OR estimate from text + images">
        <Tabs value={mode} onValueChange={v => setMode(v as Mode)}>
          <TabsList>
            <TabsTrigger value="manual">Manual tokens</TabsTrigger>
            <TabsTrigger value="estimate">Estimate from text + image</TabsTrigger>
            <TabsTrigger value="scenario">Scenario (BA)</TabsTrigger>
          </TabsList>

          <TabsContent value="manual" className="space-y-4 pt-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="inTok">Base input tokens (text)</Label>
                <Input id="inTok" type="number" min={0} value={inputTokens}
                  onChange={e => setInputTokens(Number(e.target.value) || 0)} />
              </div>
              <div>
                <Label htmlFor="outTok">Output tokens</Label>
                <Input id="outTok" type="number" min={0} value={outputTokens}
                  onChange={e => setOutputTokens(Number(e.target.value) || 0)} />
              </div>
              <div className="flex items-end gap-2">
                <Checkbox id="includeImg" checked={includeImageTokens}
                  onCheckedChange={v => setIncludeImageTokens(Boolean(v))}
                  disabled={!anyVisionSelected}
                />
                <Label htmlFor="includeImg" className={!anyVisionSelected ? "opacity-50" : ""}>
                  Include image tokens (only if a vision model is selected)
                </Label>
              </div>
            </div>

            {/* Image uploader (disabled UI if no vision models selected) */}
            <div className={!includeImageTokens || !anyVisionSelected ? "opacity-50 pointer-events-none" : ""}>
              <Separator className="my-2" />
              <Label>Images (tile-based token calculation)</Label>
              <ImagePicker
                images={images}
                onAdd={img => setImages(prev => [...prev, img])}
                onClear={() => setImages([])}
              />
            </div>
          </TabsContent>

          <TabsContent value="estimate" className="space-y-4 pt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Input text</Label>
                <Textarea rows={6} value={prompt} onChange={e => setPrompt(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Expected output text (optional)</Label>
                <Textarea rows={6} value={completion} onChange={e => setCompletion(e.target.value)} />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Label className="text-sm flex items-center gap-2">
                <Checkbox checked={usePrecise} onCheckedChange={v => setUsePrecise(Boolean(v))} />
                Use precise tokenization (fallback estimator if not available)
              </Label>
              <Button variant="secondary" onClick={recomputeEstimates}>Recompute</Button>
              <div className="text-sm text-muted-foreground">
                Input≈ <b>{estInput}</b> tokens • Output≈ <b>{estOutput}</b> tokens
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="includeImg2" checked={includeImageTokens}
                onCheckedChange={v => setIncludeImageTokens(Boolean(v))}
                disabled={!anyVisionSelected}
              />
              <Label htmlFor="includeImg2" className={!anyVisionSelected ? "opacity-50" : ""}>
                Include image tokens for vision models
              </Label>
            </div>

            <div className={!includeImageTokens || !anyVisionSelected ? "opacity-50 pointer-events-none" : ""}>
              <Separator className="my-2" />
              <Label>Images (tile-based token calculation)</Label>
              <ImagePicker
                images={images}
                onAdd={img => setImages(prev => [...prev, img])}
                onClear={() => setImages([])}
              />
            </div>
          </TabsContent>
        
          <TabsContent value="scenario" className="space-y-4 pt-4">
  <div className="grid sm:grid-cols-3 gap-4">
    <div>
      <Label htmlFor="scIn">Per-task input tokens</Label>
      <Input id="scIn" type="number" min={0} value={scenarioTaskIn}
        onChange={e => setScenarioTaskIn(Number(e.target.value) || 0)} />
    </div>
    <div>
      <Label htmlFor="scOut">Per-task output tokens</Label>
      <Input id="scOut" type="number" min={0} value={scenarioTaskOut}
        onChange={e => setScenarioTaskOut(Number(e.target.value) || 0)} />
    </div>
    <div>
      <Label htmlFor="scTPD">Tasks per day</Label>
      <Input id="scTPD" type="number" min={0} value={scenarioTasksPerDay}
        onChange={e => setScenarioTasksPerDay(Number(e.target.value) || 0)} />
    </div>
  </div>

  <div className="grid sm:grid-cols-3 gap-4">
    <div>
      <Label htmlFor="scDPW">Days per week</Label>
      <Input id="scDPW" type="number" min={1} max={7} value={scenarioDaysPerWeek}
        onChange={e => setScenarioDaysPerWeek(Number(e.target.value) || 1)} />
    </div>
    <div>
      <Label htmlFor="scDPM">Days per month</Label>
      <Input id="scDPM" type="number" min={1} max={31} value={scenarioDaysPerMonth}
        onChange={e => setScenarioDaysPerMonth(Number(e.target.value) || 1)} />
    </div>
    <div className="flex items-end gap-2">
      <Checkbox id="scImg" checked={includeImageTokens}
        onCheckedChange={v => setIncludeImageTokens(Boolean(v))}
        disabled={!anyVisionSelected}
      />
      <Label htmlFor="scImg" className={!anyVisionSelected ? "opacity-50" : ""}>
        Include image tokens (only if a vision model is selected)
      </Label>
    </div>
  </div>

  {/* Image uploader (disabled if no vision models OR images disabled) */}
  <div className={!includeImageTokens || !anyVisionSelected ? "opacity-50 pointer-events-none" : ""}>
    <Separator className="my-2" />
    <Label>Images for scenario (tile-based token calculation)</Label>
    <ImagePicker
      images={images}
      onAdd={img => setImages(prev => [...prev, img])}
      onClear={() => setImages([])}
    />
  </div>
  {mode === "scenario" && (
  <>
    <Section title="Scenario results — per model">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model</TableHead>
              <TableHead className="text-right">Per-task input</TableHead>
              <TableHead className="text-right">Per-task output</TableHead>
              <TableHead className="text-right">Image tiles</TableHead>
              <TableHead className="text-right">Image tokens</TableHead>
              <TableHead className="text-right">Per-task cost</TableHead>
              <TableHead className="text-right">Per-day</TableHead>
              <TableHead className="text-right">Per-week</TableHead>
              <TableHead className="text-right">Per-month</TableHead>
              <TableHead className="text-right">Per-year</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scenarioRows.map(r => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap">{r.model}</TableCell>
                <TableCell className="text-right">{r.perTaskInput}</TableCell>
                <TableCell className="text-right">{r.perTaskOutput}</TableCell>
                <TableCell className="text-right">{r.imageTiles}</TableCell>
                <TableCell className="text-right">{r.imageTokens}</TableCell>
                <TableCell className="text-right font-medium">{formatCost(r.perTaskCost)}</TableCell>
                <TableCell className="text-right">{formatCost(r.perDayCost)}</TableCell>
                <TableCell className="text-right">{formatCost(r.perWeekCost)}</TableCell>
                <TableCell className="text-right">{formatCost(r.perMonthCost)}</TableCell>
                <TableCell className="text-right">{formatCost(r.perYearCost)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-3 pt-3">
        <Button onClick={exportScenarioCSV}>Export CSV</Button>
        <div className="text-sm text-muted-foreground">
          Frequency uses: {scenarioTasksPerDay}/day • {scenarioDaysPerWeek}/week • {scenarioDaysPerMonth}/month.
        </div>
      </div>
    </Section>

    <Section title="Scenario — Monthly cost comparison">
      <CompareChart items={scenarioCompareMonthly} />
    </Section>
  </>
)}

</TabsContent>

        </Tabs>
      </Section>

      {/* Results */}
      <Section title="Results — per model">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Base input (text)</TableHead>
                <TableHead className="text-right">Image tiles</TableHead>
                <TableHead className="text-right">Image tokens</TableHead>
                <TableHead className="text-right">Total input</TableHead>
                <TableHead className="text-right">Output</TableHead>
                <TableHead className="text-right">Total cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{r.model}</TableCell>
                  <TableCell className="text-right">{r.inputTokens}</TableCell>
                  <TableCell className="text-right">{r.imageTiles}</TableCell>
                  <TableCell className="text-right">{r.imageTokens}</TableCell>
                  <TableCell className="text-right">{r.totalInputTokens}</TableCell>
                  <TableCell className="text-right">{r.outputTokens}</TableCell>
                  <TableCell className="text-right font-medium">{formatCost(r.cost)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3">
          <Button onClick={exportCSV}>Export CSV</Button>
          <div className="text-sm text-muted-foreground">
            Tip: edit vision tile sizes & tokens per tile in the Pricing table dialog.
          </div>
        </div>
      </Section>

      {/* Chart */}
      <Section title="Compare visually">
        <CompareChart items={totalCompare} />
      </Section>

      {/* Pricing table / editor */}
      <Section title="Models — base pricing, context & vision tile rules">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Context</TableHead>
                <TableHead className="text-right">Input $/1M</TableHead>
                <TableHead className="text-right">Output $/1M</TableHead>
                <TableHead>Vision</TableHead>
                <TableHead>Tile spec</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {models.map(m => (
                <TableRow key={m.id}>
                  <TableCell>{m.vendor}</TableCell>
                  <TableCell>{m.name}</TableCell>
                  <TableCell className="text-right">{m.contextWindow.toLocaleString()}</TableCell>
                  <TableCell className="text-right">${m.inputPer1MUSD}</TableCell>
                  <TableCell className="text-right">${m.outputPer1MUSD}</TableCell>
                  <TableCell>{m.visionTokenPolicy !== "none" ? "Yes" : "No"}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {m.visionTiles
                      ? `${m.visionTiles.tileSizePx}px • ${m.visionTiles.tokensPerTile} tok/tile • cap ${m.visionTiles.longEdgeCapPx ?? "—"}`
                      : "—"}
                  </TableCell>
                  <TableCell className="max-w-[360px] truncate">{m.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* edit dialog */}
        <Dialog>
          <DialogTrigger asChild><Button variant="secondary">Edit pricing & vision</Button></DialogTrigger>
          <DialogContent className="max-w-4xl">
            <DialogHeader><DialogTitle>Edit models</DialogTitle></DialogHeader>
            <div className="grid md:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto pr-1">
              {models.map((m, idx) => (
                <Card key={m.id} className="p-3 space-y-2">
                  <div className="font-medium">{m.vendor} • {m.name}</div>
                  <Label>Context window</Label>
                  <Input type="number" value={m.contextWindow}
                    onChange={e => update(idx, { contextWindow: Number(e.target.value) || 0 })} />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Input $/1M</Label>
                      <Input type="number" step="0.0001" value={m.inputPer1MUSD}
                        onChange={e => update(idx, { inputPer1MUSD: Number(e.target.value) || 0 })} />
                    </div>
                    <div>
                      <Label>Output $/1M</Label>
                      <Input type="number" step="0.0001" value={m.outputPer1MUSD}
                        onChange={e => update(idx, { outputPer1MUSD: Number(e.target.value) || 0 })} />
                    </div>
                  </div>

                  <Label>Vision</Label>
                  <Select value={m.visionTokenPolicy} onValueChange={(v) => update(idx, { visionTokenPolicy: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">none</SelectItem>
                      <SelectItem value="tiles">tiles</SelectItem>
                    </SelectContent>
                  </Select>

                  {m.visionTokenPolicy === "tiles" && (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label>Tile size (px)</Label>
                        <Input type="number" value={m.visionTiles?.tileSizePx ?? 512}
                          onChange={e => updateTile(idx, { tileSizePx: Number(e.target.value) || 1 })} />
                      </div>
                      <div>
                        <Label>Tokens / tile</Label>
                        <Input type="number" value={m.visionTiles?.tokensPerTile ?? 85}
                          onChange={e => updateTile(idx, { tokensPerTile: Number(e.target.value) || 0 })} />
                      </div>
                      <div>
                        <Label>Long edge cap (px)</Label>
                        <Input type="number" value={m.visionTiles?.longEdgeCapPx ?? 2048}
                          onChange={e => updateTile(idx, { longEdgeCapPx: Number(e.target.value) || 0 })} />
                      </div>
                      <div>
                        <Label>Min tiles</Label>
                        <Input type="number" value={m.visionTiles?.minTiles ?? 1}
                          onChange={e => updateTile(idx, { minTiles: Number(e.target.value) || 0 })} />
                      </div>
                    </div>
                  )}

                  <Label>Notes</Label>
                  <Input value={m.notes ?? ""} onChange={e => update(idx, { notes: e.target.value })} />
                </Card>
              ))}
            </div>
            <div className="flex gap-3">
              <Button onClick={() => setModels(DEFAULT_MODELS)}>Reset to defaults</Button>
              <Button variant="secondary" onClick={() => {
                const json = JSON.stringify(models, null, 2);
                const blob = new Blob([json], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = "models.json"; a.click(); URL.revokeObjectURL(url);
              }}>Export JSON</Button>
              <Button variant="ghost" onClick={() => {
                const inp = document.createElement("input");
                inp.type = "file"; inp.accept = "application/json";
                inp.onchange = () => {
                  const f = inp.files?.[0]; if (!f) return;
                  f.text().then(t => setModels(JSON.parse(t)));
                };
                inp.click();
              }}>Import JSON</Button>
            </div>
          </DialogContent>
        </Dialog>

      </Section>
    </main>
  );

  function update(index: number, patch: Partial<ModelConfig>) {
    setModels(prev => prev.map((m, i) => i === index ? { ...m, ...patch } : m));
  }
  function updateTile(index: number, patch: NonNullable<ModelConfig["visionTiles"]>) {
    setModels(prev => prev.map((m, i) => {
      if (i !== index) return m;
      return { ...m, visionTiles: { ...(m.visionTiles ?? { tileSizePx: 512, tokensPerTile: 85 }), ...patch } };
    }));
  }
}

