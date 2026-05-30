// How many fixed simulation steps to run for a given frame, after clamping the
// elapsed time to maxMs so a long stall can't trigger a spiral of death
// (best-practices §1). Pure + unit-testable.
//
// The epsilon nudge handles IEEE-754 division artefacts: dt = 1000/60 rounds to
// 16.666666666666668, so a clamped 250 ms divides to 14.999999999999998 and a
// naive Math.floor would report 14 steps instead of the intended 15. Adding a
// tiny tolerance before flooring counts a quotient that is within rounding
// error of a whole step as that step, matching the documented clamp behaviour.
export function stepsFor(elapsedMs, dtMs, maxMs) {
  return Math.floor(Math.min(elapsedMs, maxMs) / dtMs + 1e-9);
}
