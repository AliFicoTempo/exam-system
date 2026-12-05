"use client";

import ReactECharts from "echarts-for-react";

export default function CategoryRadarChart({ data }: { data: Array<{ name: string; score: number }> }) {
  if (!data.length) return <p className="muted py-12 text-center">Data kategori belum tersedia.</p>;
  return <div className="chart-box" role="img" aria-label="Grafik batang vertikal nilai kategori">
    <ReactECharts style={{ height: Math.max(280, Math.min(440, 260 + data.length * 30)) }} option={{
      animationDuration: 650,
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (value: unknown) => `${Number(value).toLocaleString("id-ID")} poin` },
      grid: { left: 16, right: 18, top: 26, bottom: 58, containLabel: true },
      xAxis: { type: "category", data: data.map((item) => item.name), axisLabel: { interval: 0, rotate: data.length > 4 ? 22 : 0, color: "#64748b", fontSize: 11 }, axisLine: { lineStyle: { color: "#dbe4e2" } }, axisTick: { show: false } },
      yAxis: { type: "value", min: 0, max: 100, name: "Skor", nameTextStyle: { color: "#64748b", padding: [0, 0, 0, 8] }, axisLabel: { color: "#64748b" }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: "#edf1f0" } } },
      series: [{ name: "Skor", type: "bar", data: data.map((item) => item.score), barMaxWidth: 36, showBackground: true, backgroundStyle: { color: "#f0f4f2", borderRadius: [7, 7, 0, 0] }, itemStyle: { color: "#347d6e", borderRadius: [7, 7, 0, 0] }, emphasis: { itemStyle: { color: "#1e5b4e" } } }],
    }} />
  </div>;
}
