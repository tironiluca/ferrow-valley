export const peaceful = {
  invitation: (name: string) => `${name} watches you without raising a guard. It might be willing to get to know you.`,
  intent: 'What will you do?',
  observe: 'Try a peaceful approach',
  spar: 'Invite a spar',
  leave: 'Give it space',
  refused: 'It draws away. You let it go. The tracks will be quiet for a while.',
  ready: 'It stays close, but a friend is not a thing you can take. What promise would it like you to make?',
  paper: 'Write the promise? A matching vow can still be refused. A mismatched vow is always refused. There is only one attempt.',
  cost: (used: number, held: number, chance: number) => `Uses ${used} · Have ${held} · ${chance}% if right`,
  noPaper: 'You haven’t enough vow paper. You can leave without making a promise.',
  joined: (name: string) => `${name} reads your promise, then comes to stand beside you of its own accord.`,
  designs: {
    thatchling: {
      steps: [{ clue: 'A gust lifts the edge of Thatchling’s roof. Its bundle of dry straw lies beside the nest. It tries to pin the loose edge down.',
        actions: ['Offer a wet reed', 'Tuck dry straw under the loose edge', 'Pull the roof off for it'] }],
      tells: { meal: 'It pecks hopefully at an empty seed husk.', rest: 'It settles under the repaired roof and can scarcely keep its eyes open.', company: 'It makes a second place in the shelter and looks at you.' },
    },
    canoodle: {
      steps: [
        { clue: 'Canoodle retreats into the shallows every time you move towards it. On the bank, it stops and looks back.',
          actions: ['Sit quietly on the bank', 'Wade straight towards it', 'Call loudly and wave'] },
        { clue: 'After a while it paddles over. It sniffs in your direction but keeps a little distance.',
          actions: ['Grab its paw', 'Splash to attract it', 'Hold out an open hand and let it come'] },
      ],
      tells: { meal: 'It sniffs your lunch and licks its lips.', rest: 'Its head droops onto its paws after the swim.', company: 'It leans towards you, then glances at the empty stretch of bank.' },
    },
    peatchick: {
      steps: [{ clue: 'Peatchick is tending a seedling. The earth is wet, yet the plant droops in the fierce sun. It holds a broad leaf over the seedling, but cannot keep it steady.',
        actions: ['Pour more water on the roots', 'Pluck the drooping plant', 'Prop up the leaf to give it shade'] }],
      tells: { meal: 'It looks for a seed in the garden and finds none.', rest: 'It folds its leaves, and gives a tiny, exhausted yawn.', company: 'It nudges a second gardening spot towards you.' },
    },
  },
};
