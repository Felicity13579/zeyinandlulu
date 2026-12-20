'use strict';

// 从仓库根目录执行 node 03-game/test.cjs，或进入本目录执行 node test.cjs。
// 只验证随包 HTML 的战斗逻辑和 PNG 文件信息。不会打开浏览器、绘图、播放声音或写入存档。
// 此脚本会执行本地游戏代码，仅用于你信任的项目副本。

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const play = path.join(__dirname, 'play');
const html = fs.readFileSync(path.join(play, 'index.html'), 'utf8');
const match = html.match(/<script>\s*([\s\S]*?)<\/script>/i);
assert.ok(match, 'play/index.html 中缺少游戏脚本');
const source = match[1];

const pngs = ['lulu', 'boss_ai', 'boss_qipao', 'boss_angel', 'boss_queen', 'dragons', 'lobby_stickers'];
for (const key of pngs) {
  const file = 'assets/' + key + '.png';
  assert.ok(source.includes(file), '游戏未引用 ' + file);
  const buf = fs.readFileSync(path.join(play, file));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file + ' 不是有效的 PNG 文件头');
  const dimensions = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  assert.deepEqual(dimensions, key === 'lobby_stickers' ? [1672, 941] : [1254, 1254], file + ' 尺寸变化');
}

// 此函数在游戏闭包内调用，直接使用原来的 update、damage、dealCards 等实现。
function runGameChecks() {
  buildScenery = () => {};
  Math.random = seeded(20261220);
  let checks = 0;
  const eq = (actual, expected, name) => {
    assert.equal(actual, expected, name);
    checks++;
  };
  const begin = () => { start(); beginPlay(); };
  const nextSpawn = () => { simTime = nextBoss - STEP; update(STEP); };
  const arrowHit = (victim, owner, amount) => damage(victim, { owner, kind: 'arrow', damage: amount });

  // 默认阵容和基础数值
  resetMatch();
  eq(fighters.length, 10, '1 名玩家和 9 名机器人');
  eq(skills.length, 35, '技能卡数量');
  eq(Object.keys(weaponNames).length, 13, '玩家武器总数');
  eq([styles.length, playerSkins.length, specials.length].join('x'), '5x5x4', '局前选择');
  eq(Math.round(player.baseDamage), 30, '默认流派木弓伤害');
  eq(player.hp, 120, '默认生命');
  eq(needXP(player), 100, '首次升级');
  eq(armorReduction(10), 0.55, '护甲上限');
  eq(fighters.slice(1).every(f => f.special !== 2), true, '机器人不能带篮筐');
  upgrade(fighters[1], 'guard');
  eq(fighters[1].skills.guard, 0, '机器人不能学免死盾');
  begin();
  eq(state, 'play', '开场进入战斗');
  eq(player.shield, 3.1, '入场保护');

  // 第 90、180、270 秒。直接定位到触发前一个物理步，避免长时间等待。
  simTime = 90 - STEP;
  update(STEP);
  eq(boss.name, '苍雷巨龙', '首条龙');
  eq(boss.maxHp, 600, '首条龙生命');
  const first = boss;
  simTime = 180 - STEP;
  update(STEP);
  eq(boss, first, '有龙存活时跳过刷新');
  eq(nextBoss, 270, '下次仍按固定时点检查');
  arrowHit(boss, player, 100);
  eq(boss.hp, 510, '苍雷减伤 10%');
  arrowHit(boss, player, 3000);
  update(STEP);
  eq(boss, null, '击败后清理首领');
  const drops = loot.filter(x => x.reserved);
  const amounts = ['gem', 'heart', 'relic'].map(kind => drops.filter(p => p.kind === kind).length);
  eq(amounts.join('/'), '20/2/1', '20 颗水晶、2 颗爱心、1 件秘宝');
  eq(drops.reduce((n, p) => n + p.value, 0), 158, '一级玩家首次屠龙的水晶总经验');
  nextSpawn();
  eq(boss.name, '翡翠风龙', '第二条龙');
  eq(boss.maxHp, 1200, '第二条龙生命');
  arrowHit(boss, player, 100);
  eq(boss.hp, 1190, '翡翠减伤 90%');

  // 秘宝与多级奖励逐个弹出，刷新避开原先的三张卡。
  player.xp = 245;
  bonusPicks = 1;
  checkLevel(player);
  eq(bonusCard, true, '秘宝优先');
  choose(0);
  eq(player.level, 2, '领取二级奖励');
  choose(0);
  eq(player.level, 3, '领取三级奖励');
  choose(0);
  eq(state, 'play', '奖励结算完成');
  eq(player.xp, 0, '消耗 100 + 145 经验');
  specialPick = 2;
  begin();
  dealCards(true);
  const oldCards = choices;
  reroll();
  eq(choices.filter(card => oldCards.includes(card)).length, 0, '刷新不重复');
  eq(canRefresh(), false, '同级限刷一次');
  const drafts = 150;
  for (let i = 0; i < drafts; i++) {
    dealCards();
    assert.ok(choices.some(card => !weapons[card.id]), '第 ' + (i + 1) + ' 轮缺少非武器强化');
    assert.equal(choices.length, 3, '每轮三张卡');
    assert.equal(new Set(choices).size, 3, '同轮的卡片应互不相同');
  }

  // 保命、短时连击和近战遮挡
  state = 'play';
  player.shield = 0;
  arrowHit(player, fighters[1], 9999);
  eq(player.hp, 60, '篮筐半血复活');
  eq(player.revived, true, '复活标记');
  player.shield = 0;
  simTime += 1;
  arrowHit(player, fighters[1], 9999);
  eq(state, 'over', '同一局不会再次复活');
  specialPick = 0;
  begin();
  player.shield = 0;
  arrowHit(player, fighters[1], 60);
  arrowHit(player, fighters[1], 60);
  eq(player.hp, 36, '连续两击时追加损失限制');
  eq(player.burstUntil, 0.08, '固定 80 毫秒窗口');
  simTime = 0.1;
  upgrade(player, 'guard');
  eq(player.guardAt, 10.1, '免死盾首次充能');
  simTime = 10.1;
  updateHealth(player, STEP);
  eq(player.guardCount, 1, '免死盾就绪');
  arrowHit(player, fighters[1], 9999);
  eq(player.guardCount, 0, '消耗护盾');
  eq(state, 'play', '挡住致命一击');
  const setupWall = () => {
    walls = [{ x: 1040, y: 986, w: 10, h: 34 }];
    const target = fighters[1];
    target.x = 1100;
    target.y = 1000;
    return target;
  };
  begin();
  const target = setupWall();
  meleeStrike(player, 'rapier', 0, 0, 25, 1);
  eq(target.hp, 100, '墙后不可刺中');
  walls = [];
  meleeStrike(player, 'rapier', 0, 0, 25, 1);
  eq(target.hp, 75, '移开墙后可以刺中');

  // 四种形态和第五次回环。让机器人补刀，掉落依旧为玩家保留。
  begin();
  for (let n = 1; n <= 5; n++) {
    nextSpawn();
    eq(boss.form, (n - 1) % 4, '第 ' + n + ' 次形态');
    eq(boss.maxHp, 600 * n, '第 ' + n + ' 次生命');
    eq(fighters.length, 11, '首领单独占第 11 个位置');
    player.shield = 0;
    arrowHit(player, boss, 1);
    if (n === 3) {
      eq(player.slow, 0.65, '冰龙减速');
      eq(player.slowUntil, simTime + 2, '减速持续时间');
    }
    if (n === 4) {
      eq(player.burns.length, 1, '火龙灼烧层数');
      eq(player.burns[0].damage, 6, '基础灼烧伤害');
    }
    arrowHit(boss, fighters[1], 100);
    eq(boss.hp, 600 * n - 50, '机器人打龙半伤');
    arrowHit(boss, fighters[1], 100000);
    update(STEP);
    eq(loot.filter(p => p.reserved).length, 23 * n, '专属奖励累计');
  }

  begin();
  handlers.keydown({ code: 'KeyW', preventDefault() {} });
  handlers.blur();
  eq(state, 'pause', '失焦暂停');
  eq(keys.size, 0, '清理按键');
  handlers.keydown({ code: 'Escape' });
  eq(state, 'play', '恢复战斗');
  const behindWall = setupWall();
  launch(player, 'arrow', 0);
  for (let i = 0; i < 20; i++) moveShots(STEP);
  eq(behindWall.hp, 100, '普通木弓不可穿墙');
  launch(player, 'laser', 0);
  eq(behindWall.hp, 70, '天籁之音可穿墙');

  let combinations = 0;
  for (let skin = 0; skin < 5; skin++) {
    for (let style = 0; style < 5; style++) {
      for (let special = 0; special < 4; special++) {
        skinPick = skin;
        stylePick = style;
        specialPick = special;
        begin();
        assert.equal(player.skin, skin, '外观选择');
        assert.equal(player.style, style, '流派选择');
        assert.equal(player.special, special, '特技选择');
        assert.equal(player.maxHp, style === 3 ? 160 : 120, '不同外观保持流派生命值');
        assert.equal(player.speed, 191 * (style === 0 ? 1.1 : 1), '不同外观保持流派速度');
        combinations++;
      }
    }
  }
  return { checks, drafts, combinations };
}

