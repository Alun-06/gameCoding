/**
 * 幻想学院 - 2D游戏地图引擎
 * RPG Map interaction system: dialogue, tooltips, transitions
 */
class GameMap {
  constructor() {
    this.dialogueQueue = [];
    this.isDialogueActive = false;
    this.isTyping = false;
    this.currentDialogue = null;
    this.buildings = [];
    this.npcs = [];
    this.infoPopup = null;
    this.init();
  }

  init() {
    this.createInfoPopup();
    this.createDialogueOverlay();
    this.registerBuildings();
    this.registerNPCs();
    this.bindEvents();
    this.addAmbientEffects();
  }

  /* --- Info Popup (hover tooltip) --- */
  createInfoPopup() {
    const popup = document.createElement('div');
    popup.className = 'info-popup';
    popup.id = 'infoPopup';
    document.querySelector('.game-world').appendChild(popup);
    this.infoPopup = popup;
  }

  showInfoPopup(x, y, data) {
    const popup = this.infoPopup;
    popup.innerHTML = `
      <div class="popup-arrow"></div>
      <div class="popup-icon">${data.icon}</div>
      <div class="popup-name">${data.name}</div>
      <div class="popup-desc">${data.desc}</div>
      ${data.level ? `<div style="font-size:0.6rem;color:var(--text-dim);margin-top:4px;">推荐等级：Lv.${data.level}</div>` : ''}
    `;
    popup.style.left = Math.min(x, window.innerWidth - 210) + 'px';
    popup.style.top = (y - 100) + 'px';
    popup.classList.add('show');
  }

  hideInfoPopup() {
    this.infoPopup.classList.remove('show');
  }

