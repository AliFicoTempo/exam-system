import { after, NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { requireParticipantSession } from "@/lib/security/participant-session";
import { getParticipantResult } from "@/modules/results/result.service";
import { processReportPipeline } from "@/modules/reports/report-pipeline.worker";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const session = requireParticipantSession(request, attemptId);
    const result = await getParticipantResult(attemptId, session.participantId);
    if (!result.pdfAvailable || !["COMPLETED", "READY", "SUCCESS"].includes(result.aiAnalysisStatus?.toUpperCase())) {
      after(async () => {
        try {
          await processReportPipeline(result.resultId);
        } catch (error) {
          console.error("Report PDF retry failed while loading participant results.", error);
        }
      });
    }
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
