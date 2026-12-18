function drawCard(canvas,art,random,offer) {
  canvas.width=1000;canvas.height=800
  const c=canvas.getContext('2d')
  c.scale(2.5,2.5);c.lineCap='round';c.lineJoin='round'
  const a=art(c,random)
  const island=offer.day?offer.day%6:Math.floor((offer.level-1)/6)
  a.rect(0,0,400,320,a.grad(0,320,'#294481','#0d1c43'))
  function label(value,x,y,size,color=a.white) {
    c.fillStyle=color;c.font='bold '+size+'px "Microsoft YaHei", sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y)
  }
  a.star(42,30,16)
  label('点亮小岛',110,31,19)
  const date=String(offer.day)
  label(offer.day?date.slice(4,6)+' 月 '+date.slice(6)+' 日同题':'第 '+offer.level+' 关挑战',313,31,16,a.gold)
  a.local(200,146,1.24,()=>a.harbor(0,0,island,6,1.62,1,0,offer.decor))
  label('我用了 '+offer.moves+' 步、'+offer.helps+' 次提示，你呢？',200,260,18)
  a.box(34,279,332,30,15,'#213867')
  label('挑战码   '+offer.code,200,295,15,a.gold)
  return canvas
}
if(typeof module!=='undefined')module.exports=drawCard
