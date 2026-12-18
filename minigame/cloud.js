// Nothing is initialised unless the project's owner enables sync after deployment.
function cloudSave(api,config) {
  if(!config.cloudEnabled || !api.cloud) return null
  let ready=false
  return async profile=>{
    if(!ready) {
      await api.cloud.init({env:config.environment,traceUser:false})
      ready=true
    }
    const {result}=await api.cloud.callFunction({
      name:'lightIslandSave',data:{profile},config:{env:config.environment}
    })
    if(!result || !result.profile) throw new Error('存档暂不可用')
    return result.profile
  }
}
module.exports=cloudSave
