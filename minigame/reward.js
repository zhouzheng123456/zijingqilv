function videoReward(api, adUnitId) {
  if (!adUnitId || !api.createRewardedVideoAd) return null
  let ad, pending
  function finish(error,completed) {
    if (!pending) return
    const current=pending
    pending=null
    if (error) current.reject(error)
    else current.resolve(completed)
  }
  return () => new Promise((resolve,reject)=>{
    if (pending) return reject(new Error('busy'))
    if (!ad) {
      ad=api.createRewardedVideoAd({adUnitId})
      ad.onClose(result => finish(null,!!result && result.isEnded===true))
      ad.onError(error => finish(error || new Error('unavailable')))
    }
    const request={resolve,reject}
    pending=request
    Promise.resolve().then(()=>ad.show()).catch(()=>{
      if (pending===request) return ad.load().then(()=> {
        if (pending===request) return ad.show()
      })
    }).catch(error=>{if (pending===request) finish(error)})
  })
}
module.exports=videoReward
