// Main domain: the only data published is this player's star count, after opt-in.
// The shared canvas is rendered by the open data context. No friend records cross domains.
function ranking(api) {
  if(!api.getOpenDataContext || !api.setUserCloudStorage || !api.removeUserCloudStorage)return null
  const key='islandStarsV1'
  let ctx,canvas,queue=Promise.resolve(),latest=0
  function context(){
    if(!ctx) {
      ctx=api.getOpenDataContext()
      canvas=ctx.canvas
      canvas.width=576;canvas.height=468
    }
    return ctx
  }
  function call(method,options) {
    return new Promise((resolve,reject)=>api[method]({...options,success:resolve,fail:reject}))
  }
  function enqueue(job){
    const id=++latest
    rank.status='更新中…'
    queue=queue.then(job).then(()=>{
      if(id===latest)rank.status=''
      return true
    },()=>{
      if(id===latest)rank.status='更新失败，请重试'
      return false
    })
    return queue
  }
  const rank={
    status:'',
    submit(score) {
      return enqueue(()=>call('setUserCloudStorage',{KVDataList:[{key,value:String(score)}]}))
    },
    remove(){return enqueue(()=>call('removeUserCloudStorage',{keyList:[key]}))},
    show(){
      try{
        context().postMessage({type:'list',key})
        return canvas
      }catch(_){return null}
    },
    page(step){if(ctx)ctx.postMessage({type:'page',step})}
  }
  return rank
}
module.exports=ranking
