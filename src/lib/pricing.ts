import type { ModelConfig } from "./models";

export type CostInput = {
  inputTokens: number;   // includes any image tokens you decide to add
  outputTokens: number;
};

// --- Currency config ---
export type Currency = "THB" | "USD";

// Default exchange rate: 1 USD = 36 THB (update as needed)
let currentCurrency: Currency = "THB";
let usdToThbRate = 36;  

export function setCurrency(currency: Currency) {
  currentCurrency = currency;
}

export function getCurrency() {
  return currentCurrency;
}

export function setUsdToThbRate(rate: number) {
  usdToThbRate = rate;
}

// --- Cost calculation in USD base ---
export function calcCostUSD(model: ModelConfig, data: CostInput): number {
  const inCost = (data.inputTokens / 1_000_000) * model.inputPer1MUSD;
  const outCost = (data.outputTokens / 1_000_000) * model.outputPer1MUSD;
  return round4(inCost + outCost);
}

// --- Currency-aware formatter ---
export function formatCost(n: number): string {
  let amount = n;
  let currency = "USD";

  if (currentCurrency === "THB") {
    amount = n * usdToThbRate;
    currency = "THB";
  }

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 6,
  }).format(amount);
}

export const round4 = (n: number) => Math.round(n * 10_000) / 10_000;
