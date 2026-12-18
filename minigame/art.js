// Hand-drawn at logical resolution. The scene extends beyond the board on wide screens.
function islandArt(c, random) {
  const ink = '#14234d', white = '#fff9ec', gold = '#ffd162'
  function fill(color) { c.fillStyle = color; c.fill() }
  function stroke(color,w) { c.lineWidth=w; c.strokeStyle=color; c.stroke() }
  function rect(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h) }
  function box(x,y,w,h,r,color,border,lw=1) {
    c.beginPath()
    c.moveTo(x+r,y)
    c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r)
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r)
    c.closePath()
    if (color) fill(color)
    if (border) stroke(border,lw)
  }
  function dot(x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); fill(color)
  }
  function path(points,color,w=0) {
    c.beginPath(); c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
    if(w) stroke(color,w)
    else { c.closePath(); fill(color) }
  }
  function grad(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function haze(x,y,r,color) {
    if(!c.createRadialGradient) return
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'rgba(255,196,95,0)')
    dot(x,y,r,g)
  }
  function local(x,y,s,fn,a=0) {
    c.save(); c.translate(x,y);c.scale(s,s);c.rotate(a);fn();c.restore()
  }
  function sparkle(x,y,r,color) {
    local(x,y,r,()=>path([0,-1,.21,-.21,.78,0,.21,.21,0,1,-.21,.21,-.78,0,-.21,-.21],color))
  }
  function star(x,y,r) {
    local(x,y,r/20,()=>{
      haze(0,0,41,'rgba(255,193,46,.65)')
      const p=[0,-20,6,-8,20,-6,10,4,12,18,0,12,-12,18,-10,4,-20,-6,-6,-8,0,-20]
      path(p,'#b66735',7);path(p,'#fff8b5',5);path(p,grad(-16,34,'#fff884','#ffc038'))
      for (const k of [-1,1]) {
        dot(k*5,0,1.75,ink);dot(k*8,3,2,'#ff955b')
      }
      path([-2,3,0,4,2,3],ink,1.3)
    })
  }
  function home(x,y,s,on,roof='#ff8059') {
    local(x,y,s,()=>{
      if(on) haze(0,0,35,'rgba(255,194,65,.65)')
      box(-14,-5,28,21,3,ink)
      box(-12,-6,24,19,2,on?'#ffe1a1':'#b8cbed')
      rect(6,-15,5,10,ink)
      path([-17,-3,0,-17,17,-3,13,0,0,-10,-13,0,-17,-3],ink,5)
      path([-17,-3,0,-17,17,-3,13,0,0,-10,-13,0],on?roof:'#6381b4')
      path([-15,-4,0,-16,15,-4],on?'#ffb979':'#97add7',2)
      box(-8,3,7,11,1,ink)
      rect(2,3,8,7,ink)
      rect(3,4,6,5,on?'#ffb532':'#415387')
      if(on) {rect(3,4,5,4,'#fffbb5');rect(-6,5,3,4,'#fff290')}
    })
  }
  function fir(x,y,h,col) {
    path([x-h*.27,y,x-h*.14,y-h*.38,x-h*.21,y-h*.38,x,y-h,x+h*.21,y-h*.38,x+h*.14,y-h*.38,x+h*.27,y],col)
  }
  function tower(x,y,s,lit) {
    local(x,y,s,()=>{
      // Basalt shore and keeper's cottage
      path([-84,0,-68,-10,-48,-15,-35,-23,-1,-24,24,-20,43,-9,66,0],'#142150')
      path([-84,0,-62,-11,-42,-12,-32,-20,2,-24,26,-19,42,-9,12,-13,-2,-10,-22,-14,-32,-7,-62,-6],'#39457a')
      path([-35,-21,-15,-27,21,-23,35,-14,7,-19,-14,-17],'#429390')
      for (const [u,v,h] of [[27,-17,29],[37,-10,22],[-49,-12,20],[18,-18,18],[-39,-12,28]]) fir(u,v,h,'#132955')
      home(-26,-25,.76,lit)
      path([-13,-21,-8,-85,8,-85,14,-21],ink,4)
      path([-13,-21,-8,-85,8,-85,14,-21], '#fff1ca')
      path([-10,-69,10,-74,11,-60,-11,-55],'#fa695a')
      path([-12,-43,12,-50,13,-36,-13,-29],'#fa695a')
      path([2,-85,8,-85,14,-21,4,-21],'rgba(78,44,94,.24)')
      box(-3,-32,6,11,3,ink)
      rect(-2,-56,4,7,ink)
      box(-14,-88,28,6,2,ink)
      rect(-9,-105,18,18,ink); rect(-6,-103,12,14,lit?'#fffbb4':'#6587ad')
      path([0,-117,0,-108],ink,2)
      dot(0,-118,2,gold)
      path([-13,-104,0,-114,13,-104,-13,-104],ink,4)
      path([-13,-104,0,-114,13,-104],'#ff7658')
      for(let i=-14;i<=14;i+=7) rect(i-1,-94,2,8,ink)
      rect(-15,-95,30,2,ink)
      if(lit) { haze(0,-97,36,'rgba(255,208,74,.9)');dot(0,-97,5,'#ffffcf') }
    })
  }
  const skies = [
    ['#182c69','#675ec0','#ffae88'],['#112b5f','#277fa8','#8af0d2'],
    ['#32215f','#a35ab0','#ffb277'],['#192255','#4666bf','#8ad9fa'],
    ['#321753','#ca587f','#ffcd79'],['#0a194b','#4853a0','#d994ec'],
    ['#192049','#236db3','#4fecdf'],['#303563','#727aa6','#f7b8cf'],['#24163f','#884dbc','#ffbb75']
  ]
  function ornament(id,x,y,s,t) {
    if(id<0)return
    local(x,y+Math.sin(t*2)*1.4,s,()=>{
      const red='#ff795e',mint='#5fe3c5'
      if(id===0) {
        for(let j=-3;j<=3;j++)local(0,10,1,()=>{
          box(-3,-24,6,26,3,j%2?'#ff9995':'#ffe3b0')
        },j*.33)
        haze(0,3,16,'rgba(255,202,78,.85)');dot(0,4,6,gold);dot(0,3,4,white)
      }else if(id===1){
        for(const j of [-1,1]){
          path([0,12,j*5,2,j*14,-1,j*14,-7],red,5)
          path([j*6,2,j*6,-8,j*10,-13],red,4)
        }
        path([0,13,0,-13],'#ffa6ae',5);box(-14,10,28,5,2,mint)
      }else if(id===2){
        for(const j of [-1,1]){
          path([0,1,j*16,-2,j*18,-7],red,4);dot(j*17,-7,5,red)
          for(const v of [7,12])path([0,0,j*13,v-5,j*16,v],red,3)
        }
        box(-12,-6,24,16,8,red)
        for(const j of [-1,1]){dot(j*5,-4,4,white);dot(j*5,-4,2,ink)}
      }else if(id===3){
        local(0,0,1,()=>{
          box(-10,-6,20,22,6,mint);box(-5,-14,10,11,2,mint)
          box(-5,-17,10,5,2,'#db9463');rect(-7,-2,14,11,white)
          path([-6,-1,0,4,6,-1],'#b66c65',1.5);dot(0,4,2,red)
        },.37)
      }else if(id===4){
        path([-17,14,-17,-12,17,-12,17,14],white,2)
        for(let j=-1;j<=1;j++)path([11*j-5,-11,11*j+5,-11,11*j,4],[red,gold,mint][j+1])
      }else if(id===5){
        for(const j of [-1,1]){box(j*5-3,-17,6,19,3,white);rect(j*5-1,-15,2,10,'#ff99bf')}
        dot(0,4,12,white);dot(-5,3,1.7,ink);dot(5,3,1.7,ink);dot(0,6,1.6,'#fe8b90')
      }else if(id===6){
        for(const j of [-1,1])for(const k of [-1,1])dot(j*10,k*9,5,mint)
        dot(0,0,13,mint);dot(0,0,10,'#178479');dot(0,0,6,'#94d46a');dot(16,0,6,mint);dot(17,-2,1.6,ink)
      }else if(id===7) {
        dot(0,0,17,'#9659da');dot(0,0,14,'#ff9cdf');dot(0,0,11,ink);sparkle(0,0,10,white)
      }else if(id===8){
        path([-18,7,18,7,11,14,-12,14],gold)
        path([-15,4,-1,-17,-1,4],white);path([3,4,3,-11,15,4],mint)
      }
    })
  }
  // A 288 × 148 postcard. Each cleared level adds one permanent layer.
  function harbor(x,y,chapter,stage,t,growth,days,decor=-1) {
    local(x,y,1,()=>{
      box(-144,-74,288,148,16,grad(-74,123,...skies[chapter]))
      c.clip()
      const rand=random(chapter+239)
      const roofs=['#ff8059','#20bdb1','#fa7499','#539afb','#f39837','#ac8aff','#30c4cb','#ca87cc','#ea6764']
      for(let i=0;i<41;i++){
        const u=rand()*280-140,v=rand()*68-74
        sparkle(u,v,(i%5?1:2.4)+Math.sin(t+i)*.55,white)
      }
      haze(-83,-42,34,'rgba(255,232,133,.42)')
      dot(-83,-42,13,'#fff2bf')
      for(const k of [-1,1]) {
        local(k*46,-29+k*8,.74,()=>path([-59,3,-22,0,-11,-5,12,-7,20,-3,43,0,61,3],'rgba(255,225,235,.37)'))
      }
      path([-154,46,-150,5,-132,-4,-101,9,-78,2,-36,16,-3,7,46,21,117,-8,150,3,150,46],'#64629e')
      path([-148,46,-148,17,-120,10,-68,27,0,26,96,24,149,4,148,46],'#36396d')
      rect(-146,31,292,48,grad(31,43,'#5988be','#1c346b'))
      for(let i=0;i<60;i++) {
        const u=rand()*288-144, v=34+rand()*38
        box(u+Math.cos(i+t)*3,v,rand()*22+4,1.4,.7,'rgba(169,227,255,.34)')
      }
      path([-120,37,-87,25,-61,23,-39,9,13,5,31,13,60,10,121,27,136,37],'#15264c')
      path([-105,31,-70,19,-50,18,-32,6,13,2,32,9,73,7,111,21,57,18,39,24,-8,17,-31,26,-55,24],'#326575')
      path([-75,20,-31,6,13,1,35,8,72,5,115,22,53,14,34,20,-12,11,-37,20],'#58b89f')
      function rise(index,u,v,paint) {
        if(stage<index) return
        const f=stage===index?growth:1
        if(f<=0) return
        const q=1-f
        local(u,v+q*q*12,1-2.5*q*q*q+1.5*q*q,paint)
        if(f<1) for(let i=0;i<9;i++){
          sparkle(u+Math.cos(i*2.4)*f*47,v-14+Math.sin(i*2.4)*f*37,5*Math.sin(Math.PI*f),i%2?white:gold)
        }
      }
      rise(3,1,10,()=>{
        for(const [u,v,h] of [[-63,11,30],[-45,6,44],[-8,1,37],[9,2,27],[38,6,34],[99,12,24]]) {
          fir(u,v,h,'#154665');fir(u+4,v,h*.77,'#228780')
          for(let j=0;j<6;j++) dot(u+rand()*13-6,v-h*rand()*.7,1.6,chapter===2?'#ffacd3':'#c6ed90')
        }
      })
      rise(1,-73,37,()=>{
        for(let i=0;i<5;i++) rect(-23+i*13,-10,4,17,ink)
        box(-29,-7,64,6,2,'#e9a977')
        local(-36+3*Math.sin(t),10+1.6*Math.sin(2*t),.88,()=>{
          path([-19,0,18,0,12,7,-13,7],ink)
          path([-18,-2,16,-2,12,3,-13,3],roofs[chapter])
          path([0,-4,0,-38,-17,-4],'#fff9dd');path([3,-4,3,-28,16,-4],'#ffbf71')
          rect(-13,12,25,1.6,white)
        },.07*Math.sin(t))
      })
      rise(2,-18,16,()=>{
        home(-14,-14,.89,true,roofs[chapter]);home(11,-9,.69,true)
        for(let i=0;i<6;i++) dot(-28+i*11,10+Math.sin(i)*3,1.6,gold)
      })
      rise(4,22,12,()=>{
        path([-10,0,-5,-33,5,-33,10,0],'#ffedb7')
        path([-9,-31,0,-44,9,-31],roofs[chapter])
        rect(-2,-9,5,9,ink)
        local(0,-30,1,()=>{
          for(let i=0;i<4;i++){
            c.rotate(Math.PI/2)
            path([0,0,1,-24],ink,2)
            path([0,-7,1,-25,7,-25,6,-9],white)
          }
          dot(0,0,4,ink);dot(0,0,2,gold)
        },t*.61)
      })
      rise(5,-115,-16,()=>{
        local(0,Math.sin(t*1.6)*4,1,()=>{
          if(chapter>=6) {
            const mark=[7,8,0][chapter-6]
            ornament(mark,0,-11,.94,t)
            for(let j=0;j<5;j++)sparkle(20*Math.cos(t+j*1.26),-11+20*Math.sin(t+j*1.26),3,gold)
            return
          }
          if(chapter===1) {
            // Two gulls glide past the new forest.
            for(const k of [-1,1]) local(k*10,-14+k*8,.8,()=>{
              const wing=8*Math.sin(t*4+k)
              path([-15,wing,-7,-3,0,2,8,-3,15,wing],white,2.8)
              dot(0,2,2,white)
            })
            return
          }
          if(chapter===2) {
            local(0,-16,1,()=>{
              path([0,10,3,17,-3,23,Math.sin(t*3)*4,33],white,1.3)
              path([0,-16,-14,-3,0,15,14,-3],'#ffd2e9')
              path([0,-16,14,-3,0,-3,0,15,-14,-3,0,-3],'#ea588f')
              for(let i=0;i<3;i++) dot(2*Math.sin(t+i),18+i*6,2.5,gold)
            },.22*Math.sin(t)+.23)
            return
          }
          if(chapter===3) {
            local(0,-14,.82,()=>{
              path([-16,1,-29,-10,-29,10],'#ff8463')
              box(-9,5,18,14,4,ink);rect(-5,10,10,4,gold)
              box(-22,-12,48,25,12,'#ef785f')
              box(-22,-5,48,10,5,'#fff6d4')
              for(let i=0;i<3;i++)dot(-7+i*10,0,3,ink)
            },.08*Math.sin(t))
            return
          }
          if(chapter===4) {
            for(let i=0;i<3;i++) local((i-1)*14,-14+Math.cos(i*2+t)*11,.72,()=>{
              haze(0,0,22,'rgba(255,190,58,.75)')
              box(-8,-11,16,22,5,grad(-11,21,'#ff6558','#ffe381'))
              rect(-5,10,10,3,ink)
              dot(0,6,3,white)
            })
            return
          }
          if(chapter===5) {
            const pts=[-21,-13,-7,-28,3,-13,20,-22,9,2,-5,0]
            path(pts,'#ffdfa7',1.5)
            for(let i=0;i<pts.length;i+=2) sparkle(pts[i],pts[i+1],5+Math.sin(t*2+i),gold)
            return
          }
          path([-5,-5,-3,4,3,4,5,-5],ink,1)
          box(-4,2,8,6,2,'#ffd56e')
          dot(0,-18,13,roofs[chapter])
          path([-12,-13,12,-13,5,-4,-5,-4],roofs[chapter])
          c.beginPath();c.moveTo(0,-31);c.bezierCurveTo(-9,-24,-6,-11,-2,-4)
          c.lineTo(2,-4);c.bezierCurveTo(6,-11,9,-24,0,-31);fill('#fff0bd')
        })
      })
      rise(6,81,24,()=>{
        path([0,-69,-88,-89+Math.sin(t)*12,-91,-63+Math.sin(t)*12],'rgba(255,247,164,.34)')
        tower(0,0,.72,true)
        for(let i=0;i<8;i++) box(-9+Math.sin(i+t)*4,16+i*3,18-i*2,1.4,.7,gold)
      })
      visitors(days,t,0)
      ornament(decor,-55,45,1.12,t)
    })
  }
  function visitors(days,t,offset) {
    if(days>=7) for(let k=0;k<8;k++) {
      c.beginPath();c.moveTo(-166,offset-68+k*2)
      c.bezierCurveTo(-5,offset-104+k*3,-22,offset-5+k,157,offset-71+Math.sin(t)*8+k*2)
      stroke('rgba(82,255,205,.15)',4)
    }
    if(days>=1) for(let i=0;i<14;i++) {
      const x=-77+i*13+Math.cos(t+i)*6,y=offset+6+Math.sin(i*3+t)*9
      dot(x,y,3,'rgba(249,255,138,.23)');dot(x,y,1.3,'#fcff9a')
    }
    if(days>=3) {
      const x=((t*.43)%1)*470-220,y=offset-60+(x+120)*.17
      path([x-31,y-5,x,y],'rgba(255,239,173,.5)',2);sparkle(x,y,4,white)
    }
    if(days>=5) local(19+6*Math.sin(t),offset+52+2*Math.cos(t*2),.72,()=>{
      path([-19,4,-34,-10,-23,-8,-19,-14,-13,-12,-14,4],'#183661')
      c.beginPath();c.moveTo(-25,4);c.bezierCurveTo(8,6,-2,-21,21,-15);c.bezierCurveTo(33,-12,33,4,24,6);fill('#234379')
      dot(18,-6,2,white);path([-26,6,26,6],'#88dfff',2)
      path([8,-17,4,-22,0,-21],'#aae8ff',2)
      path([9,-17,11,-25,16,-26],'#aae8ff',2)
    })
  }
  function landscape(left,right,top,bottom,chapter,t,ratio,days=0) {
    const rand=random(860+chapter)
    const horizon=179, sky=skies[chapter]
    rect(left,top,right-left,horizon-top,grad(-25,206,...sky))
    rect(left,horizon,right-left,bottom-horizon,grad(179,516,'#5552a1','#213970','#112857','#0b1b43'))
    for(let i=0;i<Math.ceil((right-left)*(170-top)/1000);i++) {
      const x=left+rand()*(right-left),y=top+rand()*(160-top)
      c.globalAlpha=.63+.32*Math.sin(i+t*1.4)
      if (i%9===0) sparkle(x,y,2+rand()*3,white)
      else dot(x,y,.4+rand()*.9,white)
    }
    c.globalAlpha=1
    // Crescent
    haze(62,64,46,'rgba(255,222,132,.35)')
    c.beginPath();c.moveTo(64,47);c.bezierCurveTo(34,50,49,91,73,72)
    c.bezierCurveTo(56,74,51,56,64,47);fill('#fff6b0')
    for (let i=0;i<14;i++) {
      const x=left+rand()*(right-left), y=119+rand()*47
      local(x,y,.6+rand(),()=>{
        path([-52,0,-19,-3,-10,-7,8,-6,14,-9,26,-4,54,0],'rgba(255,202,199,.34)')
      })
    }
    for(let j=0;j<2;j++) {
      const pts=[left,179]
      for(let x=left;x<right+40;x+=30) pts.push(x,176-rand()*15-(1-j)*12*Math.sin(x*.02)**2)
      pts.push(right,179)
      path(pts,j?'#41447d':'#8264a2')
    }
    for(let x=left;x<right+150;x+=180){
      if(x>-70 && x<210) continue
      for(let j=0;j<5;j++) {
        const u=x+j*17
        fir(u,179,15+rand()*24,'#263364')
        home(u+12,166+rand()*3,.36+rand()*.2,rand()<.6+ratio*.4)
      }
      path([x-46,180,x,171,x+87,172,x+118,180],ink)
    }
    const beam=c.createLinearGradient(114,0,-61,0)
    beam.addColorStop(0,'rgba(255,248,163,.65)');beam.addColorStop(1,'rgba(255,241,172,0)')
    const sweep=64+18*Math.sin(t*.75)
    path([116,87,-77,sweep-35,-77,sweep+31,116,91],beam)
    tower(116,180,.94,true)
    visitors(days,t,146)
    for (let i=0;i<120;i++) {
      const y=181+rand()**2*(bottom-181), x=left+rand()*(right-left)
      box(x+Math.sin(t+i)*4,y,rand()*33+2,1+rand()*1.6,1,'rgba(143,186,253,.16)')
    }
    for(let i=0;i<12;i++){
      const y=183+i*2.5, w=1+(12-i)*1.2
      box(116-w+Math.sin(t*2+i)*6,y,w*2,1.4,.7,'rgba(255,205,133,.55)')
    }
    for(const k of [-1,1]){
      if(right<255) break
      local(k*(260+(right-260)*.4),286+24*k+Math.sin(t)*2,1.2,()=>{
        path([-21,0,21,0,12,9,-14,9],ink)
        path([0,-3,0,-42,-18,-3],'#ffd1aa');path([3,-3,3,-34,17,-3],'#fff3db')
        box(-14,13,37,2,1,'#5774ac')
      })
      for(let i=0;i<30;i++) {
        const x=k*(right-rand()*(right-205))
        fir(x,bottom+10,30+rand()*190,'#091835')
      }
    }
  }
  return {box,rect,dot,path,grad,local,sparkle,star,home,tower,haze,landscape,harbor,ornament,stroke,fill,ink,white,gold,skies}
}
if (typeof module !== 'undefined') module.exports = islandArt
