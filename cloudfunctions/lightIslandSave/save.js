// Only non-competitive milestones. Ignore client identity, session moves and audio preferences.
function merge(a,b,now=Date.now()) {
  const result={records:{},stars:{},stamps:{}}
  const today=new Date(now+8*3600000).toISOString().slice(0,10).replace(/-/g,'')
  const score=x=>Number.isInteger(x) && x>0 && x<=10000
  for(const v of [a,b]){
    if(!v || typeof v!=='object')continue
    for(let id=1;id<=54;id++){
      const steps=v.records && v.records[id]
      if(!score(steps)) break
      result.records[id]=Math.min(result.records[id] || Infinity,steps)
      const n=v.stars && v.stars[id]
      result.stars[id]=Math.max(result.stars[id] || 1,score(n)&&n<=3?n:1)
    }
    for(const [d,steps] of Object.entries(v.stamps || {})){
      if(!/^20\d{6}$/.test(d) || d>today || d<'20261217' || !score(steps)) continue
      const date=new Date(Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6)))
      if(date.toISOString().slice(0,10).replace(/-/g,'')!==d) continue
      result.stamps[d]=Math.min(result.stamps[d] || Infinity,steps)
    }
  }
  return result
}

async function saveProfile(store,incoming) {
  for(let n=0;n<4;n++){
    const row=await store.read()
    const payload=merge(row && row.payload,incoming)
    if(!row) {
      if(!Object.keys(payload.records).length && !Object.keys(payload.stamps).length) return payload
      try {await store.insert(payload);return payload}
      catch(error){if(!await store.read()) throw error}
    } else {
      if(JSON.stringify(row.payload)===JSON.stringify(payload)) return payload
      if(await store.update(row.rev,payload)) return payload
    }
  }
  throw new Error('存档冲突，请稍后再试')
}
module.exports={merge,saveProfile}
