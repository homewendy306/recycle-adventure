import {QUESTIONS} from '../data.js';

function shuffle(list){
  const arr=[...list];
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}

export function question(ids,used){
  const pool=QUESTIONS.filter(q=>ids.includes(q.id));
  if(!pool.length) return null;
  const available=pool.filter(q=>!used.has(q.id));
  const chosen=(available.length?available:pool)[Math.floor(Math.random()*(available.length||pool.length))];
  const indexed=chosen.options.map((text,index)=>({text,index}));
  const shuffled=shuffle(indexed);
  return {
    ...chosen,
    options:shuffled.map(item=>item.text),
    answer:shuffled.findIndex(item=>item.index===chosen.answer)
  };
}
