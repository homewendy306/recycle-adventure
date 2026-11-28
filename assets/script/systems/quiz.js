import {QUESTIONS} from '../data.js';
export function question(ids,used){const pool=QUESTIONS.filter(q=>ids.includes(q.id));return pool.find(q=>!used.has(q.id))||pool[0]}