// 仅在内存里把自动启动换成测试入口，保留原始游戏文件。
const hook = /^resetMatch\(\);\s*(?=let last=performance\.now\(\))/m;
assert.match(source, hook, '游戏启动代码已变动，请核对测试入口');
const instrumented = source.replace(hook, () => 'globalThis.result = (' + runGameChecks.toString() + ')();\n');

const handlers = Object.create(null);
const stub = {
  addEventListener(name, fn) { handlers[name] = fn; },
  getContext: () => ({}),
  getBoundingClientRect: () => ({ top: 0, left: 0, right: 1280, bottom: 720 })
};
const context = {
  assert, handlers,
  window: stub,
  document: { ...stub, getElementById: () => stub },
  Image: class {}, Path2D: class {},
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  matchMedia: () => ({ matches: false }),
  performance: { now: () => 0 },
  requestAnimationFrame() {}
};
vm.runInNewContext(instrumented, context, { filename: 'play/index.html', timeout: 10000 });
const { checks, drafts, combinations } = context.result;
console.log('通过 ' + checks + ' 项逻辑断言、' + drafts + ' 轮随机发牌、' + combinations + ' 种局前组合及 ' + pngs.length + ' 张 PNG 的引用和尺寸检查。');
console.log('本次为无绘制测试。画面、音效和触摸操作请另用浏览器检查。');
