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
    <div class="chest-machine">
      <header class="chest-slots-header">
        <span class="chest-slots-mark" role="img" aria-label="資源回收">♻︎</span>
        <h2 id="chestSlotsTitle" class="sr-only">資源回收拉霸機</h2><i class="gacha-bolt bolt-left" aria-hidden="true"></i><i class="gacha-bolt bolt-right" aria-hidden="true"></i>
      </header>
      <img class="chest-slot-mascot chest-slot-mascot-left" src="${symbols[0].src}" alt="" draggable="false">
      <img class="chest-slot-mascot chest-slot-mascot-right" src="${symbols[symbols.length - 1].src}" alt="" draggable="false">
      <div class="chest-slots-body">
        <div class="chest-slot-reels" aria-label="三個小怪轉輪">
          ${Array.from({length: 3}, (_, i) => `
            <div class="chest-slot-reel" style="--reel-duration:${620 + i * 240}ms">
              <div class="chest-slot-strip">${image(symbols[i % symbols.length])}</div>
            </div>`).join('')}
        </div>
        <div class="gacha-front"><i class="gacha-light" aria-hidden="true"></i><div class="chest-slot-dispenser" role="img" aria-label="出貨口">
          <span class="chest-slot-capsule" aria-hidden="true" hidden><span class="chest-slot-prize"></span></span>
        </div><i class="gacha-light" aria-hidden="true"></i></div>
      </div>
      <button class="chest-slot-lever" type="button" aria-label="拉動拉桿" aria-keyshortcuts="Enter">
        <span class="chest-slot-arm" aria-hidden="true"></span>
        <span class="chest-slot-pivot" aria-hidden="true"></span>
      </button>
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
        }, 650);
      }, 1110);
    }, 230);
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
