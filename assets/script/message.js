import {formatError} from './apiErrors.js';
// Non-modal game notifications. Only terminal operation failures reach this layer.
const recent = new Map();
export function showApiError(error) {
  if (['CANCELED','STALE'].includes(error?.code) || typeof document === 'undefined') return;
  const text = formatError(error);
  const now = Date.now();
  for (const [key,time] of recent) if(now-time>5000) recent.delete(key);
  if(recent.has(text)) return;
  recent.set(text,now);
  let layer=document.getElementById('apiMessageLayer');
  if(!layer){
    layer=document.createElement('div');layer.id='apiMessageLayer';
    layer.setAttribute('aria-live','polite');layer.setAttribute('aria-atomic','false');
    document.body.append(layer);
  }
  // Bounded stack; no overlay, focus capture or input interception.
  while(layer.children.length>=3)layer.firstElementChild.remove();
  const message=document.createElement('div');message.className='api-message';
  const icon=document.createElement('span');icon.className='api-message-icon';icon.setAttribute('aria-hidden','true');icon.textContent='!';
  const label=document.createElement('span');label.className='api-message-text';label.textContent=text;
  message.append(icon,label);layer.append(message);
  setTimeout(()=>{message.remove();if(!layer.childElementCount)layer.remove()},5000);
}
