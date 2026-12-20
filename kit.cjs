'use strict';
// Node.js, no third-party dependencies. Run from any directory.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = __dirname;
const pv = path.join(root, '02-pv');
const story = path.join(pv, 'PV_分镜方案');
const game = path.join(root, '03-game/play');
const src = path.join(pv, 'PV_首版/源代码');

function input(base, file) {
  const abs = path.resolve(base, file);
  assert(abs.startsWith(root + path.sep), '路径超出仓库 ' + file);
  assert(fs.statSync(abs).isFile() && fs.statSync(abs).size, '文件缺失或为空 ' + file);
  return abs;
}
function png(base, file) {
  const data = fs.readFileSync(input(base, file));
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
  return data;
}
function gameHTML(embed) {
  const html = fs.readFileSync(input(game, 'index.html'), 'utf8');
  const sprites = new Set();
  const result = html.replace(/assets\/[a-z0-9_]+\.png/g, file => {
    sprites.add(file);
    const data = png(game, file);
    return embed ? 'data:image/png;base64,' + data.toString('base64') : file;
  });
  assert.equal(sprites.size, 7, '检查游戏贴图数');
  if (embed) assert(!result.includes('assets/'), '仍有未处理的相对资源，请检查');
  return result;
}
function check() {
  const poster = png(root, '01-poster/LULU_夜城飞跃_16x9.png');
  assert.equal(poster.readUInt32BE(16) * 9, poster.readUInt32BE(20) * 16);
  console.log('海报通过 · ' + poster.readUInt32BE(16) + ' × ' + poster.readUInt32BE(20));
  gameHTML(false);
  const p = JSON.parse(fs.readFileSync(input(story, '逐镜时间轴.json'), 'utf8'));
  assert.deepEqual([p.width,p.height,p.fps,p.frames,p.duration],[1920,1080,25,2157,86.28]);
  assert.deepEqual([p.packs.length,p.shots.length,p.lyrics.length,p.type_events.length],[10,67,18,50]);
  const frame = t => Math.round(t * p.fps);
  let cursor = 0;
  for (const s of p.shots) {
    assert.deepEqual([s.frame,frame(s.start),s.out_frame,frame(s.end)],
      [cursor,cursor,cursor+s.frames,cursor+s.frames],s.id);
    assert(s.frames > 0 && p.packs.some(k => k.id === s.pack),s.id);
    cursor = s.out_frame;
  }
  assert.equal(cursor,p.frames);
  cursor = 0;
  for (const k of p.packs) {
    const shots = p.shots.filter(s => s.pack === k.id);
    assert.deepEqual(shots.map(s => s.id),k.master_shots,k.id);
    assert.equal(shots[0].frame,cursor,k.id);
    assert.equal(frame(k.start),cursor,k.id);
    assert.equal(k.duration * p.fps,k.cut_frames+k.pad_frames,k.id);
    cursor += k.cut_frames;
    assert.equal(shots.at(-1).out_frame,cursor,k.id);
    assert.equal(frame(k.end),cursor,k.id);
    assert(k.prompt.trim(),k.id);
    for (const f of k.pics) png(story,f);
  }
  assert.equal(cursor,p.frames);
  for (const e of p.type_events) {
    assert(p.lyrics.some(l => l.id === e.lyric_id),e.id);
    assert(e.in_frame >= 0 && e.in_frame < e.out_frame && e.out_frame <= p.frames,e.id);
    assert.deepEqual([frame(e.start),frame(e.end)],[e.in_frame,e.out_frame],e.id);
  }
  for (const f of [p.assets.game,p.assets.logo,p.assets.layers,'H3/Master.txt','英文歌词_预排.srt']) input(story,f);
  for (const f of [...p.assets.posters,p.assets.gameplay]) png(story,f);
  const orbit = p.layout.skill_orbit;
  for (const id of [...orbit.inner.ids,...orbit.outer.ids]) png(story,p.assets.skill_folder+id+'.png');
  for (const id of orbit.inner.ids) png(src,'metalAssets/s_'+id+'.png');
  for (const [id] of p.layout.skill_hexes.tiles) png(src,'metalAssets/h_'+id+'.png');
  for (const f of ['world.py','geo.vert','lens.glsl','sky.glsl','light.glsl','surface.glsl',
    'metal.cjs','posters.cjs','render.cjs','score.cjs','mix.cjs','verify.cjs']) input(src,f);
  console.log('PV 通过 · 10 段、67 镜、50 条字卡、2157 帧，时间轴连续，素材齐全');
  require('./03-game/test.cjs');
}
const action = process.argv[2] || 'check';
if (action === 'check') {
  check();
} else if (action === 'game') {
  const file = path.join(root,'dist','对抗路直播间.html');
  const result = gameHTML(true);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if (fs.existsSync(file)) throw Error('请先另存或移走旧文件 ' + file);
  fs.writeFileSync(file,result,{flag:'wx'});
  console.log('单文件游戏已导出至 ' + file);
} else {
  console.error('用法  node kit.cjs check   或   node kit.cjs game');
  process.exitCode = 1;
}
