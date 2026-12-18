const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const P=require('../minigame/puzzle')
const session=require('../minigame/session')
const ranking=require('../minigame/rank')
function memory(initial={}){
  let data=initial
  return {read:()=>structuredClone(data),write:d=>{data=structuredClone(d);return true}}
}
function solve(g){
  for(let i=0;i<130 && !g.round.won;i++){
    const b=g.round.board, k=P.hint(b)
    assert.ok(P.visible(b,k,g.round.lit))
    assert.ok(g.move(k).length)
  }
  assert.ok(g.round.won)
}
test('all special islands, portal crossing, fog and random moves',()=>{
  const rand=P.random(40)
  for(let id=37;id<=54;id++) {
    const b=P.create(id)
    assert.equal(b.fog,id>=43)
    assert.equal(b.portals.length,id<=42||id>=49?2:0)
    if(id===37){
      assert.ok(!P.powered(b).has(b.portals[1]))
      P.turn(b,7)
      assert.ok(P.powered(b).has(b.portals[1]))
    }
    if(b.fog) {
      const hidden=b.tiles.findIndex((_,k)=>!P.visible(b,k))
      assert.notEqual(hidden,-1)
      assert.deepEqual(P.turn(b,hidden),[])
    }
    for(let n=0;n<15;n++){
      const g=session(P,memory())
      g.challenge(g.social.encode(id,0,b.par,0))
      for(let j=0;j<40;j++)g.move(Math.floor(rand()*36))
      solve(g)
      assert.deepEqual(g.records,{})
    }
  }
})
test('a challenge preserves the original board, can be retried and cannot award story stars',()=>{
  const h=memory(),g=session(P,h)
  g.move(1)
  const before=structuredClone(g.round)
  for(const [moves,helps,expected] of [[4,0,'赢得挑战'],[3,0,'平局'],[3,1,'赢得挑战']]){
    const code=g.social.encode(1,0,moves,helps)
    assert.ok(g.challenge(code))
    solve(g)
    assert.equal(g.round.outcome,expected)
    g.restart()
    assert.equal(g.round.invite.code,code)
    g.leave()
    assert.deepEqual(g.round,before)
  }
  assert.equal(g.social.duels.length,3)
  assert.deepEqual(g.stars,{})
  assert.deepEqual(g.social.collected(),[])
  assert.deepEqual(session(P,h).round.history,[1])
  assert.equal(g.challenge(37),true)
  solve(g)
  assert.equal(g.round.offer.level,37)
  assert.equal(g.social.duels.length,3)
  assert.equal(g.unlocked(),1)
})
test('dated challenge across days and incorrect codes',()=>{
  const h=memory(),g=session(P,h)
  const v=g.social,code=v.encode(0,20261218,21,0)
  for(const invalid of [null,'',{},code+'0',v.encode(55,0,1,0),v.encode(0,20260230,2,1),'L1-3-1-ZZ']){
    assert.equal(g.challenge(invalid),false)
  }
  g.openDaily()
  const previous=g.round
  assert.ok(g.challenge(code.toLowerCase()))
  assert.deepEqual(g.round.board,P.create(0,20261218))
  solve(g)
  assert.equal(g.days,0)
  g.leave()
  assert.equal(g.round,previous)
  for(let i=1;i<=12;i++){
    g.challenge(v.encode(i,0,5,0))
    solve(g)
  }
  assert.equal(session(P,h).social.duels.length,10)
})
test('collection, placement, postcard and migration of the previous 36-level profile',()=>{
  const old={records:Object.fromEntries(Array.from({length:36},(_,i)=>[i+1,50]))}
  const h=memory(old),g=session(P,h)
  assert.equal(g.round.level,37)
  assert.equal(g.social.total(),36)
  g.decorate(0,8)
  assert.equal(g.social.placed(0),-1)
  g.decorate(0,0);g.decorate(1,1)
  const loaded=session(P,h)
  assert.equal(loaded.social.placed(0),0)
  assert.equal(loaded.social.placed(1),1)
  const v=loaded.social
  const offer=v.parse(v.encode(1,0,3,0))
  assert.equal(offer.decor,0)
  const another=session(P,memory())
  another.challenge(offer.code)
  assert.equal(another.social.owned(0),false)
  loaded.decorate(0,-1)
  assert.equal(session(P,h).social.placed(0),-1)
  for(let i=37;i<=54;i++){loaded.select(i);solve(loaded)}
  loaded.openDaily();solve(loaded)
  assert.equal(loaded.social.collected().length,9)
})
test('ranking publishes only after opt-in, serializes updates and allows removal',async()=>{
  const writes=[],messages=[]
  const api={
    setUserCloudStorage({KVDataList,success}){writes.push(KVDataList);success()},
    removeUserCloudStorage({keyList,success}){writes.push(keyList);success()},
    getOpenDataContext(){return {canvas:{},postMessage:m=>messages.push(m)}}
  }
  const h=memory()
  h.rank=ranking(api)
  const g=session(P,h)
  solve(g)
  assert.deepEqual(writes,[])
  g.join(true)
  g.select(2);solve(g)
  assert.equal(await h.rank.remove(),true)
  g.join(false)
  assert.deepEqual(writes,[[{key:'islandStarsV1',value:'6'}],['islandStarsV1']])
  assert.equal(h.rank.show().height,468)
  h.rank.page(1)
  assert.deepEqual(messages.map(x=>x.type),['list','page'])
  api.setUserCloudStorage=opts=>opts.fail()
  assert.equal(await h.rank.submit(12),false)
  assert.match(h.rank.status,/失败/)
})
test('isolated ranking draws tied places, paginates, handles empty and failed requests',()=>{
  let listen,last
  const labels=[]
  const c={clearRect(){labels.length=0},fillRect(){},fillText(s){labels.push(s)}}
  const wx={onMessage(fn){listen=fn},getFriendCloudStorage(opts){last=opts}}
  vm.runInNewContext(fs.readFileSync(require.resolve('../minigame/openData/index'),'utf8'),
    {wx,sharedCanvas:{getContext:()=>c},setTimeout(){}})
  const key='islandStarsV1',list=()=>listen({type:'list',key})
  list()
  const earlier=last
  list()
  const data=[1,60,42,60,30,14,999].map((value,i)=>({nickname:'岛主'+i,KVDataList:[{key,value:String(value)}]}))
  last.success({data});earlier.fail()
  assert.deepEqual(labels.slice(0,9),['1','岛主1','60 星','1','岛主3','60 星','3','岛主2','42 星'])
  assert.equal(labels.at(-1),'1 / 2')
  listen({type:'page',step:1})
  assert.deepEqual(labels,['6','岛主0','1 星','2 / 2'])
  list();last.success({data:[]});assert.match(labels[0],/还没有/)
  list();last.fail();assert.match(labels[0],/暂时无法/)
})
