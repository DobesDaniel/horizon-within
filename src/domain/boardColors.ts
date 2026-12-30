import {contrastInk,hex,luminance} from './palettes'
import type {Background,Tone,VisionItem} from './vision'

const rgb=(s:string)=>parseInt(s.slice(1),16)
function mix(a:string,b:string,f:number){
  const channel=(shift:number)=>Math.round(((rgb(a)>>shift)&255)*(1-f)+((rgb(b)>>shift)&255)*f)
  return hex(channel(16)*65536+channel(8)*256+channel(0))
}

export function derivedBackground(colors:string[],tone:Tone='soft'):Background{
  const ordered=[...colors].sort((a,b)=>luminance(rgb(a))-luminance(rgb(b)))
  const used=new Set(colors.map(c=>c.toLowerCase()))
  function shade(base:string,target:string,amount:number){
    const value=mix(base,target,amount)
    if(!used.has(value))return value
    for(let i=1;i<=6;i++){
      const alternative=hex(rgb(value)^i)
      if(!used.has(alternative))return alternative
    }
    return value
  }
  const light=ordered.at(-1)!
  const dark=ordered[0]
  if(tone==='deepBlend')return {kind:'gradient',auto:tone,color:shade(dark,'#081822',.78),end:shade(light,'#081822',.77)}
  if(tone==='deep')return {kind:'solid',auto:tone,color:shade(dark,'#081822',.76)}
  const color=shade(light,'#f8fafc',.66)
  return tone==='soft'?{kind:'solid',auto:tone,color}:
    {kind:'gradient',auto:tone,color,end:shade(dark,'#f8fafc',.76)}
}
export function resolveBackground(bg:Background|undefined,colors?:string[]){
  return bg&&bg.kind!=='image'&&bg.auto&&colors?.length?derivedBackground(colors,bg.auto):bg
}

export function transparentCard(item:VisionItem){
  return item.kind==='freeText'||item.paper==='transparent'
}

export type Pixels={width:number,height:number,data:Uint8ClampedArray}
export function backdropColor(bg:Background|undefined,x:number,y:number,aspect:number,pixels?:Pixels){
  if(!bg)return
  if(bg.kind==='solid')return bg.color
  if(bg.kind==='gradient')return mix(bg.color,bg.end,Math.max(0,Math.min(1,(x+y)/2)))
  if(!pixels)return
  const {width,height,data}=pixels
  const ratio=aspect*height/width
  const cx=((x-.5)*Math.min(1,ratio)+.5)*width
  const cy=((y-.5)*Math.min(1,1/ratio)+.5)*height
  let sum=0
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const p=(Math.max(0,Math.min(height-1,Math.floor(cy+i)))*width+Math.max(0,Math.min(width-1,Math.floor(cx+j))))*4
    sum+=luminance(data[p]*65536+data[p+1]*256+data[p+2])
  }
  const l=sum/25
  const v=Math.round(255*(l<=.0031308?12.92*l:1.055*l**(1/2.4)-.055))
  return hex(v*65793)
}

export function cardInk(item:VisionItem,backdrop?:string){
  const paper=transparentCard(item)?backdrop:item.paper
  return item.ink||(paper?contrastInk(paper):undefined)
}

export function fixedBackground(bg?:Background):Background|undefined{
  if(!bg||bg.kind==='image')return bg
  return {...bg,auto:undefined}
}
