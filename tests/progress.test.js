const test=require('node:test')
const assert=require('node:assert/strict')
const P=require('../minigame/puzzle')
const session=require('../minigame/session')
const cloudSave=require('../minigame/cloud')
const {merge,saveProfile}=require('../cloudfunctions/lightIslandSave/save')

function memory(level=1){
  let saved={records:{}}
  for(let i=1;i<level;i++) saved.records[i]=50
  return {
    now:Date.UTC(2026,11,30,15,59),
    time(){return this.now},
    read:()=>structuredClone(saved),
    write(v){saved=structuredClone(v);return true}
  }
}
function solve(g) {
  for(let i=0;i<160 && !g.round.won;i++) {
    assert.ok(g.move(P.hint(g.round.board)).length)
  }
  assert.equal(g.round.won,true)
}
test('unlock route, undo and resume on every lock level',()=>{
  for(let i=1;i<=36;i++){
    const h=memory(i), g=session(P,h), b=g.round.board
    if(!b.locked) continue
    assert.ok(!b.route.includes(b.gate))
    assert.deepEqual(g.move(b.gate),[])
    while(b.locked)assert.ok(g.move(P.hint(b)).length)
    const resumed=session(P,h)
    assert.deepEqual(resumed.round.board.tiles,b.tiles)
    assert.equal(resumed.round.board.locked,false)
    resumed.undo()
    assert.equal(resumed.round.board.locked,true)
    assert.deepEqual(resumed.move(b.gate),[])
    solve(resumed)
    assert.equal(resumed.best,b.par)
  }
})
test('opposite gears are reversible from either end and survive a reload',()=>{
  const h=memory(19), g=session(P,h), b=g.round.board
  const [i,j]=b.pair, old=b.tiles.slice()
  assert.ok(b.reverse)
  g.move(i)
  assert.equal(P.distance(old[i],b.tiles[i]),1)
  assert.equal(P.distance(old[j],b.tiles[j]),3)
  const loaded=session(P,h)
  loaded.move(j)
  assert.deepEqual(loaded.round.board.tiles,old)
  loaded.undo();loaded.undo()
  assert.deepEqual(loaded.round.board.tiles,old)
  assert.deepEqual(session(P,h).round.history,[])
})
test('all hints converge after random player choices, including locked and reversed pairs',()=>{
  const rand=P.random(8)
  for(let i=1;i<=36;i++)for(let repeat=0;repeat<10;repeat++){
    const g=session(P,memory(i))
    for(let k=0;k<40;k++) g.move(Math.floor(rand()*g.round.board.tiles.length))
    solve(g)
  }
})
test('help, star upgrades and permanent buildings',async()=>{
  const h=memory(),g=session(P,h)
  await g.help()
  const r=session(P,h)
  assert.equal(r.round.helps,1)
  solve(r)
  assert.equal(r.stars[1],2)
  r.restart();solve(r)
  assert.equal(r.stars[1],3)
  assert.equal(r.round.first,false)
  assert.equal(r.built(0),1)
  r.restart();r.move(0);await r.help();solve(r)
  assert.equal(r.stars[1],3)
  assert.equal(r.round.rating,1)
  assert.equal(session(P,h).round.level,2)
})
test('Beijing midnight, year boundary, repeat wins and missed days',()=>{
  const h=memory(),g=session(P,h)
  g.move(1);g.openDaily()
  assert.equal(g.round.day,20261230)
  g.move(P.hint(g.round.board))
  const reloaded=session(P,h)
  reloaded.openDaily()
  assert.equal(reloaded.round.history.length,1)
  solve(reloaded)
  reloaded.restart();solve(reloaded)
  assert.equal(reloaded.days,1)
  assert.equal(reloaded.round.first,false)
  h.now+=60000
  reloaded.openDaily()
  assert.equal(reloaded.round.day,20261231)
  assert.equal(reloaded.streak,1)
  solve(reloaded)
  h.now+=86400000
  reloaded.openDaily()
  assert.equal(reloaded.round.day,20270101)
  solve(reloaded)
  assert.equal(reloaded.streak,3)
  h.now+=2*86400000
  reloaded.openDaily()
  assert.equal(reloaded.streak,0)
  solve(reloaded)
  assert.equal(reloaded.streak,1)
  assert.equal(reloaded.days,4)
  assert.equal(session(P,h).round.history.length,1)
})
test('cloud off switch skips the SDK',()=>{
  const config={...require('../minigame/config'),cloudEnabled:false}
  const api={get cloud(){throw Error('unexpected network access')}}
  assert.equal(cloudSave(api,config),null)
})
test('WeChat uses the configured environment, sends only milestones and verifies the response',async()=>{
  const config=require('../minigame/config')
  let calls=0,initializations=0
  const sync=cloudSave({cloud:{
    init(options){initializations++;assert.equal(options.env,config.environment)},
    async callFunction(options){
      calls++
      assert.equal(options.name,'lightIslandSave')
      assert.equal(options.config.env,config.environment)
      assert.deepEqual(Object.keys(options.data.profile).sort(),['records','stamps','stars'])
      return calls===1?{result:{profile:options.data.profile}}:{result:{}}
    }
  }},config)
  const profile={records:{1:3},stars:{1:3},stamps:{}}
  assert.deepEqual(await sync(profile),profile)
  await assert.rejects(sync(profile),/存档暂不可用/)
  assert.equal(initializations,1)
})
test('cloud merge ignores bad fields, invalid dates and future stamps',()=>{
  const incoming={openid:'fake',records:{1:3,2:-3,3:4},stars:{1:7},stamps:{20261217:12,20261232:1,20270102:4}}
  const old={records:{1:5},stars:{1:2},stamps:{20261217:23}}
  assert.deepEqual(merge(old,incoming,Date.UTC(2027,0,1)),{records:{1:3},stars:{1:2},stamps:{20261217:12}})
})
test('cloud version conflict re-reads and combines both devices',async()=>{
  let current={rev:1,payload:{records:{1:6},stars:{1:1}}}
  const store={
    read:async()=>current,
    update:async(rev,payload)=>{
      if(rev===1){
        current={rev:2,payload:{records:{1:5,2:4},stars:{1:2,2:3}}}
        return false
      }
      current={rev:rev+1,payload};return true
    }
  }
  const profile=await saveProfile(store,{records:{1:3},stars:{1:3}})
  assert.equal(current.rev,3)
  assert.deepEqual(profile.records,{1:3,2:4})
  assert.deepEqual(profile.stars,{1:3,2:3})
})
test('simulated sync restores an untouched game and never replaces a started board',async()=>{
  for(const started of [true,false]) {
    const host=memory()
    host.sync=async()=>({records:{1:3,2:4},stars:{1:3,2:3}})
    const g=session(P,host)
    if(started)g.move(1)
    await new Promise(setImmediate)
    assert.equal(g.unlocked(),3)
    assert.equal(g.round.level,started?1:3)
    assert.equal(g.round.history.length,started?1:0)
    host.sync=async()=>{throw new Error('offline')}
    await g.sync()
    assert.match(g.cloud,/离线/)
    solve(g)
    assert.ok(host.read().records[g.round.level])
  }
})
