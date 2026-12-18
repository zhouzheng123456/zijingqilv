const play=require('./ui')
const puzzle=require('./puzzle')
const art=require('./art')
const session=require('./session')
const config=require('./config')
const videoReward=require('./reward')
const cloudSave=require('./cloud')
const ranking=require('./rank')
const drawCard=require('./card')
let cardCanvas
const key='light-islands-v1'
const sounds={}
const controls=play({
  canvas:wx.createCanvas(),
  size(){
    const info=wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    const safe=info.safeArea
    const menu=wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect()
    return {width:info.windowWidth,height:info.windowHeight,dpr:info.pixelRatio,
      top:Math.max(safe?safe.top:0, menu?menu.bottom:48),
      bottom:safe?Math.max(0,info.windowHeight-safe.bottom):0}
  },
  read(){try{return wx.getStorageSync(key)}catch(_){return null}},
  write(data){try{wx.setStorageSync(key,data);return true}catch(_){return false}},
  ad:videoReward(wx,config.rewardedId),
  sync:cloudSave(wx,config),
  rank:ranking(wx),
  askCode:()=>new Promise(resolve=>wx.showModal({
    title:'输入挑战码',editable:true,placeholderText:'粘贴好友的完整挑战码',
    success:res=>resolve(res.confirm?res.content:null),fail:()=>resolve(null)
  })),
  copy:data=>new Promise(resolve=>wx.setClipboardData({data,success:()=>resolve(true),fail:()=>resolve(false)})),
  share:wx.shareAppMessage && (offer=>{
    const data={
      title:'《点亮小岛》'+(offer.day?'每日同题':'第 '+offer.level+' 关')+'，我用了 '+offer.moves+' 步、'+offer.helps+' 次提示。来比一局？',
      query:'challenge='+offer.code
    }
    try {
      if(!cardCanvas)cardCanvas=wx.createCanvas()
      drawCard(cardCanvas,art,puzzle.random,offer)
      data.imageUrl=cardCanvas.toTempFilePathSync({fileType:'png'})
    }catch(_){ /* The query still opens the puzzle on platforms without canvas export. */ }
    wx.shareAppMessage(data)
  }),
  sound(name){
    if (!wx.createInnerAudioContext) return
    if(!sounds[name]) {
      const audio=wx.createInnerAudioContext()
      audio.src=name+'.wav'
      sounds[name]=audio
    }
    sounds[name].stop()
    sounds[name].play()
  },
  vibrate(win){if(wx.vibrateShort)wx.vibrateShort({type:win?'medium':'light'})},
  frame(callback){requestAnimationFrame(callback)}
},puzzle,art,session)
wx.onTouchStart(({touches})=>{
  if(touches.length===1) controls.tap(touches[0].clientX,touches[0].clientY)
})
wx.onHide(controls.hide)
let lastInvite='',openedAt=0
function enter(options) {
  controls.show()
  const query=options && options.query
  if(query && query.challenge) {
    if(query.challenge!==lastInvite || Date.now()-openedAt>1500) controls.invited(query.challenge)
    lastInvite=query.challenge;openedAt=Date.now()
  }else if(query && query.daily==='1') controls.openDaily()
}
wx.onShow(enter)
if(wx.getLaunchOptionsSync) enter(wx.getLaunchOptionsSync())
if(wx.onWindowResize) wx.onWindowResize(controls.resize)
