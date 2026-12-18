// Build the three tiny original PCM sound effects. No dependencies.
const fs = require('node:fs')
const path = require('node:path')
const rate = 22050
function chime(name, notes, decay) {
  const length = Math.round((notes.length*.09+decay*6)*rate)
  const wav = Buffer.alloc(44+length*2)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28)
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(length*2,40)
  for(let i=0;i<length;i++) {
    let v=0
    notes.forEach((hz,k)=>{
      const t=i/rate-k*.09
      if(t<0) return
      const a=t*2*Math.PI*hz
      v+=(Math.sin(a)+.15*Math.sin(2.01*a))*Math.min(1,t*200)*Math.exp(-t/decay)
    })
    wav.writeInt16LE(Math.round(v*5400),44+i*2)
  }
  fs.writeFileSync(path.join(__dirname,'../minigame',name+'.wav'),wav)
}
chime('tap',[392],.028)
chime('light',[659.25,987.77],.115)
chime('win',[523.25,659.25,784,1046.5,1318.51],.22)
