import { escapeHtml } from "@/lib/security/html-escape";
import type { AiAnalysisMetric } from "@/types/ai.types";

export interface DiscPercentages {
  dPercent: number;
  iPercent: number;
  sPercent: number;
  cPercent: number;
}

export interface DiscQuadrantScale {
  disc_left_pct: number;
  disc_right_pct: number;
  disc_top_pct: number;
  disc_bottom_pct: number;
}

function boundedScore(score: number): number {
  return Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;
}

export function formatPercent(score: number): string {
  return boundedScore(score).toFixed(2);
}

export function buildCategoryChartColumns(categories: AiAnalysisMetric[]): string {
  return categories.filter(({ id }) => id !== "CAT004").map(({ name, score }) => {
    const bounded = boundedScore(score);
    const offset = (113.1 * (1 - bounded / 100)).toFixed(2);
    return `<div class="cat-col-item">
  <div class="cat-ring-wrap">
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <circle cx="23" cy="23" r="18" fill="none" stroke="#e2e8f0" stroke-width="4.5" />
      <circle cx="23" cy="23" r="18" fill="none" stroke="#1e3a8a" stroke-width="4.5"
              stroke-dasharray="113.1" stroke-dashoffset="${offset}"
              stroke-linecap="round" transform="rotate(-90 23 23)" />
    </svg>
    <div class="cat-ring-val">${bounded.toFixed(0)}%</div>
  </div>
  <div class="cat-col-name">${escapeHtml(name)}</div>
</div>`;
  }).join("\n");
}

export function buildSubcategoryChartRows(subcategories: AiAnalysisMetric[]): string {
  return subcategories.map(({ name, score }) => {
    const bounded = boundedScore(score);
    const formatted = bounded.toFixed(2);
    return `<div class="subcat-row">
  <div class="subcat-meta">
    <span class="subcat-label">${escapeHtml(name)}</span>
    <span class="subcat-val">${formatted}%</span>
  </div>
  <div class="subcat-track"><div class="subcat-fill" style="width: ${formatted}%;"></div></div>
</div>`;
  }).join("\n");
}

export function buildDiscAreaChart(profile: DiscPercentages | null): string {
  if (!profile) return '<p class="disc-chart-empty">Profil DISC belum tersedia.</p>';
  const scores = [
    { key: "D", name: "Dominance", score: boundedScore(profile.dPercent), color: "#b84f50", x: -1, y: 1 },
    { key: "I", name: "Influence", score: boundedScore(profile.iPercent), color: "#b07b35", x: 1, y: 1 },
    { key: "S", name: "Steadiness", score: boundedScore(profile.sPercent), color: "#43836e", x: 1, y: -1 },
    { key: "C", name: "Compliance", score: boundedScore(profile.cPercent), color: "#5074a0", x: -1, y: -1 },
  ];
  const points = scores.map(({ score, x, y }) => `${(50 + x * score * 0.45).toFixed(2)},${(50 - y * score * 0.45).toFixed(2)}`);
  const dots = scores.map(({ score, x, y, color }) => `<circle cx="${(50 + x * score * 0.45).toFixed(2)}" cy="${(50 - y * score * 0.45).toFixed(2)}" r="1.8" fill="${color}" stroke="#fff" stroke-width=".8"/>`).join("");
  const legend = scores.map(({ key, name, score, color }) => `<span><i style="background:${color}"></i><b>${key}</b> ${name} <strong>${score.toFixed(2)}%</strong></span>`).join("");
  return `<svg class="disc-area-svg" viewBox="0 0 100 100" role="img" aria-label="Profil DISC: task oriented ke people oriented dan introvert ke ekstrovert">
  <rect x="5" y="5" width="90" height="90" rx="3" fill="#f8faf9" stroke="#dce5e0" stroke-width=".5"/>
  <path d="M27.5 5v90 M72.5 5v90 M5 27.5h90 M5 72.5h90" stroke="#e7eeea" stroke-width=".45" stroke-dasharray="1.5 1.5"/>
  <path d="M50 5v90 M5 50h90" stroke="#9eafa7" stroke-width=".7"/>
  <polygon points="${points.join(" ")}" fill="rgba(52,125,110,.19)" stroke="#347d6e" stroke-width="1.1" stroke-linejoin="round"/>
  ${dots}
  <text x="8" y="10" fill="#a84b4b" font-size="3.2" font-weight="700">D</text><text x="90" y="10" fill="#a97735" font-size="3.2" font-weight="700">I</text>
  <text x="90" y="93" fill="#43816d" font-size="3.2" font-weight="700">S</text><text x="8" y="93" fill="#4e6f9a" font-size="3.2" font-weight="700">C</text>
  </svg><div class="disc-area-legend">${legend}</div>`;
}

export function buildAiListFragment(items: string[]): string {
  return items.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n");
}

export function calculateDiscQuadrantScale(
  profile: DiscPercentages | null,
): DiscQuadrantScale {
  if (!profile) {
    return {
      disc_left_pct: 0,
      disc_right_pct: 0,
      disc_top_pct: 0,
      disc_bottom_pct: 0,
    };
  }
  const d = boundedScore(profile.dPercent);
  const i = boundedScore(profile.iPercent);
  const s = boundedScore(profile.sPercent);
  const c = boundedScore(profile.cPercent);
  const maximum = Math.max(d, i, s, c);
  if (maximum === 0) {
    return {
      disc_left_pct: 0,
      disc_right_pct: 0,
      disc_top_pct: 0,
      disc_bottom_pct: 0,
    };
  }
  const scale = (value: number) => Number(((value / maximum) * 45).toFixed(2));
  return {
    disc_left_pct: scale(Math.max(d, c)),
    disc_right_pct: scale(Math.max(i, s)),
    disc_top_pct: scale(Math.max(d, i)),
    disc_bottom_pct: scale(Math.max(c, s)),
  };
}
