import type {Box,VisionItem} from './vision'

import {signature} from '../config/colors'
export {presets} from '../config/colors'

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
    if(item.locked||item.designLocked||item.kind==='image'||item.kind==='freeText')return item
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

// Adjust each preset toward black or white until accent text clears the tinted surface.
export function accentPair(color:string):[string,string]{
  if(signature[color])return signature[color]
  const rgb=parseInt(color.slice(1),16)
  function tone(dark:boolean){
    for(let i=0;i<=100;i+=2){
      const blend=(v:number)=>Math.round(v+(Number(dark)*255-v)*i/100)
      const value=blend(rgb>>16)*65536+blend(rgb>>8&255)*256+blend(rgb&255)
      if(dark?luminance(value)>=0.46:luminance(value)<=0.128)return hex(value)
    }
    return dark?'#ffffff':'#000000'
  }
  return [tone(false),tone(true)]
}
