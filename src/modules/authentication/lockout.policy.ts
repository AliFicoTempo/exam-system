export interface AdminLockState {
  failed_attempts: number;
  lock_stage: number;
  locked_until: Date | null;
  is_permanently_locked: boolean;
}

export type LockoutAction =
  | { kind: "locked"; retryAt?: Date; permanent: boolean }
  | { kind: "failed"; lock?: "five_minutes" | "ten_minutes" | "permanent" }
  | { kind: "authenticated" };

export function getLockoutAction(
  state: AdminLockState,
  passwordMatches: boolean,
  now: Date,
): LockoutAction {
  if (state.is_permanently_locked) {
    return { kind: "locked", permanent: true };
  }
  if (state.locked_until && state.locked_until.getTime() > now.getTime()) {
    return { kind: "locked", retryAt: state.locked_until, permanent: false };
  }
  if (passwordMatches) return { kind: "authenticated" };

  if (state.failed_attempts < 2) return { kind: "failed" };
  if (state.lock_stage === 0) return { kind: "failed", lock: "five_minutes" };
  if (state.lock_stage === 1) return { kind: "failed", lock: "ten_minutes" };
  return { kind: "failed", lock: "permanent" };
}
