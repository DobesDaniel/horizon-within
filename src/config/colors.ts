import {branding} from './branding'

const [deep,teal,gold,mist,mint]=branding.palette
const blue='#287eae',cyan='#269caf',coral='#e47761'
export const presets={
  ocean:['#133c55','#237c9d','#65c4d2','#b4e5e9','#e9f6ff'],
  sunset:['#652f63','#b84266','#f47962','#ffb467','#ffe1a3'],
  forest:['#174638','#367353','#88af74','#c9d9a8','#f4f1dc'],
  pastel:['#f7cfdb','#c9e6ff','#ded1fa','#fff0ad','#bef1dc'],
  earth:['#523928','#ab6249','#d49a68','#e6cb99','#faf0de'],
  lavender:['#533476','#8f70be','#c9b3ec','#f2ddee','#d9edff'],
  midnight:['#091525','#142d45','#2c375c','#503c72','#275569'],
  monochrome:['#141414','#505050','#909090','#cdcdcd','#f5f5f5'],
}

export const library={
  horizon:branding.palette,
  horizonExtended:[teal,cyan,gold,blue,coral],
  ...presets,
}

// Order follows workspace.modules. Settings reuses the first swatch on creative palettes.
export function moduleColors(name:keyof typeof library){
  if(name==='horizon')return [teal,mist,gold,'#34b8a7',mint,deep]
  const colors=library[name]
  return [...colors,name==='horizonExtended'?deep:colors[0]]
}

export const customSwatches={
  teal,blue,violet:'#7846b8',green:'#33864f',amber:gold,rose:'#c43a66',sky:'#408bb9',
  cyan,indigo:'#5954bd',coral,orange:'#c55b17',crimson:'#bc2f3e',
}

// Hand-tuned pairs retain the identity of the two signature themes.
export const signature:Record<string,[string,string]>={
  [deep]:[deep,'#a2cfc6'],[teal]:['#076d62',mist],[gold]:['#915400',gold],
  [mist]:['#116b71','#87dcd9'],'#34b8a7':['#007565','#53cfb5'],[mint]:['#286b54',mint],
  [cyan]:['#086b80','#67dbec'],[blue]:['#1b6395','#90c9ff'],[coral]:['#aa4636','#ffa797'],
}
