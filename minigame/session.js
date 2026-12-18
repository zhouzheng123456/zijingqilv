function newSession(P, host) {
  const save = host.read() || {}
  const records = save.records || {}
  const stars=save.stars || {}
  const stamps=save.stamps || {}
  if(save.day && save.dailyBest) stamps[save.day]=save.dailyBest
  for(const id of Object.keys(records)) if(!stars[id]) stars[id]=1
  const social=(typeof module!=='undefined'?require('./voyage'):voyage)(P,{...save,records,stars,stamps})
  const {placements,duels,scores}=social
  let previousRound,rankJoined=save.rankJoined===true
  function snapshot(r) {
    if(!r || r.won || (!r.history.length && !r.helps)) return null
    return {level:r.level,day:r.day,history:r.history.slice(),helps:r.helps}
  }
  function persist() {
    return host.write({records,stars,stamps,placements,duels,scores,rankJoined,muted:save.muted===true,story:snapshot(normal),daily:snapshot(daily)})
  }
  const today = () => {
    const t = new Date((host.time?host.time():Date.now())+8*3600000)
    return t.getUTCFullYear()*10000 + (t.getUTCMonth()+1)*100 + t.getUTCDate()
  }
  function start(level,day=0) {
    const board = P.create(level,day)
    return {board,level,day,lit:P.powered(board),history:[],helps:0,won:false}
  }
  function unlocked() {
    for (let i=1;i<P.total;i++) if (!records[i]) return i
    return P.total
  }
  function restore(data,fallback) {
    if(!data || !Array.isArray(data.history) || data.history.length>10000) return fallback
    const r=start(data.level,data.day)
    for(const i of data.history){
      if(!Number.isInteger(i) || !P.turn(r.board,i).length) return fallback
      r.history.push(i)
      if(r.board.gate!==undefined && !r.board.locked && !r.openedAt) r.openedAt=r.history.length
    }
    r.lit=P.powered(r.board)
    if(r.lit.size===r.board.tiles.length) return fallback
    r.helps=data.helps || 0
    r.resumed=true
    return r
  }
  let normal=start(unlocked()),daily,busy=false
  if(save.story && !save.story.day && Number.isInteger(save.story.level) && save.story.level>=1 && save.story.level<=unlocked())
    normal=restore(save.story,normal)
  if(save.daily && save.daily.day===today() && save.daily.level===0) daily=restore(save.daily,null)
  let syncing=false,queued=false
  async function sync() {
    if(!host.sync) return
    if(syncing) {queued=true;return}
    syncing=true
    try {
      const previous=normal,level=unlocked()
      const data=await host.sync({records,stars,stamps})
      for(const [key,map] of Object.entries({records,stars,stamps})) {
        for(const [id,v] of Object.entries(data[key] || {})) {
          if(!Number.isInteger(v) || v<=0) continue
          map[id]=map[id] ? (key==='stars'?Math.max:Math.min)(map[id],v) : v
        }
      }
      if(normal===previous && state.round===normal && normal.level===level && unlocked()>level &&
          !normal.won && !normal.helps && !normal.history.length && !busy) state.round=normal=start(unlocked())
      state.cloud='已同步'
      state.saved=persist()
    } catch(_) {state.cloud='离线，稍后重试'}
    finally {syncing=false;if(queued){queued=false;sync()}}
  }
  const state = {
    records, unlocked,stars,stamps,today,sync,social,
    get joined(){return rankJoined},
    join(value){rankJoined=value;state.saved=persist()},
    decorate(page,id){
      if(!Number.isInteger(page)||page<0||page>=P.total/6) return
      if(id===-1) delete placements[page]
      else if(social.owned(id)) placements[page]=id
      else return
      state.saved=persist()
    },
    challenge(input) {
      if(busy) return false
      const invitation=[37,43,49].includes(input)?{trial:true,level:input,day:0}:social.parse(input)
      if(!invitation) return false
      if(!state.round.invite) previousRound=state.round
      state.round={...start(invitation.level,invitation.day),invite:invitation}
      return true
    },
    leave(){
      if(busy || !state.round.invite)return
      state.round=previousRound || normal
      if(state.round.day && state.round.day!==today())state.openDaily()
    },
    cloud:host.sync?'同步中':'本机存档',
    get days(){return Object.keys(stamps).length},
    get streak(){
      const d=String(today())
      let date=Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))
      const has=()=>!!stamps[new Date(date).toISOString().slice(0,10).replace(/-/g,'')]
      if(!has()) date-=86400000
      let n=0
      while(has()){n++;date-=86400000}
      return n
    },
    built(chapter){return Array.from({length:6},(_,i)=>records[chapter*6+i+1]).filter(Boolean).length},
    get muted() {return !!save.muted},
    toggleSound() {save.muted=!save.muted;persist()},
    round: normal,
    get busy() {return busy},
    get needsAd() {
      return !state.round.invite && !state.round.day && !!host.ad && state.round.helps>=2
    },
    select(level) {
      if (busy || level<1 || level>unlocked()) return
      if(normal.level===level && !normal.won) {state.round=normal;return}
      normal = start(level)
      state.round = normal
      state.saved=persist()
    },
    toggleDay() {
      if (busy) return
      if (state.round.day) {state.round=normal; return}
      state.openDaily()
    },
    openDaily() {
      if(busy) return
      if(!daily || daily.day!==today()) daily=start(0,today())
      state.round=daily
    },
    restart() {
      if (busy) return
      const r=state.round
      if(r.invite){state.round={...start(r.level,r.day),invite:r.invite};return}
      if (r.day) state.round=daily=start(0,today())
      else state.round=normal=start(r.level)
      state.saved=persist()
    },
    move(i) {
      const r=state.round
      if (busy || r.won) return []
      const group=P.turn(r.board,i)
      if (!group.length) return []
      r.history.push(i)
      r.resumed=false
      if(r.board.gate!==undefined && !r.board.locked && !r.openedAt) r.openedAt=r.history.length
      r.lit=P.powered(r.board)
      if (r.lit.size===r.board.tiles.length) {
        r.won=true
        const moves=r.history.length
        r.offer=social.result(r)
        const previous=social.collected()
        if(r.invite){state.saved=persist();return group}
        if (r.day) {
          r.first=!stamps[r.day]
          stamps[r.day]=Math.min(stamps[r.day] || Infinity,moves)
        } else {
          r.first=!records[r.level]
          r.rating=1+Number(!r.helps)+Number(moves<=r.board.par)
          stars[r.level]=Math.max(stars[r.level] || 0,r.rating)
          records[r.level]=Math.min(records[r.level] || Infinity,moves)
        }
        r.loot=social.collected().filter(id=>!previous.includes(id))
        if(rankJoined && host.rank && !r.day) host.rank.submit(social.total())
      }
      state.saved=persist()
      if(r.won) sync()
      return group
    },
    undo() {
      const r=state.round
      if (busy || r.won || !r.history.length) return []
      if(r.openedAt===r.history.length){r.board.locked=true;r.openedAt=0}
      const group=P.turn(r.board,r.history.pop(),true)
      r.resumed=false
      r.lit=P.powered(r.board)
      state.saved=persist()
      return group
    },
    get best() {
      const r=state.round
      return r.day ? stamps[r.day] : records[r.level]
    },
    async help() {
      const r=state.round
      if (busy || r.won) return
      if (state.needsAd) {
        busy=true
        try {
          if (!await host.ad()) return '视频未看完，棋盘保持原样'
        } catch (_) { return '广告暂不可用，可以继续游戏' }
        finally {busy=false}
      }
      const i=P.hint(r.board)
      const count=P.distance(r.board.tiles[i],r.board.solution[i])
      r.helps++
      state.saved=persist()
      return {i,count}
    }
  }
  sync()
  return state
}
if (typeof module!=='undefined') module.exports=newSession
