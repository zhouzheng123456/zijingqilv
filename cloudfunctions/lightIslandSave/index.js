const cloud=require('wx-server-sdk')
const {createHash}=require('crypto')
const {saveProfile}=require('./save')
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV})

exports.main=async event=>{
  const {OPENID,APPID}=cloud.getWXContext()
  if(!OPENID || APPID!=='wx1e5b9aeab8ef9ad4') throw new Error('需要当前小游戏身份')
  // The document key is derived from the authenticated caller on the server.
  const id=createHash('sha256').update(APPID+':'+OPENID).digest('hex').slice(0,32)
  const db=cloud.database()
  const store=db.collection('light_island_saves')
  const profile=await saveProfile({
    async read(){
      const result=await store.where({_id:id}).limit(1).get()
      return result.data[0]
    },
    async insert(payload) {
      await store.add({data:{_id:id,rev:1,payload}})
    },
    async update(rev,payload) {
      const result=await store.where({_id:id,rev}).update({
        data:{rev:rev+1,payload:db.command.set(payload)}
      })
      return result.stats.updated===1
    }
  },event.profile)
  return {profile}
}
