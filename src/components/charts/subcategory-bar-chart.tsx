"use client";

import ReactECharts from "echarts-for-react";

export default function SubcategoryBarChart({ data }: { data: Array<{ name: string; score: number }> }) {
  if (!data.length) return <p className="muted py-12 text-center">Data subkategori belum tersedia.</p>;
  return <div className="chart-box" role="img" aria-label="Grafik batang nilai subkategori">
    <ReactECharts style={{ height: Math.max(270, data.length * 38) }} option={{
      animationDuration: 650,
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (value: unknown) => `${Number(value).toLocaleString("id-ID")} poin` },
      grid: { left: 12, right: 32, top: 16, bottom: 24, containLabel: true },
      xAxis: { type: "value", min: 0, max: 100, axisLabel: { color: "#64748b" }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: "#edf1f0" } } },
      yAxis: { type: "category", data: data.map((item) => item.name), axisLabel: { color: "#53635d" }, axisLine: { show: false }, axisTick: { show: false } },
      series: [{ name: "Skor", type: "bar", data: data.map((item) => item.score), barMaxWidth: 18, showBackground: true, backgroundStyle: { color: "#f0f4f2", borderRadius: [0, 7, 7, 0] }, itemStyle: { color: "#347d6e", borderRadius: [0, 7, 7, 0] }, label: { show: true, position: "right", color: "#52645d", fontSize: 10, formatter: "{c}" } }],
    }} />
  </div>;
}
