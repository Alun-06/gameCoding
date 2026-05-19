/**
 * 幻想学院 · 游戏核心逻辑
 * v2.0 — 后端API优先 + localStorage 缓存兜底
 */
const API_BASE = 'http://localhost:5000/api';

// ==================== API 服务 ====================
const ApiService = {
  async _fetch(method, path, body) {
    try {
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(API_BASE + path, opts);
      return await res.json();
    } catch (e) {
      console.warn('API不可达，使用本地数据:', e.message);
      return null;
    }
  },

  // 认证
  login(username, password)      { return this._fetch('POST', '/auth/login',    { username, password }); },
  register(username, password)   { return this._fetch('POST', '/auth/register', { username, password }); },

  // 用户数据同步
  getUser(uid)                   { return this._fetch('GET',  '/user/' + uid); },
  syncUser(uid, data)            { return this._fetch('POST', '/user/' + uid + '/sync', data); },

  // Boss
  getBosses()                    { return this._fetch('GET',  '/boss/list'); },
  defeatBoss(uid, boss_id)       { return this._fetch('POST', '/boss/defeat',   { user_id: uid, boss_id }); },

  // 排行榜
  getLeaderboard()               { return this._fetch('GET',  '/leaderboard/global'); },
  getUserRank(uid)               { return this._fetch('GET',  '/leaderboard/user/' + uid); },

  // 商店
  getShopItems()                 { return this._fetch('GET',  '/shop/items'); },
  buyItem(uid, item_id)          { return this._fetch('POST', '/shop/buy',      { user_id: uid, item_id }); },
};

// ==================== 技能 & 装备 & 属性定义 ====================
const SKILL_DB = {
  defense:  { id:'defense',  name:'防御',   icon:'🛡️', desc:'10秒内受到伤害减半',              cooldown:30, duration:10, effect:'damage_reduce', value:0.5, cost:0 },
  fireball: { id:'fireball', name:'火球术', icon:'🔥', desc:'释放火球造成200%伤害',              cooldown:0,  duration:0,  effect:'attack_boost',  value:2.0, cost:200 },
  heal:     { id:'heal',     name:'治愈术', icon:'💚', desc:'恢复30%最大生命值',                  cooldown:60, duration:0,  effect:'heal',         value:0.3, cost:300 },
};
const EQUIP_DB = {
  ring_apprentice: { id:'ring_apprentice', name:'学徒戒指', icon:'💍', desc:'经验获取+5%',   slot:'accessory', effect:{exp_boost:0.05}, source:'boss_t1' },
  amulet_hp:       { id:'amulet_hp',       name:'生命护符', icon:'📿', desc:'生命上限+10%', slot:'accessory', effect:{hp_boost:0.10},  source:'achievement' },
  gloves_power:    { id:'gloves_power',    name:'力量手套', icon:'🧤', desc:'攻击力+8%',     slot:'hands',     effect:{atk_boost:0.08}, source:'boss_t3' },
  boots_swift:     { id:'boots_swift',     name:'疾风靴',   icon:'👢', desc:'经验获取+10%',  slot:'feet',      effect:{exp_boost:0.10}, source:'shop' },
  cloak_shadow:    { id:'cloak_shadow',    name:'暗影斗篷', icon:'🧣', desc:'技能冷却-20%',  slot:'back',      effect:{cd_reduce:0.20}, source:'boss_t5' },
  gem_life:        { id:'gem_life',        name:'生命宝石', icon:'💎', desc:'生命上限+15%',  slot:'gem',       effect:{hp_boost:0.15},  source:'boss_t7' },
};

