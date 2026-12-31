import { movesOf } from '../core/moves.ts';
import type { Creature } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import { THREE } from '../data/rematches.ts';
import { t } from '../text/index.ts';
import type { Option, Ui } from '../ui/ui.ts';

type Pressed = number | 'go' | undefined;

/** Who goes in, in the order in which you pick them. Whoever is picked twice stays out after all. Undefined if you have thought better of it. */
export async function chooseThree(ui: Pick<Ui, 'choose'>, party: readonly Creature[]): Promise<number[] | undefined> {
  const wanted = Math.min(THREE, party.filter(({ hp }) => hp > 0).length);
  let chosen: number[] = [];
  let focus = 0;
  for (;;) {
    const picked = await ui.choose<Pressed>(t().challenges.pick.prompt(wanted - chosen.length), menuFor(party, chosen, wanted), { focus, columns: 3 });
    if (picked === undefined) return undefined;
    if (picked === 'go') return chosen;
    chosen = chosen.includes(picked) ? chosen.filter((one) => one !== picked) : [...chosen, picked];
    // Three is enough, so the next press is on the way in. Until then, stay where you were.
    const next: Pressed = chosen.length === wanted ? 'go' : picked;
    focus = menuFor(party, chosen, wanted).filter(({ disabled }) => !disabled).findIndex(({ value }) => value === next);
  }
}

export function menuFor(party: readonly Creature[], chosen: readonly number[], wanted: number): Option<Pressed>[] {
  const { pick } = t().challenges;
  const left = wanted - chosen.length;
  return [
    ...party.map((creature, value): Option<Pressed> => {
      const place = chosen.indexOf(value) + 1;
      const { element } = SPECIES[creature.species];
      return {
        label: t().common.creature(creature.species, creature.level),
        // What it hits with is on here as well: for one of these duels, that is the whole question.
        detail: creature.hp > 0 ? pick.about(t().battle.fit(element, creature.hp), movesOf(creature).find(({ power }) => power > 0)!.by) : t().battle.needsKettle,
        element,
        disabled: creature.hp <= 0 || (left === 0 && place === 0),
        ...(place > 0 && { active: true, aside: pick.place(place) }),
        value,
      };
    }),
    { label: pick.go, detail: pick.goDetail(left), disabled: left > 0, value: 'go' },
    { label: t().common.back, back: true, value: undefined },
  ];
}
