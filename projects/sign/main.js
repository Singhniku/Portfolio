import { start } from '../kit/kit.js';
import { translator } from './try.js';
const later = (name) => (root, page) => { import('./pages.js').then((m) => m[name](root, page)).catch((e) => console.error(name, e)); };
start({ id: 'speech-to-sign', name: 'Speech to sign', home: '../', widgets: { translator, how: later('how'), order: later('order'), spell: later('spell'), signs: later('signs'), tests: later('tests'), limits: later('limits') } });
