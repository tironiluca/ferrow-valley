import { stepOf, type Field, type Step } from './field.ts';
import { DIRECTIONS, findRoute, same, type Cell, type Direction } from './world.ts';

/**
 * Plan a tap using the same rules as a directional button. On foot if possible, then with a jump, and only then by water.
 * Stones and ice still need to be solved one step at a time: tapping must not solve a puzzle for you.
 * The last step may be blocked (a person, for example); the scene interprets that as an interaction.
 */
export function tapRoute(from: Cell, goal: Cell, field: Field): Direction[] {
  const by = (...kinds: Step['kind'][]) => (cell: Cell, direction: Direction) => {
    const step = stepOf(field, cell, direction);
    if (!('to' in step) || !kinds.includes(step.kind)) return undefined;
    const under = field.ground(step.to);
    return same(step.to, goal) || under === 'land' || under === 'water' ? step.to : undefined;
  };
  const next = by('walk', 'leap', 'ride', 'push');
  const only = DIRECTIONS.find((direction) => same(next(from, direction) ?? from, goal));
  if (only) return [only];
  // On ice nobody can say where they want to end up, only which way they want to go.
  const [dx, dy] = [goal.x - from.x, goal.y - from.y];
  const ahead: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  if (['slide', 'shove'].includes(stepOf(field, from, ahead).kind) || field.ground(from) === 'ice') return [ahead];
  const route = findRoute(from, goal, by('walk')) ?? findRoute(from, goal, by('walk', 'leap')) ?? findRoute(from, goal, by('walk', 'leap', 'ride')) ?? [];
  // From far away, you only walk up to a boulder. It wants to be told from close by.
  if (route.length > 1 && field.thing(goal) === 'boulder') route.pop();
  return route;
}