// ==================== 游戏状态 ====================
const GameState = {
  player: {
    id: 1,
    name: '冒险者',
    level: 1,
    exp: 0,
    expToNext: 100,
    coins: 50,
    gems: 5,
    title: '见习学徒',
    achievements: [],
    boss_defeated: [],
    shop_owned: [],
    skills_learned: ['defense'],       // 已学技能ID列表
    skill_equipped: 'defense',         // 当前装备的技能
    equipment_owned: [],               // 拥有的装备ID列表
    equipment_slots: {},               // {slot: equip_id}
    level_exam_pending: false,         // 是否需要通过升级考核
    exam_level_target: 5,              // 考核目标等级
  },

  // --- 属性计算 ---
  baseHP()  { return 800 + this.player.level * 50; },
  baseATK() { return 120 + this.player.level * 12; },
  finalHP() {
    let mult = 1.0;
    Object.values(this.player.equipment_slots).forEach(eid => {
      const eq = EQUIP_DB[eid];
      if (eq && eq.effect.hp_boost) mult += eq.effect.hp_boost;
    });
    return Math.floor(this.baseHP() * mult);
  },
  finalATK() {
    let mult = 1.0;
    Object.values(this.player.equipment_slots).forEach(eid => {
      const eq = EQUIP_DB[eid];
      if (eq && eq.effect.atk_boost) mult += eq.effect.atk_boost;
    });
    return Math.floor(this.baseATK() * mult);
  },
  expMultiplier() {
    let mult = 1.0;
    Object.values(this.player.equipment_slots).forEach(eid => {
      const eq = EQUIP_DB[eid];
      if (eq && eq.effect.exp_boost) mult += eq.effect.exp_boost;
    });
    return mult;
  },
  cdMultiplier() {
    let mult = 1.0;
    Object.values(this.player.equipment_slots).forEach(eid => {
      const eq = EQUIP_DB[eid];
      if (eq && eq.effect.cd_reduce) mult -= eq.effect.cd_reduce;
    });
    return Math.max(0.5, mult);
  },
  getEquippedSkill() { return SKILL_DB[this.player.skill_equipped] || SKILL_DB.defense; },

  // --- 技能 ---
  learnSkill(skillId) {
    if (this.player.skills_learned.includes(skillId)) return false;
    const sk = SKILL_DB[skillId];
    if (!sk) return false;
    if (this.player.coins < sk.cost) return false;
    this.player.coins -= sk.cost;
    this.player.skills_learned.push(skillId);
    this.save();
    return true;
  },
  equipSkill(skillId) {
    if (!this.player.skills_learned.includes(skillId)) return false;
    this.player.skill_equipped = skillId;
    this.save();
    return true;
  },

  // --- 装备 ---
  addEquipment(eqId) {
    if (this.player.equipment_owned.includes(eqId)) return false;
    this.player.equipment_owned.push(eqId);
    this.save();
    return true;
  },
  equipItem(eqId, slot) {
    this.player.equipment_slots[slot] = eqId;
    this.save();
    this.updateUI();
  },
  unequipSlot(slot) {
    delete this.player.equipment_slots[slot];
    this.save();
  },

  init() {
    // 优先从 localStorage 恢复，再尝试后端同步
    const saved = localStorage.getItem('fantasyAcademy_save');
    if (saved) {
      try { Object.assign(this.player, JSON.parse(saved)); } catch (e) {}
    }
    // 恢复登录状态
    const loggedUser = localStorage.getItem('fantasyAcademy_user');
    if (loggedUser) {
      try {
        const u = JSON.parse(loggedUser);
        this.player.id = u.id;
        this.player.name = u.nickname || u.username;
      } catch (e) {}
    }
    this.updateUI();
    // 后台静默同步到后端
    this._syncToServer();
  },

  async _syncToServer() {
    if (!this.player.id) return;
    console.log('📡 同步到后端...', this.player.id);
    const res = await ApiService.syncUser(this.player.id, this.serialize());
    if (res && res.user) {
      console.log('✅ 后端同步成功', res.user);
      this._loadFromServer(res.user);
    } else if (res && res.error) {
      console.warn('⚠️ 后端返回错误:', res.error);
    } else {
      console.warn('⚠️ 后端不可达，使用本地数据');
    }
  },

  _loadFromServer(user) {
    this.player.id = user.id;
    this.player.name = user.nickname || user.username;
    this.player.level = user.level || 1;
    this.player.exp = user.exp || 0;
    this.player.coins = user.coins || 0;
    this.player.gems = user.gems || 0;
    this.player.title = user.title || '见习学徒';
    if (user.achievements) this.player.achievements = user.achievements;
    if (user.boss_defeated) this.player.boss_defeated = user.boss_defeated;
    if (user.shop_owned) this.player.shop_owned = user.shop_owned;
    this.updateUI();
  },

  serialize() {
    return {
      nickname: this.player.name,
      level: this.player.level,
      exp: this.player.exp,
      expToNext: this.player.expToNext,
      coins: this.player.coins,
      gems: this.player.gems,
      title: this.player.title,
      achievements: this.player.achievements,
      boss_defeated: this.player.boss_defeated,
      shop_owned: this.player.shop_owned,
      skills_learned: this.player.skills_learned,
      skill_equipped: this.player.skill_equipped,
      equipment_owned: this.player.equipment_owned,
      equipment_slots: this.player.equipment_slots,
    };
  },

  save() {
    localStorage.setItem('fantasyAcademy_save', JSON.stringify(this.player));
    this._syncToServer();
  },

  // --- 登录/注册（被所有页面复用） ---
  async login(username, password) {
    const res = await ApiService.login(username, password);
    if (!res || res.error) {
      this.showToast('❌ ' + (res?.error || '网络错误'));
      return false;
    }
    const u = res.user;
    localStorage.setItem('fantasyAcademy_user', JSON.stringify(u));
    this.player.id = u.id;
    this.player.name = u.nickname || u.username;
    this.player.level = u.level || 1;
    this.player.exp = u.exp || 0;
    this.player.coins = u.coins || 0;
    this.player.gems = u.gems || 0;
    this.player.title = u.title || '见习学徒';
    this.player.achievements = u.achievements || [];
    this.player.boss_defeated = u.boss_defeated || [];
    this.player.shop_owned = u.shop_owned || [];
    this.save();
    this.updateUI();
    this.showToast('👋 欢迎回来，' + this.player.name + '！');
    return true;
  },

  async register(username, password) {
    const res = await ApiService.register(username, password);
    if (!res || res.error) {
      this.showToast('❌ ' + (res?.error || '网络错误'));
      return false;
    }
    const u = res.user;
    localStorage.setItem('fantasyAcademy_user', JSON.stringify(u));
    this.player.id = u.id;
    this.player.name = u.nickname || u.username;
    this.player.level = 1;
    this.player.exp = 0;
    this.player.coins = 50;
    this.player.gems = 5;
    this.player.title = '见习学徒';
    this.player.achievements = [];
    this.player.boss_defeated = [];
    this.player.shop_owned = [];
    this.save();
    this.updateUI();
    this.showToast('🎉 注册成功！欢迎加入幻想学院');
    return true;
  },

  // 升级考核阈值（头衔变更等级）
  _examLevels: [5, 10, 20, 35, 50, 80, 100],

  // --- 经验/金币/宝石 ---
  addExp(amount) {
    if (this.player.level_exam_pending) {
      this.showToast('🔒 你需要先通过魔法学院的升级考核才能继续获取经验！');
      return;
    }
    const final = Math.floor(amount * this.expMultiplier());
    this.player.exp += final;
    while (this.player.exp >= this.player.expToNext) {
      this.player.exp -= this.player.expToNext;
      const nextLv = this.player.level + 1;
      // 检查是否需要考核
      if (this._examLevels.includes(nextLv)) {
        this.player.level_exam_pending = true;
        this.player.exam_level_target = nextLv;
        this.player.expToNext = Math.floor(this.player.expToNext * 1.4);
        this.player.exp = 0;
        this.showToast('⚠️ 需要前往魔法学院通过升级考核才能晋升！魔法球已变为金色...');
        this.updateUI();
        this.save();
        return;
      }
      this.player.level++;
      this.player.expToNext = Math.floor(this.player.expToNext * 1.4);
      this._onLevelUp();
    }
    this.updateUI();
    this.save();
  },

  // 通过升级考核
  passLevelExam() {
    if (!this.player.level_exam_pending) return false;
    this.player.level_exam_pending = false;
    this.player.level = this.player.exam_level_target;
    this._onLevelUp();
    this.player.exp = 0;
    this.updateUI();
    this.save();
    return true;
  },

  // 魔法球状态
  magicBallState() {
    return this.player.level_exam_pending ? 'gold' : 'blue';
  },

  _onLevelUp() {
    this.showToast('🎉 晋升了！达到 Lv.' + this.player.level);
    const titles = [
      { lv: 1, t: '见习学徒' },{ lv: 5, t: '初级法师' },
      { lv: 10, t: '中级术士' },{ lv: 20, t: '高级贤者' },
      { lv: 35, t: '大法师' },{ lv: 50, t: '传奇法师' },
      { lv: 80, t: '至尊贤者' },{ lv: 100, t: '创世神' },
    ];
    for (let i = titles.length - 1; i >= 0; i--) {
      if (this.player.level >= titles[i].lv) {
        this.player.title = titles[i].t;
        break;
      }
    }
  },

  addCoins(amount) {
    this.player.coins += amount;
    this.updateUI();
    this.save();
  },

  addGems(amount) {
    this.player.gems += amount;
    this.updateUI();
    this.save();
  },

  // --- UI更新 ---
  updateUI() {
    const p = this.player;
    document.querySelectorAll('[data-stat="level"]').forEach(el => el.textContent = p.level);
    document.querySelectorAll('[data-stat="exp"]').forEach(el => el.textContent = p.exp);
    document.querySelectorAll('[data-stat="expToNext"]').forEach(el => el.textContent = p.expToNext);
    document.querySelectorAll('[data-stat="coins"]').forEach(el => el.textContent = p.coins);
    document.querySelectorAll('[data-stat="gems"]').forEach(el => el.textContent = p.gems);
    document.querySelectorAll('[data-stat="title"]').forEach(el => el.textContent = p.title);
    document.querySelectorAll('[data-stat="name"]').forEach(el => el.textContent = p.name);

    const expPct = Math.min(100, Math.round((p.exp / p.expToNext) * 100));
    document.querySelectorAll('[data-stat="expPercent"]').forEach(el => {
      el.style.width = expPct + '%';
    });
    document.querySelectorAll('[data-stat="expLabel"]').forEach(el => {
      el.textContent = p.exp + '/' + p.expToNext;
    });
  },

  showToast(msg) {
    const toast = document.getElementById('game-toast') || document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), 2500);
  },
};

