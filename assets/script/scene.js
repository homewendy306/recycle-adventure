import {getAudioSettings,setAudioSettings,sfx} from './core/audio.js';
export const screen=document.querySelector('#screen');
const overlay=document.querySelector('#overlay');
const homeBtn=document.getElementById('btnHome');
const soundBtn=document.getElementById('btnSound');
const recordBtn=document.getElementById('btnRecord');
const pauseBtn=document.getElementById('btnPause');
let cleanup=()=>{}, modalClose=null;
let chrome={onHome:null,onRecord:null,onPause:null,onSound:null,pauseEnabled:false};
function renderSound(){const a=getAudioSettings();const on=(a.musicEnabled&&a.musicVolume>0)||(a.sfxEnabled&&a.sfxVolume>0);soundBtn.innerHTML=`<span aria-hidden="true">${on?'🔊':'🔇'}</span><span class="chrome-label">音效</span>`;soundBtn.setAttribute('aria-label','音效設定')}
export function showAudioSettings(onClose){
 const a=getAudioSettings();
 openModal(`<h2>音效設定</h2><p class="audio-hint">背景音樂與操作音效可分開調整，設定會自動儲存。</p>${[['music','背景音樂'],['sfx','操作音效']].map(([k,label])=>`<section class="audio-channel"><div class="audio-channel-title"><b>${label}</b><label class="audio-toggle"><input type="checkbox" id="${k}Enabled" ${a[k+'Enabled']?'checked':''}><span id="${k}State">${a[k+'Enabled']?'開啟':'靜音'}</span></label></div><div class="audio-range"><span>0</span><input aria-label="${label}音量" id="${k}Volume" type="range" min="0" max="100" value="${a[k+'Volume']}"><output id="${k}Value">${a[k+'Volume']}%</output></div></section>`).join('')}<div class="dialog-actions"><button id="audioTest">試聽操作音效</button><button id="audioDone">完成</button></div>`,onClose);
 for(const k of ['music','sfx']){const enabled=document.getElementById(k+'Enabled'),volume=document.getElementById(k+'Volume');enabled.onchange=()=>{setAudioSettings({[k+'Enabled']:enabled.checked});document.getElementById(k+'State').textContent=enabled.checked?'開啟':'靜音';renderSound()};volume.oninput=()=>{setAudioSettings({[k+'Volume']:+volume.value});document.getElementById(k+'Value').textContent=volume.value+'%';renderSound()}}
 document.getElementById('audioTest').onclick=()=>sfx('correct');document.getElementById('audioDone').onclick=()=>closeModal();
}
renderSound();
soundBtn.onclick=()=>{sfx('click');if(chrome.onSound)chrome.onSound();else showAudioSettings()};
homeBtn.onclick=()=>{sfx('click');chrome.onHome?.()};
recordBtn.onclick=()=>{sfx('click');chrome.onRecord?.()};
pauseBtn.onclick=()=>{if(!pauseBtn.disabled){chrome.onPause?.()}};
export function show(html){closeModal(false);cleanup();cleanup=()=>{};screen.innerHTML=html;closeModal(false)}
export function onLeave(fn){cleanup=fn}
export function button(id,fn,root=document){const el=root.getElementById?root.getElementById(id):root.querySelector('#'+id);if(el)el.onclick=()=>{sfx('click');fn()}}
export function setChrome(opts={}){chrome={onSound:null,...chrome,...opts}; if(!opts.pauseEnabled && !("onSound" in opts))chrome.onSound=null;pauseBtn.disabled=!chrome.pauseEnabled}
export function openModal(html,onClose){closeModal();modalClose=onClose||null;overlay.innerHTML=`<div class="modal-card" role="dialog" aria-modal="true">${html}</div>`;overlay.hidden=false;overlay.inert=false;overlay.querySelector('button')?.focus()}
export function closeModal(notify=true){const cb=modalClose;modalClose=null;overlay.hidden=true;overlay.inert=true;overlay.innerHTML='';if(notify)cb?.()}
overlay.addEventListener('click',e=>{if(e.target===overlay)closeModal()});
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&!overlay.hidden&&!document.fullscreenElement&&!document.webkitFullscreenElement){e.stopImmediatePropagation();e.preventDefault();closeModal()}},true);
export function getSoundEnabled(){return getAudioSettings().sfxEnabled}
closeModal(false);
