export function getQuestionDeadline(
  startedAt: Date,
  durationSeconds: number,
  globalDeadline: Date,
): Date {
  const questionDeadline = new Date(
    startedAt.getTime() + durationSeconds * 1000,
  );
  return questionDeadline.getTime() < globalDeadline.getTime()
    ? questionDeadline
    : globalDeadline;
}

export function getRemainingSeconds(deadline: Date, now: Date): number {
  return Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / 1000));
}
