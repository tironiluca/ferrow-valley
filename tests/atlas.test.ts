import { afterEach, describe, expect, it } from 'vitest';
import { atlas, SITE_IDS, siteOf, type SiteId } from '../src/data/atlas.ts';
import { MAPS, type MapId } from '../src/data/map.ts';
import { FLAGS } from '../src/data/story.ts';
import { asText, goTo, migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

const ALL = Object.keys(MAPS) as MapId[];
const been = (...maps: MapId[]): Session => {
  const session = newSession();
  for (const map of maps) goTo(session, map, { x: 1, y: 1 });
  return session;
};
/** Everything done, and everywhere been. */
const veteran = (): Session => {
  const session = been(...ALL);
  for (const flag of FLAGS) session.flags[flag] = true;
  return session;
};
const ids = (session: Session): SiteId[] => atlas(session).sites.map(({ id }) => id);

afterEach(() => setLanguage('en'));

describe('the sheet', () => {
  it('has a place for every map in the game, and no two places on top of each other', () => {
    for (const map of ALL) expect(siteOf(map), map).toBeDefined();
    const { sites } = atlas(veteran());
    expect(sites.map(({ id }) => id)).toEqual(SITE_IDS);
    for (const a of sites) for (const b of sites) {
      if (a === b) continue;
      const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
      expect(apart, `${a.id} and ${b.id}`).toBe(true);
    }
  });

  it('puts every place on the side where its door is', () => {
    const { sites } = atlas(veteran());
    const site = (id: string) => sites.find((one) => one.id === id)!;
    for (const id of SITE_IDS) for (const { at, to } of MAPS[id].exits) {
      const other = siteOf(to);
      // The boat goes where it wants, and the way down from the dam turns a corner.
      if (other === id || [id, other].includes('asphodel') || (id === 'dam' && other === 'gorge')) continue;
      const [here, there] = [site(id), site(other)];
      const sides = [
        at.x === 0 && there.x + there.width <= here.x, at.x === here.width - 1 && there.x >= here.x + here.width,
        at.y === 0 && there.y + there.height <= here.y, at.y === here.height - 1 && there.y >= here.y + here.height,
      ];
      expect(sides.some(Boolean), `${id} to ${to}`).toBe(true);
    }
  });

  it('ends every road at a door, and most of them are short', () => {
    const { roads, sites } = atlas(veteran());
    const within = (id: SiteId, { x, y }: { x: number; y: number }) => sites.some((s) => s.id === id && x > s.x && x < s.x + s.width && y > s.y && y < s.y + s.height);
    for (const { between: [a, b], from, to } of roads) {
      expect(within(a, from), `${a} to ${b}`).toBe(true);
      expect(within(b, to), `${b} from ${a}`).toBe(true);
    }
    const long = roads.filter(({ from, to }) => Math.hypot(from.x - to.x, from.y - to.y) > 8).map(({ between }) => [...between].sort().join(' '));
    // Around the ice, over the water, and up the stairs into the cellar.
    expect(long.sort()).toEqual(['asphodel landing', 'asphodel village', 'dam gorge']);
  });

  it('knows every way between two places, and nothing else', () => {
    const pairs = new Set(ALL.flatMap((map) => MAPS[map].exits.map(({ to }) => [siteOf(map), siteOf(to)])).filter(([a, b]) => a !== b).map((pair) => pair.sort().join(' ')));
    expect(new Set(atlas(veteran()).roads.map(({ between }) => [...between].sort().join(' ')))).toEqual(pairs);
    expect(atlas(veteran()).roads).toHaveLength(pairs.size);
  });
});

describe('the atlas only knows where you have been', () => {
  it('starts with one village', () => {
    const { sites, roads, river } = atlas(newSession());
    expect(sites.map(({ id }) => id)).toEqual(['village']);
    expect(sites[0]).toMatchObject({ here: true, rooms: ['guild'], folk: [], season: 'summer' });
    expect([roads, river]).toEqual([[], []]);
  });

  it('gets one place more every time you walk into one', () => {
    const session = been('village');
    for (const map of ['commons', 'further', 'road', 'tallow'] as const) {
      expect(ids(session)).not.toContain(map);
      goTo(session, map, { x: 1, y: 1 });
      expect(ids(session)).toContain(map);
    }
    goTo(session, 'village', { x: 1, y: 1 });
    expect(session.visited).toEqual(['guild', 'village', 'commons', 'further', 'road', 'tallow']);
    expect(atlas(session).sites.filter(({ here }) => here).map(({ id }) => id)).toEqual(['village']);
  });

  it('keeps the size of what is missing to itself', () => {
    const all = atlas(veteran()).frame;
    const early = atlas(been('village', 'commons')).frame;
    expect(early.width).toBeLessThan(all.width / 1.5);
    expect(early.height).toBeLessThan(all.height / 2);
    for (const { frame, sites } of [atlas(newSession()), atlas(been('village', 'commons')), atlas(veteran())]) for (const { x, y, width, height } of sites) {
      expect(x >= frame.x && y >= frame.y && x + width <= frame.x + frame.width && y + height <= frame.y + frame.height).toBe(true);
    }
  });

  it('draws a road when you have been at both ends of it, and if you could take it today', () => {
    const between = (session: Session) => atlas(session).roads.map(({ between }) => [...between].sort().join(' '));
    expect(between(been('village', 'road'))).toEqual(['road village']);
    expect(between(been('village', 'tallow'))).toEqual([]);
    // The stairs into the cellar only go somewhere once you have been up there.
    const stairs = been('guild', 'cellar', 'asphodel', 'lastStairs');
    expect(between(stairs)).toEqual([]);
    stairs.flags.upAgain = true;
    expect(between(stairs)).toEqual(['asphodel village']);
  });

  it('counts whoever you haven’t seen, but doesn’t say who it is', () => {
    const session = been('village');
    const village = () => atlas(session).sites[0]!;
    const all = village().unseen;
    expect(all).toBeGreaterThan(2);
    session.seen.push('wickit');
    expect(village()).toMatchObject({ folk: [{ species: 'wickit', met: false }], unseen: all - 1 });
    session.met.push('wickit');
    expect(village().folk).toEqual([{ species: 'wickit', met: true }]);
  });

  it('says nothing about lamps before you know what they are for', () => {
    const session = been('village', 'road');
    const road = () => atlas(session).sites.find(({ id }) => id === 'road')!;
    expect(road().lamps).toBeUndefined();
    session.flags.lampExplained = true;
    expect(road().lamps).toMatchObject({ lit: 0 });
  });

  it('goes with the year, except downstairs', () => {
    const { sites } = atlas(veteran());
    expect(sites.find(({ id }) => id === 'village')!.season).toBe('spring');
    expect(sites.find(({ id }) => id === 'gorge')!.season).toBe('winter');
    expect(sites.find(({ id }) => id === 'asphodel')!.season).toBeUndefined();
  });
});

describe('an old save', () => {
  const old = (change: (session: Session) => void = () => {}) => {
    const { visited, ...rest } = newSession();
    expect(visited).toBeDefined();
    change(rest as Session);
    return JSON.parse(JSON.stringify({ ...rest, version: 21 }));
  };

  it('gets the places that something proves, and no others', () => {
    // You wake up in the village, so you know that one.
    expect(migrate(old())!.visited).toEqual(['guild', 'village']);
    const later = migrate(old((s) => {
      Object.assign(s.flags, { steppedOut: true, roadSeen: true, inTallow: true });
      s.map = 'tallow';
      s.rest = { map: 'jospers', cell: { x: 5, y: 2 } };
    }))!;
    expect(new Set(later.visited)).toEqual(new Set(['guild', 'village', 'road', 'tallow', 'jospers']));
    // Nobody can tell whether this one has been on the Commons. One lamp, one treasure or one thorn bush is enough.
    expect(later.visited).not.toContain('commons');
    expect(migrate(old((s) => s.opened.push('commons:2,8')))!.visited).toContain('commons');
  });

  it('that has seen everything has the whole sheet', () => {
    const now = migrate(old((s) => {
      for (const flag of FLAGS) s.flags[flag] = true;
    }))!;
    // There was nothing over the bridge in those days, and nobody had walked the old path for a hundred years.
    expect(ids(now)).toEqual(SITE_IDS.filter((id) => id !== 'slipway' && id !== 'oldPath'));
    // The pool is on the way for some and not for others, and nothing in the story remembers which.
    expect(ALL.filter((map) => !now.visited.includes(map))).toEqual(['slipway', 'boatshed', 'pool', 'oldPath']);
    expect(migrate(JSON.parse(asText(now)))).toEqual(now);
  });

  it('never gets a place that isn’t in the game', () => {
    for (const flag of FLAGS) for (const map of migrate(old((s) => { s.flags[flag] = true; }))!.visited) expect(ALL, flag).toContain(map);
  });
});

it.each(Object.keys(LANGUAGES) as Language[])('has a name for everything in "%s"', (language) => {
  setLanguage(language);
  for (const map of ALL) expect(t().places[map], map).toMatch(/\S/);
  const { rooms, lamps, unseen } = t().atlas;
  expect([rooms(['a', 'b']), lamps(1, 7), unseen(1), unseen(4)].join(' ')).not.toMatch(/undefined|NaN/);
});
