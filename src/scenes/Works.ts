import { dryHooves, type Boards } from '../core/works/spillways.ts';
import { roundsOf, SPILLWAYS, WORK_DONE, type WorkId } from '../data/works.ts';
import { NPCS, type NpcId } from '../data/whereabouts.ts';
import { t } from '../text/index.ts';
import { benchOf } from '../ui/benches/index.ts';
import type { Ui } from '../ui/ui.ts';
import type { Stage } from './SetPieces.ts';

/** Whose voice it is, if you began by talking to somebody who hasn't got one. */
const VOICE: Partial<Record<WorkId, NpcId>> = { wheel: 'odda', gate: 'bram', verse: 'pim', roof: 'tobin', spillways: 'adela', crack: 'adela' };

/*
 * The odd jobs: a few words, a board, a few words, and once more. The boards are in data/works.ts, and the rules are in core/works.
 * Whatever round you have finished stays finished, even if you leave in the middle of the next one.
 */
export class Works {
  private readonly stage: Stage;
  private readonly ui: Ui;

  constructor(stage: Stage, ui: Ui) {
    this.stage = stage;
    this.ui = ui;
  }

  async run(id: WorkId): Promise<void> {
    const text = t().works[id];
    const { session } = this.stage;
    const npc = VOICE[id];
    const says = (lines: readonly string[]) => this.ui.say(npc ? NPCS[npc].name : '', lines, npc && this.stage.faceOf(npc));
    for (let round = session.works[id] ?? 0; round < roundsOf(id); round++) {
      await says(text.before[round]!);
      const end = await this.ui.workbench(benchOf(id, round, session.party[0]!.species));
      if (end === undefined) return this.ui.say('', t().works.bench.left);
      session.works[id] = round + 1;
      await says(text.after[round]!);
      if (id === 'spillways') await this.hooves(dryHooves(SPILLWAYS[round]!, end as Boards));
    }
    this.stage.raise(WORK_DONE[id]);
    this.stage.redraw();
    await says(text.end);
  }

  /** Nobody asked for this, and nobody will mention it. Except for the one it is about. */
  private async hooves(dry: boolean | undefined): Promise<void> {
    if (dry === undefined) return;
    if (dry) this.stage.raise('hoovesDry');
    await this.ui.say('', t().works.spillways[dry ? 'dry' : 'wet']);
  }
}
