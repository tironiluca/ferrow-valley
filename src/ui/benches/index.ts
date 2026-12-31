import type { SpeciesId } from '../../core/types.ts';
import { CRACK, GATE, PAGE, ROOF, SPILLWAYS, VERSE, WHEEL, type WorkId } from '../../data/works.ts';
import type { Bench } from '../workbench.ts';
import { crackBench } from './crack.ts';
import { gateBench } from './gate.ts';
import { pageBench } from './page.ts';
import { roofBench } from './roof.ts';
import { spillwayBench } from './spillways.ts';
import { verseBench } from './verse.ts';
import { wheelBench } from './wheel.ts';

/** The board for one round of an odd job. `helper` is whoever is walking in front today. */
export function benchOf(id: WorkId, round: number, helper: SpeciesId): Bench<unknown> {
  const benches: Record<WorkId, () => unknown> = {
    wheel: () => wheelBench(WHEEL[round]!, round, helper),
    gate: () => gateBench(GATE[round]!, round),
    verse: () => verseBench(VERSE[round]!, round),
    roof: () => roofBench(ROOF[round]!, round),
    page: () => pageBench(PAGE[round]!, round),
    spillways: () => spillwayBench(SPILLWAYS[round]!, round),
    crack: () => crackBench(CRACK[round]!, round),
  };
  return benches[id]() as Bench<unknown>;
}
