import type {Design} from './design'
import {clamp} from './vision'

type Slot={x:number,y:number,w:number,h:number}
type Random=()=>number

// Mix neighboring seeds before drawing dimensions so adjacent shuffles are independent.
export function generator(variant:number):Random{
  let state=variant|0
  return ()=>{
    state=(state+0x6d2b79f5)|0
    let x=Math.imul(state^(state>>>15),1|state)
    x^=x+Math.imul(x^(x>>>7),61|x)
    return ((x^(x>>>14))>>>0)/4294967296
  }
}

function orbit(n:number,ratio:number,random:Random,variant:number){
  const shape=variant%5
  const aspect=shape===0?1:clamp(Math.sqrt(ratio),.7,1.55)
  const dominance=1.25+random()*1.75
  const lead={x:0,y:0,w:250*dominance,h:180*dominance}
  const slots:Slot[]=[]
  const layers=n>=16?Math.max(2,Math.round(Math.sqrt(n/7))):n>=10&&shape===4?2:1
  for(let layer=1;layer<=layers;layer++){
    const count=Math.round(n*layer*(layer+1)/(layers*(layers+1)))-slots.length
    if(!count)continue
    const radius=Math.max(lead.w/2+175+(layer-1)*320,count*49)
    const rx=radius*Math.sqrt(aspect),ry=radius/Math.sqrt(aspect)
    if(shape<2){
      const offset=layer%2?0:Math.PI/count
      for(let j=0;j<count;j++){
        const a=offset+j*2*Math.PI/count
        slots.push({x:rx*Math.cos(a),y:ry*Math.sin(a),w:248,h:176})
      }
    }else{
      const across=clamp(Math.round(count*aspect/(2+2*aspect))+1,1,Math.ceil(count/2))
      const sides=Math.max(0,count-2*across)
      const halfW=Math.max(lead.w/2+158+(layer-1)*280,across*137)
      const halfH=Math.max(lead.h/2+120+(layer-1)*208,Math.ceil(sides/2)*103+104)
      for(let side=0;side<4;side++){
        const horizontal=side<2
        const per=horizontal?Math.min(across,count-side*across):Math.floor((sides+side-2)/2)
        const weights=Array.from({length:per},()=>shape===3?.7+random()*.6:1)
        const total=weights.reduce((a,b)=>a+b,0)
        const extent=horizontal?halfW:halfH-104
        let cursor=-extent
        for(const weight of weights){
          const span=2*extent*weight/total
          const at=cursor+span/2
          slots.push(horizontal?{x:at,y:(side?1:-1)*halfH,w:Math.min(350,span-20),h:180}:
            {x:(side===2?-1:1)*(halfW-125),y:at,w:230,h:Math.min(265,span-20)})
          cursor+=span
        }
      }
    }
  }
  return {slots,lead}
}

// Recursively partition the available area. Each leaf is one card.
function mosaic(count:number,w:number,h:number,gap:number,random:Random){
  const slots:Slot[]=[]
  function divide(n:number,x:number,y:number,width:number,height:number){
    if(n===1){
      slots.push({x:x+width/2,y:y+height/2,w:width-gap,h:height-gap})
      return
    }
    const vertical=width/height>1.3*(.76+random()*.48)
    const first=clamp(Math.round(n*(.25+random()*.5)),1,n-1)
    const fraction=clamp(first/n+(random()-.5)*.24,.22,.78)
    const dx=vertical?width*fraction:0,dy=vertical?0:height*fraction
    divide(first,x,y,dx||width,dy||height)
    divide(n-first,x+dx,y+dy,width-dx,height-dy)
  }
  if(count)divide(count,-w/2,-h/2,w,h)
  return slots
}

export function composition(o:Design,count:number,random:Random){
  const ratio=clamp(o.ratio,.25,4)
  if(o.layout==='focusLayout')return orbit(count,ratio,random,o.variant)
  const n=Math.max(1,count+(o.layout==='editorial'?2:0))
  const cols=clamp(Math.round(Math.sqrt(n*ratio)*(.68+random()*.53)),1,n)
  const rows=Math.ceil(n/cols)
  const gap=16+random()*30
  const width=Math.max(cols*265,Math.sqrt(n*82000*ratio))*(.94+.16*random())
  const height=Math.max(rows*198,width/ratio)
  const cell=width/cols
  const row=height/rows
  const slots:Slot[]=[]
  let lead:Slot|undefined
  if(o.layout==='bento'){
    return {slots:mosaic(count,width,height,gap,random),lead}
  }
  if(o.layout==='editorial'){
    const side=random()<.5?-1:1
    const banner=ratio<.8||random()<.3
    const share=.4+random()*.23
    const first=Math.min(count,1+Math.floor(random()*3))
    const depth=Math.min(height,Math.max(390,height*(.36+random()*.24)))
    lead=banner?{x:0,y:(depth-height)/2,w:width-gap,h:depth-gap}:
      {x:side*width*(1-share)/2,y:(depth-height)/2,w:width*share-gap,h:depth-gap}
    if(!banner)for(let i=0;i<first;i++){
      slots.push({x:-side*width*share/2,y:-height/2+(i+.5)*depth/first,w:width*(1-share)-gap,h:depth/first-gap})
    }
    let y=-height/2+depth
    const columns=clamp(Math.round(cols*(.55+random()*.45)),2,4)
    while(slots.length<count){
      const per=Math.min(columns,count-slots.length)
      const weights=Array.from({length:per},()=>.65+random()*.7)
      const total=weights.reduce((a,b)=>a+b)
      let x=-width/2
      const h=clamp(row*(.8+random()*.42),190,460)
      for(const weight of weights){
        const w=width*weight/total
        slots.push({x:x+w/2,y:y+h/2,w:w-gap,h:h-gap})
        x+=w
      }
      y+=h
    }
  }else if(o.layout==='collage'&&o.arrangement==='structured'){
    const levels=Array<number>(cols).fill(-height/2)
    for(let i=0;i<count;i++){
      const col=levels.indexOf(Math.min(...levels))
      const h=row*(.62+random()*.76)
      slots.push({x:-width/2+(col+.5)*cell,y:levels[col]+h/2,w:cell-gap,h:h-gap})
      levels[col]+=h
    }
  }else{
    const collage=o.layout==='collage'
    const lineCount=Math.min(rows,Math.max(1,Math.floor(count/2)))
    const jitter=collage?(o.arrangement==='playful'?.57:.27):0
    const rhythm=(random()-.5)*.45
    const stepWidth=clamp(width/Math.ceil(count/lineCount),245,362)
    const lineHeight=clamp(height/lineCount,186,270)
    let y=-lineHeight*lineCount/2
    for(let r=0;slots.length<count;r++){
      const per=Math.ceil((count-slots.length)/(lineCount-r))
      const step=Math.min(395,stepWidth*Math.ceil(count/lineCount)/per)
      const h=lineHeight*(1+(r%2?rhythm:-rhythm))
      for(let j=0;j<per;j++){
        const size=collage?.69+random()*.39:1
        slots.push({x:step*(j-(per-1)/2+(random()-.5)*jitter),y:y+h*(.5+(random()-.5)*jitter),w:step*size-gap,h:h*size-gap})
      }
      y+=h
    }
  }
  return {slots,lead}
}
