// supabase/functions/_shared/compare-logic.ts
export const SESSION_TTL_SECONDS = 60 * 60 * 24;
export const MIN_SCORE = 0;
export const MAX_SCORE = 100;
export const keys = {
  sess: (uid, isbn)=>`cmp:sess:${uid}:${isbn}`,
  zset: (uid, isbn)=>`cmp:cands:${uid}:${isbn}`,
  thoughts: (uid, isbn)=>`cmp:thoughts:${uid}:${isbn}`
};
export function resolve(val, fallback) {
  return typeof val === "number" ? val : fallback;
}
export function chooseTarget({ initScore, hiLose, loWin }, min = MIN_SCORE, max = MAX_SCORE) {
  const lower = resolve(hiLose, min);
  const upper = resolve(loWin, max);
  const est = Math.max(lower, Math.min(upper, initScore));
  const gapLower = est - lower;
  const gapUpper = upper - est;
  return gapLower >= gapUpper ? (lower + est) / 2 : (est + upper) / 2;
}
export function recenterEstimate(bounds, min = MIN_SCORE, max = MAX_SCORE) {
  const lower = resolve(bounds.hiLose, min);
  const upper = resolve(bounds.loWin, max);
  return (lower + upper) / 2;
}
