const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {createRequire}=require('node:module')

test('cloud entry isolates callers and ignores supplied identity',async()=>{
  const file=require.resolve('../cloudfunctions/lightIslandSave/index')
  const local=createRequire(file)
  const records=new Map()
  const identity={APPID:require('../project.config.json').appid,OPENID:'test-player-one'}
  const db={
    command:{set:data=>data},
    collection(name){
      assert.equal(name,'light_island_saves')
      return {
        where(key){
          return {
            limit(){return this},
            async get(){return {data:[records.get(key._id)]}},
            async update({data}){
              assert.equal(records.get(key._id).rev,key.rev)
              records.set(key._id,data)
              return {stats:{updated:1}}
            }
          }
        },
        async add({data}){
          assert.notEqual(data._id,identity.OPENID)
          records.set(data._id,data)
        }
      }
    }
  }
  const sdk={init(){},getWXContext:()=>identity,database:()=>db}
  const exports={}
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{exports,require:id=>id==='wx-server-sdk'?sdk:local(id)})
  const put=steps=>exports.main({profile:{records:{1:steps},stars:{1:2}},OPENID:'test-player-one'})
  await put(6)
  await put(5)
  identity.OPENID='test-player-two'
  assert.deepEqual((await exports.main({})).profile.records,{})
  await put(3)
  assert.equal(records.size,2)
  identity.OPENID='test-player-one'
  assert.equal((await exports.main({})).profile.records[1],5)
  identity.OPENID=null
  await assert.rejects(put(3),/身份/)
  identity.OPENID='test-player-one'
  identity.APPID='other-app'
  await assert.rejects(put(3),/身份/)
})
