// Mission / echo / mote counts for every world, loaded up front for the menus.
import { MISSIONS as EM, ECHOES as EE } from './eclipse/world.js';
import { META as INF } from './infinite/meta.js';
import { META as NEON } from './neon/meta.js';
import { META as ABY } from './abyss/meta.js';
import { META as CHR } from './chronos/meta.js';
import { META as CORE } from './core/meta.js';
export const METAS = { eclipse: { id: 'eclipse', name: 'ECLIPSE', MISSIONS: EM, ECHOES: EE, MOTES: 30 }, infinite: INF, neon: NEON, abyss: ABY, chronos: CHR, core: CORE };