  /* --- Dialogue System --- */
  createDialogueOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'dialogue-overlay';
    overlay.id = 'dialogueOverlay';
    overlay.innerHTML = `
      <div class="dialogue-box">
        <div class="dialogue-portrait" id="dialoguePortrait">🧙‍♂️</div>
        <div class="dialogue-content">
          <div class="dialogue-speaker" id="dialogueSpeaker">???</div>
          <div class="dialogue-text" id="dialogueText"></div>
          <div class="dialogue-actions" id="dialogueActions"></div>
        </div>
        <div class="dialogue-hint">按 空格键 或 点击 继续 | ESC 关闭</div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  showDialogue(speaker, portrait, lines, onComplete) {
    if (this.isDialogueActive) return;

    this.isDialogueActive = true;
    document.getElementById('dialoguePortrait').textContent = portrait;
    document.getElementById('dialogueSpeaker').textContent = speaker;
    document.getElementById('dialogueText').innerHTML = '';
    document.getElementById('dialogueActions').innerHTML = '';
    document.getElementById('dialogueOverlay').classList.add('active');

    let lineIndex = 0;

    const showNextLine = () => {
      if (lineIndex >= lines.length) {
        this.closeDialogue();
        if (onComplete) onComplete();
        return;
      }
      this.typeText(lines[lineIndex]);
      lineIndex++;
      this._advanceHandler = showNextLine;
    };

    document.getElementById('dialogueOverlay').onclick = (e) => {
      if (e.target.closest('.btn-game')) return;
      if (this.isTyping) {
        this.skipTyping();
      } else {
        showNextLine();
      }
    };

    document.addEventListener('keydown', this._keyHandler = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (this.isTyping) {
          this.skipTyping();
        } else {
          showNextLine();
        }
      }
      if (e.key === 'Escape') {
        this.closeDialogue();
      }
    });

    showNextLine();
  }

  showDialogueWithChoice(speaker, portrait, text, choices) {
    if (this.isDialogueActive) return;
    this.isDialogueActive = true;

    document.getElementById('dialoguePortrait').textContent = portrait;
    document.getElementById('dialogueSpeaker').textContent = speaker;
    document.getElementById('dialogueText').textContent = text;
    document.getElementById('dialogueOverlay').classList.add('active');

    const actionsDiv = document.getElementById('dialogueActions');
    actionsDiv.innerHTML = '';
    choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'btn-game ' + (choice.style || '');
      btn.textContent = choice.label;
      btn.onclick = () => {
        this.closeDialogue();
        if (choice.action) choice.action();
      };
      actionsDiv.appendChild(btn);
    });
  }

  typeText(text) {
    this.isTyping = true;
    const el = document.getElementById('dialogueText');
    this._targetText = text;
    this._typedChars = 0;
    el.innerHTML = '';

    const speed = 30;
    this._typeInterval = setInterval(() => {
      this._typedChars++;
      if (this._typedChars >= text.length) {
        el.textContent = text;
        this.isTyping = false;
        clearInterval(this._typeInterval);
        return;
      }
      el.innerHTML = text.substring(0, this._typedChars) + '<span class="typing-cursor"></span>';
    }, speed);
  }

  skipTyping() {
    if (this._typeInterval) clearInterval(this._typeInterval);
    document.getElementById('dialogueText').textContent = this._targetText;
    this.isTyping = false;
  }

  closeDialogue() {
    this.isDialogueActive = false;
    this.isTyping = false;
    if (this._typeInterval) clearInterval(this._typeInterval);
    document.getElementById('dialogueOverlay').classList.remove('active');
    document.getElementById('dialogueOverlay').onclick = null;
    document.removeEventListener('keydown', this._keyHandler);
  }

  /* --- Building Registration --- */
  registerBuildings() {
    document.querySelectorAll('.map-building').forEach(el => {
      const id = el.dataset.buildingId;
      const name = el.dataset.buildingName;
      const desc = el.dataset.buildingDesc;
      const level = el.dataset.buildingLevel;
      const link = el.dataset.buildingLink;
      const icon = el.querySelector('.building-sprite')?.textContent || '🏛️';

      this.buildings.push({ id, name, desc, level, icon, link, el });

      // Hover -> tooltip
      el.addEventListener('mouseenter', (e) => {
        const rect = el.getBoundingClientRect();
        this.showInfoPopup(rect.left + rect.width / 2, rect.top, {
          icon, name, desc, level
        });
      });

      el.addEventListener('mouseleave', () => this.hideInfoPopup());

      // Click -> dialogue then navigate
      el.addEventListener('click', (e) => {
        this.navigateToBuilding({ id, name, icon, link, level });
      });
    });
  }

  /* --- NPC Registration --- */
  registerNPCs() {
    document.querySelectorAll('.map-npc').forEach(el => {
      const id = el.dataset.npcId;
      const name = el.dataset.npcName;
      const portrait = el.dataset.npcPortrait;
      const dialogueData = el.dataset.npcDialogue;

      el.addEventListener('click', () => {
        this.interactWithNPC(name, portrait, dialogueData, el);
      });
    });
  }

  interactWithNPC(name, portrait, dialogueData, el) {
    const lines = dialogueData ? dialogueData.split('|') : [`你好，冒险者！我是${name}。`];
    this.showDialogue(name, portrait, lines, () => {
      GameState.addExp(5);
      GameState.showToast(`与 ${name} 交流 +5 EXP`);
    });
  }

  /* --- Navigation --- */
  navigateToBuilding(building) {
    if (building.id === 'locked') {
      this.showDialogue('系统', '🔒', [
        `该区域尚未解锁。需要达到 Lv.${building.level || 10} 才能进入。`,
        '继续努力提升等级吧，冒险者！'
      ]);
      return;
    }

    const lines = [
      `你要进入【${building.name}】吗？`,
      '准备好你的知识之剑，前方可能有未知的挑战等待着你。'
    ];

    this.showDialogueWithChoice('导航', '🗺️', lines.join('\n'), [
      {
        label: `🚪 进入 ${building.name}`,
        style: 'emerald',
        action: () => {
          this.startTransition(() => {
            window.location.href = building.link;
          });
        }
      },
      {
        label: '↩ 再看看',
        style: '',
        action: () => {}
      }
    ]);
  }

  /* --- Screen Transition --- */
  startTransition(callback) {
    const overlay = document.getElementById('mapTransition') || (() => {
      const el = document.createElement('div');
      el.id = 'mapTransition';
      el.className = 'map-transition';
      document.body.appendChild(el);
      return el;
    })();

    overlay.classList.add('active');
    setTimeout(() => {
      if (callback) callback();
    }, 400);
  }

  /* --- Ambient Effects --- */
  addAmbientEffects() {
    // Floating sparkles
    const world = document.querySelector('.game-world');
    if (!world) return;

    setInterval(() => {
      const sparkle = document.createElement('div');
      sparkle.style.cssText = `
        position: absolute;
        width: 3px; height: 3px;
        background: var(--accent-gold);
        border-radius: 50%;
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
        pointer-events: none;
        z-index: 5;
        animation: sparkleFloat 2s ease-out forwards;
      `;
      world.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 2000);
    }, 3000);
  }

  /* --- Events --- */
  bindEvents() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeDialogue();
        this.hideInfoPopup();
      }
    });
  }
}

// Add sparkleFloat keyframe dynamically
const sparkleStyle = document.createElement('style');
sparkleStyle.textContent = `
  @keyframes sparkleFloat {
    0% { opacity: 0.8; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-40px) scale(0); }
  }
`;
document.head.appendChild(sparkleStyle);

// Initialize on load
let gameMap;
document.addEventListener('DOMContentLoaded', () => {
  gameMap = new GameMap();
});
