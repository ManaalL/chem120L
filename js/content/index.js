import exp1 from './exp1.js';
import exp2 from './exp2.js';
import exp3 from './exp3.js';
import exp4 from './exp4.js';
import exp5 from './exp5.js';
import general from './general.js';

export const EXPS = [exp1, exp2, exp3, exp4, exp5];
export const GENERAL = general;
export function getExp(id) { return EXPS.find(e => String(e.id) === String(id)); }
