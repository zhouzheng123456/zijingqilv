const test = require('node:test')
const assert = require('node:assert/strict')
const P = require('../minigame/puzzle')
const session = require('../minigame/session')
const video = require('../minigame/reward')
function memory() {
  let data
  return {read:()=>data,write:v=>{data=JSON.parse(JSON.stringify(v));return true}}
}
function solve(game) {
  const r=game.round
  for (let i=0;i<r.board.n*r.board.n*3 && !r.won;i++) {
    const index=P.hint(r.board)
    assert.notEqual(index,-1)
    game.move(index)
  }
  assert.equal(r.won,true)
}
test('all story levels are distinct, unsolved and solvable at par without ads',()=>{
  const host=memory()
  const game=session(P,host)
  const seen=new Set()
  for(let i=1;i<=P.total;i++) {
    game.select(i)
    const r=game.round
    assert.equal(r.level,i)
    assert.equal(r.board.pair.length,i<13?0:2)
    assert.ok(r.lit.size<r.board.tiles.length)
    seen.add(r.board.tiles.join(','))
    solve(game)
    assert.equal(game.best,r.board.par)
    assert.equal(session(P,host).round.level,Math.min(i+1,P.total))
  }
  assert.equal(seen.size,P.total)
})
test('two years of daily boards are repeatable and can be completed',()=>{
  for(let i=0;i<730;i++){
    const date=Number(new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10).replace(/-/g,''))
    const b=P.create(0,date)
    assert.deepEqual(b,P.create(0,date))
    assert.ok(P.powered(b).size<b.tiles.length)
    for(let k=0;k<b.par;k++) P.turn(b,P.hint(b))
    assert.equal(P.powered(b).size,b.tiles.length)
  }
})
test('locked levels, daily switch, pair undo, best scores, sound and reset',()=>{
  const host=memory(),g=session(P,host)
  g.select(3)
  assert.equal(g.round.level,1)
  g.move(1)
  g.toggleDay()
  const b=g.round.board, before=b.tiles.slice()
  assert.equal(g.move(b.pair[0]).length,2)
  for(const i of b.pair) assert.notEqual(b.tiles[i],before[i])
  g.undo()
  assert.deepEqual(b.tiles,before)
  solve(g)
  assert.equal(g.best,b.par)
  g.toggleDay()
  assert.equal(g.round.history.length,1)
  solve(g)
  g.restart()
  g.move(0)
  solve(g)
  assert.equal(g.best,3)
  g.toggleSound()
  const loaded=session(P,host)
  assert.equal(loaded.muted,true)
  loaded.toggleDay()
  assert.equal(loaded.best,b.par)
})
test('ad cancellation, failure, busy protection and completed playback',async()=>{
  const host=memory()
  let close,error,calls=0
  const api={createRewardedVideoAd:()=>({
    onClose:f=>close=f,onError:f=>error=f,show(){calls++;return Promise.resolve()}
  })}
  assert.equal(video(api,''),null)
  host.ad=video(api,'test')
  const g=session(P,host)
  await g.help();await g.help()
  assert.equal(calls,0)
  const help=g.help()
  await g.help()
  g.move(1);g.toggleDay()
  assert.equal(g.round.history.length,0)
  assert.equal(calls,1)
  close({isEnded:false})
  assert.match(await help,/未看完/)
  const failed=g.help()
  await Promise.resolve()
  error(new Error())
  assert.match(await failed,/暂不可用/)
  const completed=g.help()
  await Promise.resolve()
  close({isEnded:true})
  assert.ok((await completed).count>0)
  assert.equal(g.round.helps,3)
  assert.equal(g.busy,false)
  g.toggleDay()
  for(let i=0;i<5;i++) await g.help()
  assert.equal(calls,3)
})
test('retry rejected show once and recover after no fill',async()=>{
  let tries=0
  const ad=video({createRewardedVideoAd:()=>({
    onClose(){},onError(){},show(){tries++;return Promise.reject(new Error('no fill'))},load(){return Promise.resolve()}
  })},'test')
  await assert.rejects(ad(),/no fill/)
  await assert.rejects(ad(),/no fill/)
  assert.equal(tries,4)
})
test('WeChat entry loads, responds to touch, stores a win and resumes in a simulated host',()=>{
  const config=require('../project.config.json')
  assert.equal(config.compileType,'game')
  assert.equal(config.miniprogramRoot,'minigame/')
  const g={addColorStop(){}}
  const ctx=new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g},{get:(obj,key)=>obj[key]||(()=>{})})
  const listeners={}
  let saved,draw
  global.wx={
    createCanvas:()=>({getContext:()=>ctx}),
    getWindowInfo:()=>({windowWidth:390,windowHeight:848,pixelRatio:2,safeArea:{top:40,bottom:814}}),
    getMenuButtonBoundingClientRect:()=>({bottom:64}),
    getStorageSync:()=>null,setStorageSync:(key,data)=>saved=data,
    onTouchStart:f=>listeners.tap=f,onHide:f=>listeners.hide=f,onShow:f=>listeners.show=f,
    onWindowResize:f=>listeners.resize=f
  }
  global.requestAnimationFrame=f=>draw=f
  require('../minigame/game')
  listeners.hide();draw();listeners.show();listeners.resize()
  for(const [x,y] of [[154,300],[318,382],[154,464]])listeners.tap({touches:[{clientX:x,clientY:y+64}]})
  assert.equal(saved.records[1],3)
  delete global.wx
  delete global.requestAnimationFrame
})
