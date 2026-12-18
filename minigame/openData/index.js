// Only this isolated context ever sees platform-returned nicknames.
const surface=typeof sharedCanvas!=='undefined'?sharedCanvas:wx.getSharedCanvas()
const c=surface.getContext('2d')
let page=0,rows=[],request=0,pending=false
function label(s,x,y,size,color,align='center'){
  c.fillStyle=color;c.font='bold '+size+'px sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
}
function paint(message){
  c.clearRect(0,0,surface.width,surface.height)
  if(message){label(message,288,220,27,'#c5dcff');return}
  const pages=Math.max(1,Math.ceil(rows.length/5))
  page=Math.max(0,Math.min(pages-1,page))
  if(!rows.length){label('还没有好友成绩',288,200,30,'#ffffff');return}
  for(const [i,entry] of rows.slice(5*page,5*page+5).entries()) {
    const y=i*82+41
    c.fillStyle=i%2?'#1e3564':'#29477c';c.fillRect(0,y-38,576,76)
    label(String(entry.position),42,y,32,entry.position<=3?'#ffd162':'#cfe4ff')
    let name=Array.from(entry.name)
    if(name.length>10)name=name.slice(0,9).concat('…')
    label(name.join(''),99,y,29,'#fff9ec','left')
    label(entry.score+' 星',548,y,29,'#ffd162','right')
  }
  label((page+1)+' / '+pages,288,439,24,'#ccddff')
}
wx.onMessage(msg=>{
  if(msg.type==='page'){
    if(!pending && rows.length){page+=msg.step;paint()}
    return
  }
  if(msg.type!=='list' || msg.key!=='islandStarsV1')return
  const id=++request
  page=0;rows=[];pending=true
  paint('正在查询好友成绩…')
  function fail(){
    if(id!==request || !pending)return
    pending=false;paint('暂时无法读取，请稍后刷新')
  }
  setTimeout(fail,10000)
  try {
    wx.getFriendCloudStorage({
      keyList:[msg.key],fail,
      success(res) {
        if(id!==request || !pending)return
        pending=false
        for(const user of res.data || []){
          const kv=(user.KVDataList||[]).find(x=>x.key===msg.key)
          if(!kv || !/^\d{1,3}$/.test(kv.value) || +kv.value>162)continue
          rows.push({score:+kv.value,name:user.nickname||user.nickName||'好友'})
        }
        rows.sort((a,b)=>b.score-a.score)
        rows.forEach((v,i)=>v.position=i && v.score===rows[i-1].score?rows[i-1].position:i+1)
        paint()
      }
    })
  } catch(_){fail()}
})
