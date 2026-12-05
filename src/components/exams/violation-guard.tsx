"use client";

import { useEffect } from "react";

export function ViolationGuard({ attemptId }: { attemptId: string }) {
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState !== "hidden") return;
      void fetch(`/api/exam/${encodeURIComponent(attemptId)}/violation`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_event_id: crypto.randomUUID(),
          violation_type: "TAB_HIDDEN",
          occurred_at_client: new Date().toISOString(),
          metadata: {},
        }),
        keepalive: true,
      });
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [attemptId]);

  return null;
}
