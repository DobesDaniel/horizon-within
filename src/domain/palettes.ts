import type {Box,VisionItem} from './vision'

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

export function luminance(rgb:number){
  function linear(byte:number){
    const c=byte/255
    return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
  }
  return 0.2126*linear(rgb>>16)+0.7152*linear((rgb>>8)&255)+0.0722*linear(rgb&255)
}
export const hex=(rgb:number)=>'#'+rgb.toString(16).padStart(6,'0')

export function contrastInk(paper:string){
  const light=luminance(parseInt(paper.slice(1),16))+0.05
  if(light>=4.5*(luminance(0x142d38)+0.05))return '#142d38'
  return light>=0.225?'#000000':'#ffffff'
}

// Convert HSL to sRGB using the hue wheel for each color channel.
function hsl(h:number,s:number,l:number){
  function channel(offset:number){
    const k=(offset+h/30)%12
    return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))))
  }
  return hex(channel(0)*65536+channel(8)*256+channel(4))
}

export function generatePalette(random=Math.random){
  const hue=random()*360
  const saturation=0.38+random()*0.43
  const step=[0,24,180,120][Math.floor(random()*4)]
  return [0.24,0.39,0.56,0.73,0.9].map((light,i)=>hsl(hue+i*step,saturation,light))
}

export function palettePaper(colors:string[],previous?:string,random=Math.random){
  const choices=colors.filter(c=>c!==previous)
  const paper=choices.length?choices[Math.floor(random()*choices.length)]:colors[0]
  return {paper,ink:contrastInk(paper)}
}

// Assign the least-used colors first. Break ties by distance to their nearest occurrence.
export function distribute(items:VisionItem[],boxes:Record<string,Box>,colors:string[],variant:number){
  const uses=[...new Set(colors)].map(paper=>({paper,points:[] as {x:number,y:number}[]}))
  const offset=variant%uses.length
  uses.push(...uses.splice(0,offset))
  return items.map(item=>{
    if(item.locked||item.kind==='image'||item.kind==='freeText')return item
    const box=boxes[item.id]
    const x=box.x+box.width/2,y=box.y+box.height/2
    let best=uses[0],distance=-1
    for(const entry of uses){
      if(entry.points.length>best.points.length)continue
      let nearest=Infinity
      for(const point of entry.points)nearest=Math.min(nearest,(point.x-x)**2+(point.y-y)**2)
      if(entry.points.length<best.points.length||nearest>distance){best=entry;distance=nearest}
    }
    best.points.push({x,y})
    return {...item,paper:best.paper,ink:contrastInk(best.paper)}
  })
}
