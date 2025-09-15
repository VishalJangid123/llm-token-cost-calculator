"use client";

import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

type Item = { label: string; cost: number };
export default function CompareChart({ items }: { items: Item[] }) {
  const data = {
    labels: items.map(i => i.label),
    datasets: [
      {
        label: "Total Cost (USD)",
        data: items.map(i => i.cost),
      },
    ],
  };
  const options = {
    responsive: true,
    plugins: { legend: { display: true } },
    scales: {
      y: { beginAtZero: true, ticks: { callback: (v: any) => `$${v}` } },
    },
  } as const;
  return <div className="w-full"><Bar data={data} options={options} /></div>;
}
