"use client";

import ReactECharts from "echarts-for-react";

export default function DiscQuadrantChart({ data }: { data: { dPercent: number; iPercent: number; sPercent: number; cPercent: number } | null }) {
  if (!data) return <p className="muted py-12 text-center">Profil DISC belum tersedia.</p>;
  // D and C sit on the task-oriented side; I and S on the people-oriented side.
  // Extroversion is above zero, introversion below zero. Each score controls
  // how far its point extends from the centre before the shape is closed.
  const points = [
    [-data.dPercent, data.dPercent],
    [data.iPercent, data.iPercent],
    [data.sPercent, -data.sPercent],
    [-data.cPercent, -data.cPercent],
    [-data.dPercent, data.dPercent],
  ];
  const scores = [data.dPercent, data.iPercent, data.sPercent, data.cPercent];
  const names = ["D · Dominance", "I · Influence", "S · Steadiness", "C · Compliance"];
  return <div className="chart-box" role="img" aria-label="Grafik area profil DISC dengan sumbu orientasi tugas ke orang dan ekstrovert ke introvert">
    <ReactECharts style={{ height: 340 }} option={{
      animationDuration: 650,
      tooltip: { trigger: "item", formatter: (params: unknown) => {
        const dataIndex = typeof params === "object" && params !== null && "dataIndex" in params && typeof params.dataIndex === "number" ? params.dataIndex : 0;
        const index = Math.min(dataIndex, 3);
        return `${names[index]}: ${scores[index].toLocaleString("id-ID")} %`;
      } },
      grid: { left: 46, right: 24, top: 24, bottom: 56 },
      xAxis: { type: "value", min: -100, max: 100, interval: 50, name: "Task Oriented (−)  →  People Oriented (+)", nameLocation: "middle", nameGap: 36, nameTextStyle: { color: "#64748b", fontSize: 11 }, axisLabel: { show: false }, axisLine: { onZero: true, lineStyle: { color: "#bac9c5" } }, axisTick: { show: false }, splitLine: { lineStyle: { color: "#edf1f0", type: "dashed" } } },
      yAxis: { type: "value", min: -100, max: 100, interval: 50, name: "Ekstrovert (+)  ·  Introvert (−)", nameLocation: "middle", nameGap: 34, nameRotate: 90, nameTextStyle: { color: "#64748b", fontSize: 11 }, axisLabel: { show: false }, axisLine: { onZero: true, lineStyle: { color: "#bac9c5" } }, axisTick: { show: false }, splitLine: { lineStyle: { color: "#edf1f0", type: "dashed" } } },
      graphic: [
        { type: "text", left: "8%", top: "3%", style: { text: "D · Dominance", fill: "#a84b4b", font: "600 11px sans-serif" } },
        { type: "text", right: "8%", top: "3%", style: { text: "I · Influence", fill: "#a97735", font: "600 11px sans-serif" } },
        { type: "text", right: "8%", bottom: "17%", style: { text: "S · Steadiness", fill: "#43816d", font: "600 11px sans-serif" } },
        { type: "text", left: "8%", bottom: "17%", style: { text: "C · Compliance", fill: "#4e6f9a", font: "600 11px sans-serif" } },
      ],
      series: [{ name: "Profil DISC", type: "line", data: points, symbol: "circle", symbolSize: 8, smooth: 0.2, lineStyle: { color: "#347d6e", width: 2.5 }, itemStyle: { color: "#347d6e", borderColor: "#fff", borderWidth: 2 }, areaStyle: { color: "rgba(52,125,110,.20)" } }],
    }} />
  </div>;
}
