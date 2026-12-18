// N, E, S, W are the low four bits of each tile.
function rotate(mask) {
  return ((mask << 1) & 15) | (mask >> 3)
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function neighbor(i, d, n) {
  if (d === 0) return i >= n ? i - n : -1
  if (d === 1) return i % n === n - 1 ? -1 : i + 1
  if (d === 2) return i + n < n*n ? i + n : -1
  return i % n === 0 ? -1 : i - 1
}

function powered(board) {
  const {tiles, source, n,portals} = board
  const lit = new Set([source])
  const queue = [source]
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]
    if(portals.includes(i)) {
      const other=portals.find(j=>j!==i)
      if(!lit.has(other)) {lit.add(other);queue.push(other)}
    }
    for (let d = 0; d < 4; d++) {
      if (!(tiles[i] & (1 << d))) continue
      const j = neighbor(i,d,n)
      if(portals.length && (i%n<n/2)!==(j%n<n/2)) continue
      if (j < 0 || lit.has(j) || !(tiles[j] & (1 << ((d + 2) % 4)))) continue
      lit.add(j)
      queue.push(j)
    }
  }
  return lit
}

function visible(board,i,lit) {
  if(!board.fog || board.pair.includes(i) || board.portals.includes(i)) return true
  lit=lit || powered(board)
  if(lit.has(i)) return true
  for(let d=0;d<4;d++) {
    const j=neighbor(i,d,board.n)
    if(lit.has(j) && (!board.portals.length || (i%board.n<3)===(j%board.n<3))) return true
  }
  return false
}

function turn(board, i, undo=false) {
  if (i === board.source || !board.tiles[i] || board.tiles[i] === 15) return []
  if (board.locked && i===board.gate && !undo) return []
  if (!undo && !visible(board,i)) return []
  const group = board.pair.includes(i) ? board.pair : [i]
  for (const j of group) {
    const backwards=board.reverse && j!==i
    const m=board.tiles[j]
    board.tiles[j]=backwards!==undo ? rotate(rotate(rotate(m))) : rotate(m)
  }
  if (!undo && board.locked && powered(board).has(board.key)) board.locked=false
  return group
}

function distance(from, to) {
  let k = 0
  while (from !== to && k < 4) { from = rotate(from); k++ }
  return k
}

function bestEnd(board,i) {
  if(board.reverse && board.pair.includes(i) && distance(board.tiles[i],board.solution[i])===3)
    return board.pair.find(j=>j!==i)
  return i
}
function hint(board) {
  if(board.locked) return bestEnd(board,board.route.find(i=>board.tiles[i]!==board.solution[i]))
  // Fix the first broken connection going outwards from the star.
  const lit = powered(board)
  let candidate = -1
  for (const i of lit) {
    if (board.tiles[i] !== board.solution[i]) return bestEnd(board,i)
    for (let d = 0; d < 4; d++) {
      if (!(board.solution[i] & (1 << d))) continue
      const j = neighbor(i,d,board.n)
      if (board.tiles[j] !== board.solution[j]) candidate = j
    }
  }
  return bestEnd(board,candidate)
}

// Place a lock strictly outside the key's solved route. Neither linked end
// can be locked, so aligning that route always works, even after wrong turns.
function placeLock(board,pick) {
  const {source,n,solution,tiles,houses,pair}=board
  const routes=[]
  routes[source]=[source]
  const queue=[source]
  for (const i of queue) {
    const next=board.portals.includes(i)?board.portals.slice():[]
    for(let d=0;d<4;d++) if(solution[i] & (1<<d)) next.push(neighbor(i,d,n))
    for(const j of next) if(!routes[j]) {routes[j]=routes[i].concat(j);queue.push(j)}
  }
  const lit=powered(board)
  const keys=houses.filter(i=>!lit.has(i) && !pair.includes(i))
  keys.sort((a,b)=>routes[a].length-routes[b].length)
  for(const key of keys) {
    const route=routes[key]
    const gates=tiles.map((_,i)=>i).filter(i=>tiles[i]!==solution[i] && !route.includes(i) && !pair.includes(i) && !board.portals.includes(i))
    if (!gates.length) continue
    Object.assign(board,{locked:true,key,gate:pick(gates),route})
    return
  }
}

function create(level, day = 0) {
  const tutorial = !day && level === 1
  const rng = random((day || level) * 7919)
  const n = day ? 5 : level <= 6 ? 4 : level <= 24 ? 5 : 6
  const source = tutorial ? 6 : Math.floor(n/2) * n + Math.floor((n - 1)/2)
  const portals=!day && level>=37 && (level<=42 || level>=49)
    ? [2+6*(level%3),3+6*(3+level%3)] : []
  const solution = tutorial ? [2,10,12,4,6,10,15,9,3,12,7,12,2,9,1,1] : Array(n*n).fill(0)
  const pick = arr => arr.splice(Math.floor(rng()*arr.length),1)[0]
  if (!tutorial) {
    // Grow a spanning tree. Each leaf becomes a house.
    const frontier = []
    function expand(i) {
      for (let d = 0; d < 4; d++) {
        const j = neighbor(i,d,n)
        if(portals.length && (i%n<3)!==(j%n<3)) continue
        if (j >= 0 && j !== source && j!==portals[1] && !solution[j]) frontier.push([i,d,j])
      }
    }
    expand(source)
    if(portals.length) expand(portals[1])
    while (frontier.length) {
      const [i,d,j] = pick(frontier)
      if (solution[j]) continue
      solution[i] |= 1 << d
      solution[j] |= 1 << ((d+2)%4)
      expand(j)
    }
  }
  const houses = [], free = []
  solution.forEach((m,i) => {
    if (i === source) return
    if (!(m & (m-1)) && !portals.includes(i)) houses.push(i)
    if (m !== 15) free.push(i)
  })
  const pair = []
  if (day || level >= 13) {
    const candidates = free.filter(i => ![5,10].includes(solution[i]) && !portals.includes(i))
    if (candidates.length >= 2) pair.push(pick(candidates),pick(candidates))
  }
  const reverse=day ? day%2===0 : level>=19 && (level<=24 || level%3!==1)
  const board = {source,n,solution,houses,pair,portals,reverse,tiles:solution.slice(),par:0}
  function mix(i,k) {
    for (let t = 0; t < k; t++) turn(board,i)
    const best=bestEnd(board,i)
    board.par += distance(board.tiles[best], solution[best])
  }
  if (tutorial) {
    for (const i of [1,7,9]) mix(i,3)
  } else {
    const groups = free.filter(i => !pair.includes(i))
    if (pair.length) mix(pair[0], 1 + Math.floor(rng()*3))
    const count = Math.min(groups.length, day ? 17 : level>36 ? 14+4*((level-1)%6) : 3 + Math.floor(level*.8))
    for (let t = 0; t < count; t++) {
      const i = pick(groups)
      mix(i, [5,10].includes(solution[i]) || level < 4 ? 3 : 1 + Math.floor(rng()*3))
    }
  }
  // The first crossing is deliberately one tap from lighting the far shore.
  if(level===37 && !day)mix(7,3)
  board.fog=!day && level>=43
  if(day ? day%3!==0 : [4,6,8,10,11,12,15,18,21,24].includes(level) || (level>=25 && level%3!==2 && level!==37 && level!==43 && level!==49)) placeLock(board,pick)
  return board
}

const puzzle = {create, powered, visible, hint, turn, distance, random, total:54}
if (typeof module !== 'undefined') module.exports = puzzle