// ==================== 动画工具 ====================
const GameAnim = {
  fadeInUp(el, delay = 0) {
    if (!el) return;
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = `all 0.5s ease ${delay}s`;
    requestAnimationFrame(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
  },
  staggerFadeIn(selector, staggerMs = 80) {
    document.querySelectorAll(selector).forEach((el, i) => {
      this.fadeInUp(el, i * staggerMs / 1000);
    });
  },
  numberCount(el, target, duration = 1000) {
    if (!el) return;
    const start = parseInt(el.textContent) || 0;
    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      el.textContent = Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};

// ==================== 页面过渡 ====================
const PageTransition = {
  init() {
    if (!document.getElementById('pageTransition')) {
      const overlay = document.createElement('div');
      overlay.id = 'pageTransition';
      overlay.style.cssText =
        'position:fixed;top:0;left:0;width:100%;height:100%;' +
        'background:#000;z-index:9999;pointer-events:none;' +
        'opacity:1;transition:opacity 0.5s ease;';
      document.body.appendChild(overlay);
    }
    const overlay = document.getElementById('pageTransition');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.style.opacity = '0';
        setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 600);
      });
    });
    document.querySelectorAll('.back-to-map').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.exitTo(link.getAttribute('href'));
      });
    });
  },
  exitTo(url) {
    let overlay = document.getElementById('pageTransition');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pageTransition';
      overlay.style.cssText =
        'position:fixed;top:0;left:0;width:100%;height:100%;' +
        'background:#000;z-index:9999;pointer-events:all;' +
        'opacity:0;transition:opacity 0.45s ease;';
      document.body.appendChild(overlay);
    }
    overlay.style.pointerEvents = 'all';
    requestAnimationFrame(() => { overlay.style.opacity = '1'; });
    setTimeout(() => { window.location.href = url; }, 450);
  },
};

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  GameState.init();
  PageTransition.init();
  GameAnim.staggerFadeIn('.building-card', 60);
});
