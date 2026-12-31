import type { MapId } from '../data/map.ts';
import type { Messages } from './en.ts';

/** Every place in the game, in the middle of a sentence. */
export const places: Record<MapId, string> = {
  village: 'il villaggio', guild: 'la Gilda', cellar: 'la cantina', mill: 'sotto il mulino', commons: 'le Terre Comuni', further: 'Poco più in là', road: 'la strada a nord', tallow: 'Tallow',
  jospers: 'casa di Josper', echoCave: 'la Grotta dell’Eco', firstGlass: 'il primo specchio', secondGlass: 'il secondo specchio', pool: 'la pozza nella montagna', highMeadow: 'l’Alto Prato', oldPath: 'il vecchio sentiero',
  waterfall: 'le Fatiche', gorge: 'la gola ghiacciata', icefall: 'la cascata di ghiaccio', dam: 'la diga', lords: 'la piramide, dai sei signori', counting: 'la piramide, sul pavimento dei conti',
  landing: 'l’approdo', asphodel: 'il prato di sotto', hill: 'la collina di Sid', hilltop: 'la cima della collina di Sid', loom: 'il telaio', lethe: 'il fiume Lete', farBank: 'l’altra riva del Lete',
  slipway: 'lo scivolo delle barche', boatshed: 'la rimessa di Noa',
  stairs: 'le scale', lastStairs: 'le ultime scale',
  darkHouse: 'la piramide, al buio', jaguars: 'la piramide, tra i giaguari', roof: 'il tetto della piramide',
};

export const ends: Messages['ends'] = {
  title: 'Conti in sospeso',
  note: 'È primavera e non c’è fretta. Se ti chiedi se ti è sfuggito qualcosa, la risposta è qui.',
  names: { legends: 'Leggende', detours: 'Strade che hai evitato', treasures: 'Tesori', lamps: 'Lampioni' },
  count: (done, of) => `${done} su ${of}`,
  done: { legends: 'Sono tutte nella ballata.', detours: 'Hai visto tutto quello che era fuori strada.', treasures: 'Non c’è angolo in cui tu non abbia guardato.', lamps: 'Tutta la valle vede dove mette i piedi.' },
  left: ({ map, count, buried }) => `${places[map]}${count > 1 || buried ? ` (${count > 1 ? count : ''}${count > 1 && buried ? ', ' : ''}${buried ? (buried === count ? (count > 1 ? 'sepolti' : 'sepolto') : `${buried} sotto terra`) : ''})` : ''}`,
  buried: 'Per quelli sepolti serve un gatto.',
};
