/** A small, foot-anchored breath. Younger creatures are a little livelier; legends take their time. */
export function idleStretch(now: number, age: number, offset = 0, reducedMotion = false): { x: number; y: number } {
  if (reducedMotion) return { x: 1, y: 1 };
  const grown = Math.max(0, Math.min(3, age));
  const period = 1800 + grown * 400;
  const breath = (1 - Math.cos((now / period + offset) * Math.PI * 2)) / 2;
  const depth = 0.016 - grown * 0.0025;
  return { x: 1 - breath * depth * 0.45, y: 1 + breath * depth };
}
