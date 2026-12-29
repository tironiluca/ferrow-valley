import { spawnSync } from 'node:child_process';
import type { SpeciesId } from '../src/core/types.ts';
import { isIllustratedSpecies } from '../src/art/illustrationFrames.ts';
import { SPECIES } from '../src/data/creatures.ts';

// Run after registering and visually reviewing all the new illustrations. Stop on
// the first failed gate; no Git writes, no automatic approval of generated art.
const [, , base, prefix, ...ids] = process.argv;
if (!base || !prefix || !/^[a-z0-9-]+$/.test(prefix) || !ids.length || ids.length > 18 ||
    new Set(ids).size !== ids.length || ids.some(id => !Object.hasOwn(SPECIES, id) || !isIllustratedSpecies(id as SpeciesId))) {
  throw new Error('Usage: npm run bestiary:batch -- <previous-git-ref> <output-prefix> <registered-species-id>... (1–18 species)');
}
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this command through npm run bestiary:batch');
function run(args: string[]): void {
  console.log(`\n> npm ${args.join(' ')}`);
  const result = spawnSync(process.execPath, [npm!, ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Batch stopped: npm ${args.join(' ')}`);
}
// Check the new encoded atlases and the entire registry first. Export the
// documentation and review images once per batch, not once per creature.
run(['run', 'bestiary:check', '--', ...ids]);
run(['run', 'bestiary:art']);
run(['run', 'bestiary']);
run(['run', 'bestiary:preview', '--', base, prefix, ...ids]);
run(['test', '--', '--maxWorkers=2', 'tests/atlasQuality.test.ts', 'tests/atlasRegistration.test.ts',
  'tests/illustratedCreatures.test.ts', 'tests/illustrationCache.test.ts', 'tests/creatureActions.test.ts',
  'tests/bestiary.test.ts', 'tests/creatureMotion.test.ts']);
run(['run', 'build']);
console.log(`Batch checks passed for ${ids.length} species. Review the generated previews and live game before committing.`);
