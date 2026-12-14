const POTION_HP = 50;
const ATTACK_SECONDS = 10;
export const CHEST_ATTACK_MULTIPLIER = 1.5;
const INVINCIBLE_SECONDS = 5;

const rewards = {
  potion: {name: '恢復生命值藥水', detail: `立即回復最多 ${POTION_HP} HP`},
  attack: {name: '攻擊力提升', detail: `攻擊力 +${(CHEST_ATTACK_MULTIPLIER - 1) * 100}%，持續 ${ATTACK_SECONDS} 秒`},
  shield: {name: '無敵護盾', detail: `免疫傷害 ${INVINCIBLE_SECONDS} 秒`}
};

export function chestRewardFor(symbols) {
  return ['shield', 'attack', 'potion'][new Set(symbols).size - 1];
}

export function applyChestReward(player, reward, maxHP) {
  if (reward === 'potion') {
    const restored = Math.min(POTION_HP, maxHP - player.hp);
    player.hp += restored;
    return restored ? `已回復 ${restored} HP` : '生命值已滿';
  }
  if (reward === 'attack') player.chestAttackTime = ATTACK_SECONDS;
  if (reward === 'shield') player.chestShieldTime = INVINCIBLE_SECONDS;
  return rewards[reward].detail;
}

export function mountChestSlots(dialog, symbols, onFinish, playSound) {
  const pick = () => symbols[Math.floor(Math.random() * symbols.length)];
  const image = ({src, name}, showName = false) =>
    `<span class="chest-slot-cell"><img src="${src}" alt="" draggable="false">${showName ? `<span>${name}</span>` : ''}</span>`;

  dialog.className = 'dialog chest-slots';
  dialog.setAttribute('aria-labelledby', 'chestSlotsTitle');
  dialog.dataset.state = 'ready';
  dialog.innerHTML = `
    <div class="chest-machine chest-machine-reference">
      <picture class="chest-machine-picture"><source media="(orientation:portrait)" srcset="assets/img/ui/chest-machine-live-portrait.webp"><img class="chest-machine-art" src="assets/img/ui/chest-machine-live.webp" alt="" draggable="false"></picture>
      <div class="chest-live-lights" aria-hidden="true">
        ${[[12.5,9.7],[29,10.5],[50,3],[70,10.5],[86.9,9.7],[13.2,92],[85,92]].map(([x,y],i)=>`<i class="chest-lamp" style="--x:${x}%;--y:${y}%;--delay:${i*-.52}s"></i>`).join('')}
        <div class="chest-metal-glint"></div>
      </div>
      <svg class="chest-lever-art" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true"><g class="chest-lever-arm"><image href="assets/img/ui/chest-lever.webp" x="1505" y="593" width="151" height="257"/></g></svg>
      <h2 id="chestSlotsTitle" class="sr-only">資源回收拉霸機</h2>
      <div class="chest-slot-reels" aria-label="三個小怪轉輪">
        ${Array.from({length: 3}, (_, i) => `
          <div class="chest-slot-reel" style="--reel-duration:${620 + i * 240}ms">
            <div class="chest-slot-strip">${image(symbols[i % symbols.length])}</div>
          </div>`).join('')}
      </div>
      <div class="chest-slot-dispenser" role="img" aria-label="出貨口">
        <span class="chest-slot-capsule" aria-hidden="true" hidden><span class="chest-prize-halo"></span><span class="chest-prize-rays"></span>${Array.from({length:8},(_,i)=>`<i class="chest-prize-spark" style="--a:${i*45}deg;--d:${i*.065}s"></i>`).join('')}<img class="chest-capsule-art" src="assets/img/ui/chest-capsule-gold.webp" alt="" draggable="false"></span>
      </div>
      <button class="chest-slot-lever" type="button" aria-label="拉動拉桿" aria-keyshortcuts="Enter"></button>
    </div>
    <p class="chest-slots-result" role="status"></p>
    <div class="chest-slot-actions">
      <p class="chest-slot-instruction">拉動拉桿 <kbd>Enter</kbd></p>
      <button class="chest-slots-button" type="button" hidden>領取並繼續 <kbd>Enter</kbd></button>
    </div>`;

  const lever = dialog.querySelector('.chest-slot-lever');
  const claim = dialog.querySelector('.chest-slots-button');
  const capsule = dialog.querySelector('.chest-slot-capsule');
  const strips = [...dialog.querySelectorAll('.chest-slot-strip')];
  const status = dialog.querySelector('.chest-slots-result');
  const instruction = dialog.querySelector('.chest-slot-instruction');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let reward;
  let timer;

  function after(callback, ms) {
    timer = window.setTimeout(callback, reduceMotion ? 0 : ms);
  }

  lever.onclick = () => {
    if (dialog.dataset.state !== 'ready') return;
    dialog.dataset.state = 'pull';
    lever.disabled = true;
    instruction.textContent = '轉動中…請稍候';
    playSound('click');
    const result = strips.map(() => pick());

    after(() => {
      dialog.dataset.state = 'spin';
      if (!reduceMotion) {
        strips.forEach((strip, i) => {
          const cells = Array.from({length: 7}, () => image(pick()));
          strip.innerHTML = cells.join('') + image(result[i]);
          strip.classList.add('is-spinning');
        });
      }

      after(() => {
        reward = chestRewardFor(result.map(symbol => symbol.id));
        strips.forEach((strip, i) => {
          strip.classList.remove('is-spinning');
          strip.innerHTML = image(result[i]);
        });
        dialog.dataset.state = 'drop';
        capsule.dataset.reward = reward;
        capsule.hidden = false;
        playSound('chest');

        after(() => {
          dialog.dataset.state = 'done';
          status.textContent = `${rewards[reward].name} · ${rewards[reward].detail}`;
          instruction.hidden = true;
          claim.hidden = false;
          claim.focus({preventScroll:true});
          playSound('correct');
        }, 850);
      }, 1110);
    }, 480);
  };

  claim.onclick = () => {
    if (dialog.dataset.state !== 'done') return;
    dialog.dataset.state = 'claimed';
    claim.disabled = true;
    onFinish(reward);
  };

  function onEnter(event) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) (claim.hidden ? lever : claim).click();
  }
  window.addEventListener('keydown', onEnter, true);
  lever.focus({preventScroll:true});
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('keydown', onEnter, true);
  };
}
