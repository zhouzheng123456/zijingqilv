function play(host,P,art,newSession) {
  const c=host.canvas.getContext('2d')
  const a=art(c,P.random), game=newSession(P,host)
  const {box,rect,dot,path,grad,local,sparkle,home,star,haze,ink,white,gold}=a
  const islands=['初星湾','薄荷礁','桃花屿','风铃港','橘子洲','晚安岛','星门峡','云雾湾','幻海屿']
  const features=['热气球','海鸥','桃花风筝','观光飞艇','许愿天灯','星座','浮空星门','飞天船','珍珠月']
  const building=(island,index)=>['帆船码头','海边小屋','海岸松林','旋转风车',features[island],'引航灯塔'][index]
  const arrival=['热气球升空了','海鸥回来了','桃花风筝飞起来了','观光飞艇启航了','许愿天灯升空了','星座点亮了','星门开启了','云帆飞起来了','珍珠升上了夜空']
  const award=stage=>['帆船靠岸了','小屋亮灯了','松林长起来了','风车转起来了',arrival[chapter()],'灯塔照亮了归途'][stage-1]
  const rewards={1:'萤火虫',3:'流星',5:'蓝鲸',7:'极光'}
  const time=()=>host.reduced?0:now/1000
  const nextGift=()=>{
    const due=[1,3,5,7].find(k=>k>game.days)
    return due?'再完成 '+(due-game.days)+' 天，迎来'+rewards[due]:'四种海岛奇景都已收集'
  }
  const letters=['第一盏窗灯亮了，小岛醒了。','风里有海盐和薄荷的味道。','落花顺着海流，寄往下座岛。','听，屋檐下的风铃响了。','橘子熟了，晚霞也甜了。','最后一艘晚归的船，看见了家。']
  letters.push('两岸的星光，穿过了同一扇门。','云散了，远山还在原来的地方。','海上的月亮，原来是一颗珍珠。')
  const social=game.social
  let offer=null,returnTo='',rankCanvas=null,chosen=-1,scoreIndex=0,duelIndex=0,writing=false
  let scale,ox,oy,w,h,targets=[],panel='',page=0,guide=null
  let turning=[],spinStart=0,direction=1,now=0,wonAt=0,msg='',until=0
  let focus=-1,lastFrame=-1000,hidden=false
  let newLights=[],lead=-1,replay=0
  const chapter=()=>game.round.day?game.round.day%6:Math.floor((game.round.level-1)/6)
  const pad=x=>String(x).padStart(2,'0')
  function resize() {
    const info=host.size()
    w=info.width; h=info.height
    const height=h-info.top-info.bottom
    scale=Math.min(w/390,height/750)
    ox=w/2;oy=info.top+(height-750*scale)/2
    const dpr=Math.min(3,info.dpr || 1)
    host.canvas.width=Math.round(w*dpr);host.canvas.height=Math.round(h*dpr)
    c.scale(dpr,dpr);c.translate(ox,oy);c.scale(scale,scale)
    c.lineCap='round';c.lineJoin='round'
  }
  function text(str,x,y,size,color=white,bold=true,align='center') {
    c.font=(bold?'bold ':'')+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
    c.fillText(str,x,y)
  }
  function target(x,y,width,height,label,click) {
    if(click) targets.push({x,y,width,height,label,click})
  }
  function icon(name,x,y,color,s=1) {
    local(x,y,s,()=>{
      function line(...pts) { path(pts,color,2) }
      function arc(x,y,r,start,end) {c.beginPath(); c.arc(x,y,r,start,end);a.stroke(color,2)}
      if(name==='声音') {
        path([-9,-3,-5,-3,0,-8,0,8,-5,3,-9,3],color)
        if(game.muted) {line(4,-3,10,3);line(4,3,10,-3)}
        else {arc(0,0,5,-.8,.8);arc(0,0,9,-.8,.8)}
      } else if (name==='重来') {
        arc(0,0,8,-2.64,2.73);line(-8,-10,-8,-3,-1,-3)
      } else if(name==='撤回'){
        line(-3,-8,-10,-2,-3,4)
        c.beginPath();c.moveTo(-9,-2);c.bezierCurveTo(5,-4,8,-2,9,7);a.stroke(color,2)
      } else if(name==='提示') {
        arc(0,-3,7,.95,Math.PI*2+.95)
        line(-3,4,-3,6,3,6,3,4);line(-1.5,9,1.5,9)
        line(0,-13,0,-15);line(-9,-9,-11,-11);line(9,-9,11,-11)
      } else if(name==='图鉴'){
        line(-10,7,-10,-7,-3,-9,3,-6,10,-8,10,7,3,9,-3,6,-10,7)
        line(-3,-9,-3,6);line(3,-6,3,9)
      } else if(name==='好友'){
        line(-7,-8,7,-8,6,-1,3,3,0,4,-3,3,-6,-1,-7,-8)
        line(-7,-6,-11,-6,-10,-2,-6,0);line(7,-6,11,-6,10,-2,6,0)
        line(0,4,0,8);line(-5,9,5,9)
      } else if(name==='每日'){
        box(-9,-8,18,17,3,null,color,2);line(-9,-3,9,-3)
        line(-5,-10,-5,-6);line(5,-10,5,-6);line(-4,2,-1,5,4,0)
      } else if(name==='关闭') {line(-6,-6,6,6);line(-6,6,6,-6)}
      else if(name==='联动') {
        for (const k of [-1,1]) box(4*k-5,-3.4,10,6.8,3.4,null,color,2)
      } else if(name==='左') line(3,-7,-4,0,3,7)
      else if(name==='右') line(-3,-7,4,0,-3,7)
      else text('?',0,1,18,color)
    },name==='联动'?-.62:0)
  }
  function notify(message){msg=message;until=now+1950}
  function resetUi(){
    panel='';guide=null;turning=[];newLights=[];until=0;focus=-1;wonAt=0;replay=0
  }
  function spin(i,back=false){
    const r=game.round
    const locked=r.board.locked
    if(!back && !P.visible(r.board,i,r.lit)){notify('先接通旁边的线路，驱散云雾');return}
    if(!back && locked && r.board.gate===i) {notify('先接通带钥匙的小屋，打开这把锁');return}
    lead=back?r.history[r.history.length-1]:i
    const old=r.lit
    turning=back?game.undo():game.move(i)
    if (!turning.length) {notify('这格是固定的，试试旁边的线路');return}
    spinStart=now;direction=back?-1:1;until=0
    if(locked && !r.board.locked) notify('钥匙屋亮了，锁已打开！')
    if(guide && !back && turning.includes(guide.i) && (!r.board.reverse || i===guide.i) && guide.count>1) guide.count--
    else guide=null
    newLights=r.board.houses.filter(j=>r.lit.has(j)&&!old.has(j))
    if (r.won) {wonAt=now;host.vibrate(true)}
    else if(newLights.length) host.vibrate(false)
    if(!game.muted) host.sound(r.won?'win':newLights.length?'light':'tap')
  }
  async function help(){
    if(guide) {notify('请先按提示转动金框里的方格');return}
    const result=await game.help()
    if(typeof result==='string') notify(result)
    else if (result) {guide=result;until=0}
  }
  function tile(board,i,x,y,s,lit,highlight,t) {
    const m=board.tiles[i], linked=board.pair.includes(i)
    const r=s/2-2
    const sign=linked && board.reverse && lead!==i ? -direction : direction
    const angle=turning.includes(i) && !host.reduced ? -sign*Math.PI/2*Math.max(0,1-(now-spinStart)/180)**3:0
    const tint=linked?(board.reverse?'#70f7e0':'#c7a6ff'):lit?'#7797cf':'#506da8'
    box(x-r,y-r+3,2*r,2*r,13,'#0a1837')
    box(x-r,y-r,2*r,2*r,13,grad(y-r,2*r,lit?'#486bb0':'#354f8d',lit?'#284780':'#22396f'),tint,1.4)
    if (highlight) {
      box(x-r+1,y-r+1,2*r-2,2*r-2,12,'rgba(255,221,112,.08)',gold,2.8+Math.sin(t*4))
    }
    local(x,y,s/82,()=>{
      // Rounded tracks join across cell edges. Houses stay upright when their sockets turn.
      const visible=P.visible(board,i,game.round.lit)
      if(visible)local(0,0,1,()=>{
        const bend=[3,6,12,9].indexOf(m)
        function track(color,width) {
          c.beginPath()
          if(bend!==-1) {
            c.rotate(bend*Math.PI/2)
            c.moveTo(0,-41);c.lineTo(0,-18);c.quadraticCurveTo(0,0,18,0);c.lineTo(41,0)
            c.rotate(-bend*Math.PI/2)
          } else {
            for(let d=0;d<4;d++) {
              if(m & (1<<d)){c.moveTo(0,0);c.lineTo(0,-41)}
              c.rotate(Math.PI/2)
            }
          }
          a.stroke(color,width)
        }
        track('#142853',18)
        if(lit) {track('#ef8c38',14);track('#ffcd52',11);track('#fff6ae',5)}
        else {track('#7393c6',11);track('#9dbcec',5)}
      },angle)
      if(!visible) {
        box(-38,-38,76,76,16,grad(-38,76,'#6e84ba','#445387'),'#758cc3')
        const dx=Math.sin(t+i)*3
        dot(dx-13,0,9,'#abbfe7');dot(dx,-5,13,'#abbfe7');dot(dx+13,0,9,'#abbfe7')
        box(dx-17,-2,33,11,4,'#abbfe7');box(-15,14,26,3,1,'#a1b9e9')
      } else if(board.portals.includes(i)){
        dot(0,0,20,ink);dot(0,0,17,'#ff8ad0');dot(0,0,12,'#552f91')
        sparkle(0,0,10+Math.sin(t*3)*2,lit?gold:white)
        dot(15*Math.sin(t*2),15*Math.cos(t*2),3,white)
      } else if (i===board.source) star(0,-1,22+Math.sin(t*2)*1.3)
      else if(board.houses.includes(i)) home(0,0,1.14,lit)
      else if(![3,6,12,9,5,10].includes(m)) {
        dot(0,0,9,lit?'#ffc442':'#7193c6');dot(0,0,5,lit?'#fff9b1':'#b2cefa')
      }
      if(linked && board.reverse) {
        local(23,-23,1,()=>{
          dot(0,0,13,'#106e78')
          for(let j=0;j<8;j++){rect(-1.5,-10,3,5,'#97ffee');c.rotate(Math.PI/4)}
          dot(0,0,7.8,'#97ffee');dot(0,0,3.6,'#106e78')
        },angle)
      } else if(linked) {
        dot(23,-23,12,'#703db9');icon('联动',23,-23,white,.84)
      }
      if(board.locked && board.key===i) {
        local(-21,-21,1,()=>{
          dot(0,0,14,ink);dot(-4,0,5.5,gold);dot(-4,0,2.1,ink)
          path([0,0,8,0,8,4],gold,3);path([4,0,4,3],gold,2)
        },-.68)
      }
      if(board.locked && board.gate===i) {
        dot(0,0,17,ink)
        box(-6,-11,12,15,6,null,gold,3);box(-10,-3,20,14,3,gold)
        dot(0,2,2,ink);rect(-1,3,2,4,ink)
      }
      if(highlight) {
        dot(24,23,11,gold);local(24,23,.72,()=>{c.scale(-1,1);icon('重来',0,0,ink)})
      }
    })
    target(x,y,s,s,'第'+(Math.floor(i/board.n)+1)+'行第'+(i%board.n+1)+'列',()=>spin(i))
  }
  function title() {
    local(-58,110,1,()=>{
      const name='点亮小岛'
      for(let pass=0;pass<3;pass++) for(let i=0;i<4;i++) {
        local((i-1.5)*47,[2,-4,-3,3][i],1,()=>{
          c.textAlign='center';c.textBaseline='middle'
          c.font='900 48px "YouYuan","Microsoft YaHei",sans-serif'
          const color=i<2?grad(-15,38,'#fffbc5','#ffc039'):grad(-16,38,'#ffffff','#c6f8ff')
          c.strokeStyle=pass===2?color:ink;c.lineWidth=pass===2?1.5:9
          c.strokeText(name[i],0,pass===0?5:0)
          if(pass===2) {c.fillStyle=color;c.fillText(name[i],0,0)}
        },[-.13,-.035,.04,.13][i])
      }
      sparkle(-105,-23,9,gold);sparkle(99,17,6,white)
    },-.05)
  }
  function controls() {
    const r=game.round
    function nav(x,width,name,label,fn) {
      box(x-width/2,10,width,36,18,'rgba(15,31,75,.74)','#697dbb')
      icon(name,x-width/2+20,28,gold,.8);text(label,x+12,29,14)
      target(x,28,width,46,label,fn)
    }
    nav(-130,98,'图鉴',r.invite?'退出挑战':'岛屿图鉴',()=>{
      if(r.invite){game.leave();resetUi();return}
      page=chapter();panel='album';replay=0
    })
    nav(26,80,'好友','好友',()=>{scoreIndex=0;duelIndex=0;panel='friends'})
    nav(130,98,'每日',r.invite?'对局规则':r.day?'回到闯关':'每日挑战',()=>{
      if(r.invite){panel='rules';return}
      if(r.day){game.toggleDay();resetUi()}else panel='journal'
    })
    if(!r.day && game.stamps[game.today()]) {dot(172,14,7,ink);sparkle(172,14,6,gold)}
    dot(-48,28,17,'rgba(15,31,75,.74)')
    icon('声音',-48,28,white)
    target(-48,28,46,46,game.muted?'开启音效':'关闭音效',()=>{
      game.toggleSound()
      if(!game.muted) host.sound('light')
    })
    title()
    const name=r.invite && !r.invite.trial?'对手 '+r.invite.moves+' 步':r.day?Math.floor(r.day%10000/100)+' 月 '+r.day%100+' 日':islands[chapter()]
    text(r.invite?r.invite.trial?'特色试航':'好友挑战':r.day?'每日挑战':'第 '+pad(r.level)+' 关',-170,224,19,white,true,'left')
    text(name,-78,225,14,'#cdddfd',false,'left')
    home(22,223,.62,true)
    text(r.board.houses.filter(i=>r.lit.has(i)).length+'/'+r.board.houses.length,42,225,16,gold,true,'left')
    text(r.history.length+' 步',114,225,16)
    dot(161,224,13,'#243968');icon('帮助',161,224,white,.87)
    target(161,224,44,44,'玩法说明',()=>{panel='rules'})
    const s=328/r.board.n
    box(-176,252,352,352,25,'#071432')
    box(-176,247,352,352,25,grad(247,352,'#1d3266','#101e48'),'#6986c1',2)
    for (let i=0;i<r.board.tiles.length;i++){
      const show=guide?guide.i===i:!r.history.length && ((r.level===1&&i===1)||(r.level===37&&i===7))
      tile(r.board,i,-164+((i%r.board.n)+.5)*s,259+(Math.floor(i/r.board.n)+.5)*s,s,r.lit.has(i),show,host.reduced?0:now/1000)
    }
    if(r.board.portals.length){
      box(-3,259,6,328,3,'#492b71')
      for(let j=0;j<19;j++)dot(0,265+j*17,1.7,'#ff9ada')
    }
    const f=(now-spinStart)/580
    if(!host.reduced && f<1) for(const i of newLights) {
      const x=-164+(i%r.board.n+.5)*s, y=259+(Math.floor(i/r.board.n)+.5)*s
      for(let j=0;j<7;j++) {
        const u=j*Math.PI*2/7, radius=s*(.2+f*.5)
        sparkle(x+radius*Math.cos(u),y+radius*Math.sin(u)-15*f,7*Math.sin(f*Math.PI),j%2?white:gold)
      }
    }
    let caption=r.board.reverse?'点青色齿轮，另一个会反向转动':r.board.pair.length?'带紫色链条的两格会一起旋转':'点击方格旋转，让星光点亮所有小屋'
    if(r.board.fog) caption='接通邻格驱散云雾，断开后云雾会回来'
    if(r.board.portals.length) caption=r.board.fog?'接通邻格散雾，借粉色星门跨海':'中线挡住星光，连通粉色星门跨海'
    if(r.board.locked) caption='先点亮带钥匙的小屋，解锁另一格'
    if(!r.won && r.board.houses.every(i=>r.lit.has(i))) caption='小屋亮了，再把剩下的蓝线接上吧'
    if(r.level===1&&!r.history.length) caption='点一下金框，转动线路，让小屋亮灯'
    else if(r.level===37&&!r.history.length)caption='点金框，看看星光如何穿过粉色星门'
    else if(r.resumed) caption='已接上上次进度 · 目标 '+r.board.par+' 步'
    if(guide) caption='再点金框 '+guide.count+' 次，接好这段线路'
    if(game.busy) caption='正在打开视频…'
    text(now<until?msg:caption,0,635,15,now<until||guide?gold:'#cfe4ff',false)
    const actions=[()=>{game.restart();resetUi()},()=>spin(null,true),help]
    ;['重来','撤回','提示'].forEach((name,k)=>{
      const x=(k-1)*118, active=k!==1 || r.history.length>0
      const color=k===2?ink:active?white:'#8497be'
      box(x-52,673,104,54,19,k===2?'#ac612f':'#071532')
      box(x-52,668,104,54,19,k===2?grad(668,54,'#ffe993','#ffc34f'):grad(668,54,'#304c88','#203869'),k===2?'#fff0a8':'#5673aa',1.5)
      const video=k===2&&game.needsAd&&!guide
      if(!video) icon(name,x-22,695,color)
      const label=video?'看广告提示':k===2&&guide?'提示中':name
      text(label,x+(video?0:13),696,label.length>2?15:17,color)
      target(x,695,104,54,label,active?actions[k]:null)
    })
  }
  function button(y,label,fn,primary=true) {
    box(-128,y-23,256,46,16,primary?gold:'#324e89',primary?'#fff3b8':'#6785bb')
    text(label,0,y+1,17,primary?ink:white)
    target(0,y,256,46,label,fn)
  }
  function chip(x,y,w,label,fn,primary=false) {
    box(x-w/2,y-19,w,38,13,primary?gold:'#304f88',primary?'#ffe9a6':'#6386bd')
    text(label,x,y+1,14,primary?ink:white)
    target(x,y,w,41,label,fn)
  }
  function arrows(y,fn,x=118) {
    for(const k of [-1,1]) {
      dot(k*x,y,16,'#3d5993')
      icon(k>0?'右':'左',k*x,y,white,.8)
      target(k*x,y,42,42,k>0?'下一页':'上一页',()=>fn(k))
    }
  }
  function openOffer(data,back) {
    offer=data && social.parse(social.encode(data.level,data.day,data.moves,data.helps))
    returnTo=back;focus=-1;panel='offer'
  }
  function invited(code) {
    if(game.busy)return
    offer=social.parse(code)
    returnTo=panel==='friends'?'friends':game.round.won?'win':''
    panel='invite';focus=-1
    draw()
  }
  function closePanel(){
    if(panel==='decor')panel='album'
    else if(panel==='invite'||panel==='offer')panel=returnTo
    else panel=game.round.won?'win':''
    focus=-1
  }
  async function setRank(value) {
    if(writing)return
    writing=true
    const ok=await (value?host.rank.submit(social.total()):host.rank.remove())
    if(ok) {
      if(game.joined!==value)game.join(value)
      rankCanvas=value?host.rank.show():null
    }
    writing=false
  }
  function inviteTitle(entry) {
    return entry.day?String(entry.day).slice(4,6)+' 月 '+String(entry.day).slice(6)+' 日同题':'第 '+entry.level+' 关 · '+islands[Math.floor((entry.level-1)/6)]
  }
  function socialPanel(){
    chip(-75,177,122,'同题挑战',()=>{panel='friends'},panel==='friends')
    chip(58,177,120,'好友星榜',()=>{
      panel='rank'
      if(game.joined && host.rank)rankCanvas=host.rank.show()
    },panel==='rank')
    if(panel==='rank') {
      const rank=host.rank
      const points=social.total()
      text('我的星星   '+points+' / '+P.total*3,0,233,21,gold)
      if(rank && game.joined) {
        if(rankCanvas)c.drawImage(rankCanvas,-144,260,288,234)
        else text('暂时无法显示好友榜',0,360,16)
        arrows(480,k=>rank.page(k))
        text(rank.status || '总星数越多，排名越高 · 同分并列',0,517,13,'#c9dbff',false)
        chip(-70,563,126,'退出星榜',()=>setRank(false))
        chip(70,563,126,'更新并刷新',()=>setRank(true),true)
      } else {
        star(0,319,43)
        text(rank?'和微信好友比一比':'好友星榜在微信小游戏内开放',0,406,17)
        text(rank?'加入后，微信会保存并更新你的总星数':'这里仅显示本机获得的星星',0,445,14,'#cae1ff',false)
        text(rank?'好友可看到昵称和成绩，可随时退出':'可以用挑战码与朋友比同一道题',0,471,14,'#cae1ff',false)
        if(rank && rank.status)text(rank.status,0,507,14,gold)
        button(553,rank?'加入好友星榜':'去同题挑战',()=>{if(rank)setRank(true);else panel='friends'})
      }
      return
    }
    const list=Object.values(social.scores).reverse()
    const selected=list[scoreIndex]
    if(selected) {
      text(inviteTitle(selected),0,241,18)
      text(selected.moves+' 步   ·   提示 '+selected.helps+' 次',0,272,15,gold)
      if(list.length>1)arrows(254,k=>{scoreIndex=(scoreIndex+k+list.length)%list.length})
      chip(-72,319,130,'邀请好友',()=>openOffer(social.parse(social.encode(selected.level,selected.day,selected.moves,selected.helps)),'friends'),true)
    } else {
      text('向朋友发起同题挑战',0,239,19)
      text('完成一局后，就可以发出挑战码',0,270,14,'#cde4ff',false)
      chip(-72,319,130,'去闯关',closePanel,true)
    }
    chip(72,319,130,'输入挑战码',async()=>{
      const code=await host.askCode()
      if(code!=null)invited(code)
    })
    box(-141,356,282,102,16,'#162e60')
    const previous=social.duels[duelIndex]
    if(previous){
      text('最近对局   '+(duelIndex+1)+' / '+social.duels.length,0,376,13,'#abc8f4')
      const duel=social.parse(previous.code)
      text(inviteTitle(duel)+' · '+previous.outcome,0,403,15,gold)
      text('我 '+previous.moves+' 步   对手 '+duel.moves+' 步   再战 ›',0,434,14)
      target(0,423,191,64,'再战',()=>invited(previous.code))
      if(social.duels.length>1)arrows(406,k=>{duelIndex=(duelIndex+k+social.duels.length)%social.duels.length})
    } else {
      text('最近对局',0,382,16)
      text('接受挑战后，这里会保存最近 10 局',0,420,13,'#c0daff',false)
    }
    text('特色试航',0,490,18)
    text('自由试玩，不影响闯关进度',0,515,13,'#bad3ff',false)
    ;['星门峡','云雾湾','幻海屿'].forEach((name,i)=>{
      chip((i-1)*98,557,90,name,()=>{game.challenge(37+i*6);resetUi()})
    })
  }
  function offerPanel() {
    const received=panel==='invite'
    text(received?'好友挑战书':'邀请好友',0,176,21)
    if(!offer) {
      star(0,303,43)
      text('没有识别出这个挑战码',0,395,18)
      text('请检查是否完整复制了字母、数字和短横线',0,435,13,'#bbcdf1')
      button(533,'返回',closePanel)
      return
    }
    const island=offer.day?offer.day%6:Math.floor((offer.level-1)/6)
    a.harbor(0,279,island,6,time(),1,0,offer.decor)
    text(inviteTitle(offer),0,380,19)
    text((received?'对方':'我')+'用了 '+offer.moves+' 步 · 提示 '+offer.helps+' 次',0,414,16,gold)
    if(received) {
      text('步数少者胜，同步数时提示少者胜',0,453,14)
      text('独立对局，保留你的主线进度',0,480,14,'#c0dcff',false)
      button(552,'接受挑战',()=>{if(game.challenge(offer.code))resetUi()})
    }else{
      box(-134,443,268,42,13,'#122952')
      text(offer.code,0,465,18,white)
      text(now<until?msg:'好友在「同题挑战」中输入上方挑战码',0,507,13,'#c6dfff',false)
      const copy=async()=>{const ok=await host.copy(offer.code);notify(ok?'挑战码已复制':'可直接记下上方挑战码')}
      if(host.share){
        chip(-71,555,126,'复制挑战码',copy)
        chip(71,555,126,'微信分享',()=>host.share(offer),true)
      }else if(host.saveCard){
        chip(-71,555,126,'复制挑战码',copy)
        chip(71,555,126,'保存挑战卡',()=>host.saveCard(offer),true)
      }else button(555,'复制挑战码',copy)
    }
  }
  function decorPanel(){
    text(islands[page]+' · 装饰 '+social.collected().length+'/9',0,172,18)
    local(0,262,.83,()=>a.harbor(0,0,page,game.built(page),time(),1,game.days,chosen))
    social.items.forEach(([name],id)=>{
      const x=(id%3-1)*96, y=363+Math.floor(id/3)*57
      const got=social.owned(id)
      box(x-44,y-25,88,50,12,chosen===id?'#43698f':'#183264',chosen===id?gold:got?'#80bbce':'#334d77',1.5)
      c.globalAlpha=got?1:.5
      a.ornament(id,x,y-7,.72,time())
      c.globalAlpha=1
      text(name,x,y+14,12,got?white:'#90aacf')
      target(x,y,88,50,name,()=>{chosen=id})
    })
    const got=social.owned(chosen),placed=social.placed(page)
    text(chosen<0?'选择装饰预览，每座岛可摆一件':(got?'已收集 · ':'解锁条件 · ')+social.items[chosen][1],0,522,14,got?gold:white)
    const action=chosen===placed?'收回装饰':'摆到岛上'
    chip(-71,566,126,'返回图鉴',closePanel)
    if(got)chip(71,566,126,action,()=>{game.decorate(page,chosen===placed?-1:chosen);closePanel()},true)
    else text(chosen<0?'请选择':'尚未解锁',71,566,15,'#9eb6e0')
  }
  function dialog() {
    const r=game.round, b=r.board
    targets=[]
    rect(-ox/scale,-oy/scale,w/scale,h/scale,'rgba(3,12,37,.74)')
    box(-166,139,332,472,28,grad(139,472,'#2d4988','#14254f'),'#89a6e4',2)
    const close=closePanel
    if(panel!=='win'){
      dot(135,170,15,'#1d366a');icon('关闭',135,170,white,.86)
      target(135,170,46,46,'关闭',close)
    }
    if(panel==='friends'||panel==='rank') socialPanel()
    else if(panel==='invite'||panel==='offer')offerPanel()
    else if(panel==='decor')decorPanel()
    else if(panel==='rules') {
      text('怎样点亮小岛',0,186,23)
      star(-77,259,21);path([-51,259,53,259],gold,9);path([-51,259,53,259],'#fff8bb',4);home(75,258,1.15,true)
      ;['点击顺时针转 90°，接通全部蓝线。','小屋能转，星星和十字路口固定。','点亮钥匙屋后，锁住的方格就能转。','紫链同向转，青色齿轮反向转。','中央海峡只能靠两个粉色星门连通。','迷雾旁边有光时，才能看见并转动。',r.invite?'试航和挑战不计主线星数。':'通关、达标、未用提示各得一星。'].forEach((s,i)=>text(s,0,308+i*27,15,white,false))
      text('本关目标 '+b.par+' 步'+(game.best?'   最佳 '+game.best+' 步':''),0,505,15,gold)
      button(557,'知道了',close)
    } else if(panel==='journal') {
      const best=game.stamps[game.today()]
      text('星海日志',0,175,22)
      a.harbor(0,278,game.today()%6,6,time(),1,game.days)
      text('累计 '+game.days+' 天     ·     连续 '+game.streak+' 天',0,375,16,gold)
      for(const [i,v] of [1,3,5,7].entries()){
        const x=(i-1.5)*72,got=game.days>=v
        box(x-32,399,64,58,12,got?'#305e78':'#192f62',got?gold:'#45649c')
        text(got?'已获得':v+' 天',x,415,12,got?gold:'#abbae0')
        text(rewards[v],x,439,15,got?white:'#b0c6ef')
      }
      text(nextGift(),0,481,15,white)
      text(best?'今天已收集 · 最佳 '+best+' 步':'每日通关记一天，间断也保留奖励',0,507,14,'#c0daff',false)
      button(557,best?'再挑战一次':'进入每日挑战',()=>{
        game.openDaily()
        if(game.round.won) game.restart()
        resetUi()
      })
    } else if(panel==='album') {
      const first=page*6+1
      const done=game.built(page)
      text(islands[page]+'   '+done+' / 6',done && !host.reduced?-64:0,171,19)
      const elapsed=(now-replay)/1050
      const playing=replay && elapsed<done
      const shown=playing?Math.floor(elapsed)+1:done
      a.harbor(0,269,page,shown,time(),playing?Math.min(1,(elapsed%1)*1.35):1,game.days,social.placed(page))
      if(done && !host.reduced){
        box(20,156,82,28,14,'rgba(7,20,50,.84)','#8aa3d6')
        text(playing?'跳至完成':'建设回放',61,171,13)
        target(61,170,90,42,'建设回放',()=>{replay=playing?0:now})
      }
      text(playing?'第 '+shown+' 步 · '+building(page,shown-1):done===6?letters[page]:'下一个景物 · '+building(page,done),0,361,14,gold,false)
      for(let i=0;i<6;i++) {
        const x=(i%3-1)*94,y=412+Math.floor(i/3)*70,level=first+i
        const best=game.records[level],available=level<=game.unlocked()
        box(x-41,y-29,82,58,14,best?'#34667e':'#203866',available?gold:'#384f7b')
        text('第 '+level+' 关',x,y-(best?16:8),14,available?white:'#9daed1')
        if(best) for(let j=0;j<3;j++) sparkle(x+(j-1)*14,y,6,j<game.stars[level]?gold:'#7790ab')
        text(best?'最佳 '+best+' 步':available?'可挑战':'未解锁',x,y+(best?17:12),12,available?gold:'#9daed1',false)
        if(available) target(x,y,82,58,'第 '+level+' 关',()=>{game.select(level);resetUi()})
      }
      for (const k of [-1,1]) {
        dot(k*103,560,20,'#314a84')
        icon(k>0?'右':'左',k*103,560,white)
        target(k*103,560,48,48,k>0?'下一座':'上一座',()=>{page=(page+k+islands.length)%islands.length;replay=0})
      }
      chip(0,555,132,'装饰 '+social.collected().length+'/9',()=>{chosen=social.placed(page);panel='decor'})
      text((page+1)+' / '+islands.length+'   ·   '+game.cloud,0,592,12,'#bbcdf1',false)
    } else if(r.invite) {
      const trial=r.invite.trial
      text(trial?'试航成功':r.outcome,0,176,22,gold)
      a.harbor(0,278,chapter(),6,time(),1,game.days,social.placed(chapter()))
      text(inviteTitle(r),0,380,17)
      text('我   '+r.history.length+' 步 · 提示 '+r.helps+' 次',0,411,15,gold)
      text(trial?'试航成绩可用来邀请好友':'对方   '+r.invite.moves+' 步 · 提示 '+r.invite.helps+' 次',0,441,15)
      button(495,'返回原来的对局',()=>{game.leave();resetUi()})
      chip(-72,557,126,'再玩一次',()=>{game.restart();resetUi()})
      if(r.offer)chip(72,557,126,'邀请好友',()=>openOffer(r.offer,'win'),true)
    } else {
      const last=r.level===P.total
      const complete=last && Object.keys(game.records).length===P.total
      const stage=r.day?6:game.built(chapter())
      const growth=host.reduced||!r.first||r.day?1:Math.min(1,Math.max(0,(now-wonAt-600)/950))
      text(r.day?'今日小岛已点亮':complete?'群岛灯火通明':islands[chapter()]+'  ·  '+stage+' / 6',0,174,21)
      a.harbor(0,272,chapter(),stage,time(),growth,game.days,social.placed(chapter()))
      if(!r.day) {
        for(let j=0;j<3;j++){
          const x=(j-1)*32
          if(j<r.rating)star(x,335,11)
          else dot(x,335,8,'#466598')
        }
      }
      const reward=r.day?(r.first && rewards[game.days]?'新景物 · '+rewards[game.days]:'连续 '+game.streak+' 天 · 累计 '+game.days+' 天'):
        r.first?award(stage)+'！':r.rating===3?'三星达成！':'不用提示，在目标步数内完成可得三星'
      text(reward,0,369,16,gold)
      text(r.history.length+' 步  ·  目标 '+b.par+' 步  ·  最佳 '+game.best+' 步  ·  提示 '+r.helps+' 次',0,401,14,white)
      const line=r.day?nextGift():stage===6?letters[chapter()]:'下一个景物 · '+building(chapter(),stage)
      const loot=r.loot && r.loot.length?'收集到'+r.loot.map(id=>social.items[id][0]).join('、')+' · 去图鉴装饰':line
      text(game.saved===false?'未能存档，本次进度仅在当前有效':loot,0,432,14,'#cde1ff',false)
      if(r.loot && r.loot.length)target(0,432,272,34,'去装饰',()=>{page=chapter();chosen=r.loot[0];panel='decor'})
      button(493,r.day?'回到闯关':last?'查看图鉴':'下一关',()=>{
        resetUi()
        if(r.day) game.toggleDay()
        else if(last) {panel='album';page=islands.length-1}
        else game.select(r.level+1)
      })
      chip(-72,556,126,'再玩一次',()=>{game.restart();resetUi()})
      if(r.offer)chip(72,556,126,'邀请好友',()=>openOffer(r.offer,'win'))
    }
  }
  function draw() {
    const r=game.round
    targets=[]
    const t=host.reduced?0:now/1000
    a.landscape(-ox/scale,ox/scale,-oy/scale,(h-oy)/scale,chapter(),t,r.lit.size/r.board.tiles.length,game.days)
    a.ornament(social.placed(chapter()),-44,186,.95,t)
    controls()
    if(r.won && !panel) {
      targets=[]
      if(now-wonAt>=600 || host.reduced) {panel='win';focus=-1}
    }
    if(panel) dialog()
    if(targets[focus]) {
      const {x,y,width,height}=targets[focus]
      box(x-width/2,y-height/2,width,height,12,null,'#8affea',3)
    }
  }
  let scheduled=false
  function frame(){
    scheduled=false
    if(hidden) return
    now=Date.now()
    if (now-lastFrame >= (now-spinStart<220?14:48)) {draw();lastFrame=now}
    scheduled=true
    host.frame(frame)
  }
  function tap(x,y) {
    if(game.busy) return
    focus=-1
    const hit=targets.find(p=>Math.abs((x-ox)/scale-p.x)<=p.width/2&&Math.abs((y-oy)/scale-p.y)<=p.height/2)
    if(hit) {hit.click();draw()}
  }
  function key(k) {
    if(game.busy || !targets.length) return
    if(k==='Escape'&&panel && panel!=='win') closePanel()
    if(k==='Enter'||k===' ') {if(targets[focus]) targets[focus].click();focus=-1}
    if(['Tab','ArrowRight','ArrowDown'].includes(k)) focus=(focus+1)%targets.length
    if(['ShiftTab','ArrowLeft','ArrowUp'].includes(k)) focus=focus<=0?targets.length-1:focus-1
    draw()
    return targets[focus] && targets[focus].label
  }
  resize()
  frame()
  return {tap,key,resize,invited,
    openDaily(){if(!game.busy){game.openDaily();resetUi();draw()}},
    hide(){hidden=true},
    show(){
      if(game.round.day && !game.round.invite && !game.busy) {
        const previous=game.round
        game.openDaily()
        if(game.round!==previous) resetUi()
      }
      if(hidden && host.sync) game.sync()
      hidden=false
      if(!scheduled) frame()
    }
  }
}
if(typeof module!=='undefined') module.exports=play
