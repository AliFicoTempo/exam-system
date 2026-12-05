import type { AiOutput } from "@/lib/validators/ai-output.schema";

export interface AiAnalysisAnswer {
  questionId: string;
  questionText: string;
  questionType: string;
  isScored: boolean;
  answerText: string;
  isCorrect: boolean | null;
}

export interface AiAnalysisMetric {
  id: string;
  name: string;
  score: number;
}

export interface AiAnalysisInput {
  finalScore: number;
  statusResult: "LULUS" | "GAGAL";
  categories: AiAnalysisMetric[];
  subcategories: AiAnalysisMetric[];
  disc: {
    dominance: number;
    influence: number;
    steadiness: number;
    conscientiousness: number;
  } | null;
  answers: AiAnalysisAnswer[];
}

export type AiProvider = "gemini" | "openrouter";

export interface AiAnalysisResult {
  analysis: AiOutput;
  provider: AiProvider;
  model: string;
  promptVersion: string;
}
