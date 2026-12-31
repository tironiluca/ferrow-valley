import { stamp } from '../art/textures.ts';
import { statsOf } from '../core/formulas.ts';
import type { Creature } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import { ask, whyNotAsk } from '../data/slipway.ts';
import { t } from '../text/index.ts';
import type { Ui } from '../ui/ui.ts';
import type { Stage } from './SetPieces.ts';

/*
 * What happens at Noa's: you ask somebody, and you turn some cogwheels. The rules are in data/slipway.ts and core/gears.ts.
 */

export class Boatshed {
  private readonly stage: Stage;
  private readonly ui: Ui;

  constructor(stage: Stage, ui: Ui) {
    this.stage = stage;
    this.ui = ui;
  }

  /** Goes on until somebody says yes, or until you leave it. Nobody gets talked into anything. */
  async askAround(): Promise<void> {
    const { asking, noa } = t().boat;
    const { session } = this.stage;
    const noaSays = (lines: readonly string[]) => this.ui.say('Noa', lines, this.stage.faceOf('noa'));
    for (;;) {
      if (!session.party.some((creature) => creature.species !== 'lancelynx' && !whyNotAsk(creature, session.shed))) return this.ui.say('', asking.nobodyLeft);
      const picked = await this.pick();
      if (!picked) return noaSays(noa.notNow.lines);
      const { species } = picked;
      const answer = ask(session.shed, picked);
      if (answer.kind === 'cat') {
        await this.ui.say('', asking.cat);
        await noaSays(asking.catDoesntCount);
        continue;
      }
      if (answer.kind === 'yes') {
        await this.ui.say('', asking.ways[answer.way](species));
        this.stage.raise('boltOut');
        this.stage.redraw();
        await this.ui.say('', asking.free);
        return noaSays(asking.noaHears);
      }
      await this.ui.say('', (answer.because === 'water' ? asking.water : asking.no)(species));
      // There is no right button. It has said no, and it goes on having said no.
      const said = await this.ui.choose(asking.saidNo, [asking.fine, asking.push].map((option) => ({ ...option, value: option })));
      await this.ui.say('', said.lines);
      await noaSays(session.shed.no.length > 1 ? asking.again : asking.noaSees);
    }
  }

  private pick(): Promise<Creature | undefined> {
    const { asking } = t().boat;
    const { party, shed } = this.stage.session;
    return this.ui.choose<Creature | undefined>(asking.prompt, [
      ...party.map((creature) => {
        const why = whyNotAsk(creature, shed);
        return {
          label: t().common.creature(creature.species, creature.level),
          detail: why && asking[why],
          element: SPECIES[creature.species].element,
          hp: { now: creature.hp, max: statsOf(creature).hp },
          picture: () => stamp(creature.species),
          disabled: !!why,
          value: creature,
        };
      }),
      { label: asking.leave, back: true, value: undefined },
    ], { roster: true });
  }

  /** The front of the shed first, and then the winch. */
  async cogs(): Promise<void> {
    const { cogs } = t().boat;
    const id = this.stage.session.flags.frontUp ? 'winch' : 'wall';
    if (!(await this.ui.gearBoard(id))) return;
    this.stage.raise(id === 'wall' ? 'frontUp' : 'boatOut');
    this.stage.redraw();
    await this.ui.say('', id === 'wall' ? cogs.wallDone : cogs.winchDone);
  }
}
