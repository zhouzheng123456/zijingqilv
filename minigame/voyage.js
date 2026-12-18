// The invite carries a puzzle, steps and hints only. It grants no progress.
function voyage(P,save) {
  const items=[
    ['贝壳灯','通关第 1 关',()=>save.records[1]],
    ['珊瑚丛','收集 6 颗星',()=>total()>=6],
    ['小螃蟹','完成 1 次每日挑战',()=>Object.keys(save.stamps).length],
    ['漂流瓶','通关第 6 关',()=>save.records[6]],
    ['彩旗','收集 24 颗星',()=>total()>=24],
    ['月兔','通关第 18 关',()=>save.records[18]],
    ['小海龟','通关第 30 关',()=>save.records[30]],
    ['星门石','通关第 42 关',()=>save.records[42]],
    ['云帆','通关第 54 关',()=>save.records[54]]
  ]
  function total(){return Object.values(save.stars).reduce((s,n)=>s+n,0)}
  const owned=id=>!!(items[id] && items[id][2]())
  const placements=save.placements || {}
  const duels=save.duels || []
  const scores=save.scores || {}
  function checksum(str) {
    let sum=1
    for(let k=0;k<str.length;k++)sum=(sum*31+str.charCodeAt(k))%1291
    return sum.toString(36).toUpperCase().padStart(2,'0')
  }
  function encode(level,day,moves,helps) {
    const page=day?day%6:Math.floor((level-1)/6)
    const decor=placements[page]
    const core=(day?'D'+day:'L'+level)+'-'+moves+'-'+helps+(owned(decor)?'-'+decor:'')
    return core+'-'+checksum(core)
  }
  function parse(raw) {
    if(typeof raw!=='string' || raw.length>40) return null
    const code=raw.trim().toUpperCase()
    const m=/^([LD])([1-9]\d{0,7})-([1-9]\d{0,4})-(0|[1-9]\d{0,4})(?:-([0-8]))?-([0-9A-Z]{2})$/.exec(code)
    if(!m || checksum(code.slice(0,-3))!==m[6])return null
    const level=m[1]==='L'?+m[2]:0,day=level?0:+m[2]
    if(level>P.total) return null
    if(day) {
      if(day<20261217 || day>20991231)return null
      const d=new Date(Date.UTC(+m[2].slice(0,4),+m[2].slice(4,6)-1,+m[2].slice(6)))
      if(d.toISOString().slice(0,10).replace(/-/g,'')!==m[2])return null
    }
    return {code,level,day,moves:+m[3],helps:+m[4],decor:m[5]===undefined?-1:+m[5]}
  }
  function compare(a,b){return a.moves-b.moves || a.helps-b.helps}
  function result(r) {
    const score={level:r.level,day:r.day,moves:r.history.length,helps:r.helps}
    const key=r.day || r.level
    const code=encode(r.level,r.day,score.moves,score.helps)
    if(parse(code) && (!scores[key] || compare(score,scores[key])<0)) scores[key]=score
    if(r.invite && !r.invite.trial){
      const delta=compare(score,r.invite)
      r.outcome=delta===0?'平局':delta<0?'赢得挑战':'挑战惜败'
      const previous=duels.findIndex(d=>d.code===r.invite.code)
      if(previous>=0)duels.splice(previous,1)
      duels.unshift({code:r.invite.code,outcome:r.outcome,moves:score.moves,helps:score.helps})
      duels.length=Math.min(duels.length,10)
    }
    return parse(code)
  }
  return {items,owned,placements,duels,scores,parse,encode,total,result,
    collected:()=>items.map((_,i)=>i).filter(owned),
    placed:page=>owned(placements[page])?placements[page]:-1}
}
if(typeof module!=='undefined')module.exports=voyage
