// Portable offline demo generated from the same JS as the WeChat package.
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name))
const audio={}
for(const name of ['tap','light','win']) audio[name]='data:audio/wav;base64,'+read('minigame/'+name+'.wav').toString('base64')
const html=read('index.html').toString()
  .replace(/<script src="(minigame\/[a-z]+\.js)"><\/script>/g,(_,src)=>'<script>\n'+read(src).toString()+'\n</script>')
  .replace("new Audio('minigame/'+name+'.wav')", 'new Audio(embeddedSounds[name])')
  .replace('const sounds={}', 'const sounds={}\nconst embeddedSounds='+JSON.stringify(audio))
fs.writeFileSync(path.join(process.argv[2] || root,'点亮小岛-试玩版.html'),html)
