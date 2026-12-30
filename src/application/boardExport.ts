import {branding} from '../config/branding'
import {luminance} from '../domain/palettes'
import {backdropColor,cardInk,transparentCard,type Pixels} from '../domain/boardColors'
import {imageSample} from './imageSample'
import {displayBody,type Background,type Box,type VisionItem} from '../domain/vision'
import type {BoardStore} from './BoardStore'
import {progress,localDay,type Goal} from '../domain/goals'

export type Region={x:number,y:number,width:number,height:number}
export type Card={item:VisionItem,box:Box,goal?:Goal,category?:string}
export function bounds(cards:Card[]):Region {
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity
  for(const {box:b} of cards){
    const r=b.angle*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r))
    const dx=(b.width*c+b.height*s)/2,dy=(b.height*c+b.width*s)/2
    const cx=b.x+b.width/2,cy=b.y+b.height/2
    x=Math.min(x,cx-dx);right=Math.max(right,cx+dx)
    y=Math.min(y,cy-dy);bottom=Math.max(bottom,cy+dy)
  }
  return {x,y,width:right-x,height:bottom-y}
}
export function guide(width:number,height:number,aspect:number):Region{
  const w=Math.min(width-24,(height-24)*aspect)
  return {x:(width-w)/2,y:(height-w/aspect)/2,width:w,height:w/aspect}
}

export const signatures=['none','symbol','signature','tagline'] as const
export type Signature=typeof signatures[number]

async function drawSignature(ctx:CanvasRenderingContext2D,mark:Exclude<Signature,'none'>,x:number,y:number,height:number){
  const width=height*(mark==='symbol'?1:420/96)
  const left=x-width,top=y-height
  // Sample the rendered footer, including gradients and cropped background images.
  const pixels=ctx.getImageData(left,top,Math.ceil(width),Math.ceil(height)).data
  let sum=0
  for(let i=0;i<pixels.length;i+=4){
    const alpha=pixels[i+3]/255
    sum+=alpha*luminance(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])+1-alpha
  }
  const dark=sum*4/pixels.length<.23
  const image=new Image()
  image.src=import.meta.env.BASE_URL+'brand/'+branding.exportMarks[mark][dark?1:0]
  await image.decode()
  ctx.save()
  ctx.globalAlpha=.9
  ctx.drawImage(image,left,top,width,height)
  ctx.restore()
}

export async function render(cards:Card[],store:BoardStore,width:number,height:number,margin:number,
  region:Region,background:string,results:boolean,t:(key:string)=>string,bg?:Background,mark:Signature='none') {
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')!
  if(background){ctx.fillStyle=background;ctx.fillRect(0,0,width,height)}
  const w=width-2*margin,h=height-2*margin
  const unit=Math.min(w,h)
  const gap=unit*.022
  const markHeight=unit*(mark==='symbol'?.066:.079)
  const contentHeight=mark==='none'?h:h-markHeight-2*gap
  const scale=Math.min(w/region.width,contentHeight/region.height)
  ctx.beginPath();ctx.rect(margin,margin,w,h);ctx.clip()
  let pixels:Pixels|undefined
  if(bg){
    if(bg.kind==='image'){
      const blob=await store.image(bg.picture.id)
      if(!blob)throw Error('Missing background')
      const bitmap=await createImageBitmap(blob)
      const scale=Math.max(w/bitmap.width,h/bitmap.height)
      ctx.drawImage(bitmap,(width-bitmap.width*scale)/2,(height-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale)
      pixels=imageSample(bitmap)
      bitmap.close()
    }else{
      if(bg.kind==='gradient'){
        const dx=w*h*h/(w*w+h*h),dy=h*w*w/(w*w+h*h)
        const gradient=ctx.createLinearGradient(width/2-dx,height/2-dy,width/2+dx,height/2+dy)
        gradient.addColorStop(0,bg.color)
        gradient.addColorStop(1,bg.end)
        ctx.fillStyle=gradient
      }else ctx.fillStyle=bg.color
      ctx.fillRect(margin,margin,w,h)
    }
  }
  if(mark!=='none'){
    await drawSignature(ctx,mark,width-margin-gap,height-margin-gap,markHeight)
    // Keep the original frame crop when scaling the composition above the footer.
    const rw=region.width*scale,rh=region.height*scale
    ctx.beginPath()
    ctx.rect((width-rw)/2,margin+(contentHeight-rh)/2,rw,rh)
    ctx.clip()
  }
  ctx.translate(width/2,margin+contentHeight/2);ctx.scale(scale,scale)
  ctx.translate(-region.x-region.width/2,-region.y-region.height/2)
  for(const {item,goal,box:b,category} of cards){
    ctx.save()
    ctx.translate(b.x+b.width/2,b.y+b.height/2);ctx.rotate(b.angle*Math.PI/180)
    ctx.translate(-b.width/2,-b.height/2)
    ctx.beginPath();ctx.roundRect(0,0,b.width,b.height,16)
    const x=.5+(b.x+b.width/2-region.x-region.width/2)*scale/w
    const y=contentHeight/(2*h)+(b.y+b.height/2-region.y-region.height/2)*scale/h
    const automatic=cardInk(item,backdropColor(bg,x,y,w/h,pixels)??background)
    if(!transparentCard(item)){
      ctx.fillStyle=item.paper||(item.kind==='quote'?'#dcefe9':'#ffffff');ctx.fill()
      ctx.strokeStyle='#c9d8d6';ctx.stroke()
    }
    ctx.clip()
    if(item.kind==='note'){ctx.fillStyle='#136e67';ctx.fillRect(0,0,b.width,6)}
    const lines:{text:string,font:string,color:string,height:number}[]=[]
    function add(value:string|undefined,font:string,color:string,lineHeight:number){
      if(!value)return
      color=automatic||color
      if(item.size){
        const small=lineHeight<=20
        const size=small?Math.round(item.size*.83):item.size
        const bold=item.bold||font.startsWith('bold')
        font=((item.italic??item.kind==='quote')?'italic ':'')+(bold?'bold ':'')+size+'px "'+(item.font??(item.kind==='quote'?'Georgia':'Segoe UI'))+'"'
        lineHeight=size*1.35
      }
      ctx.font=font
      for(const paragraph of value.split('\n')){
        let line=''
        for(const word of paragraph.split(/(\s+)/)){
          if(line&&ctx.measureText(line+word).width>b.width-32){
            lines.push({text:line,font,color,height:lineHeight});line=''
          }
          if(ctx.measureText(word).width>b.width-32){
            for(const letter of word){
              if(line&&ctx.measureText(line+letter).width>b.width-32){
                lines.push({text:line,font,color,height:lineHeight});line=''
              }
              line+=letter
            }
          }else line+=word
        }
        lines.push({text:line,font,color,height:lineHeight})
      }
    }
    const ink='#18212f',accent='#136e67'
    add(category,'13px Segoe UI',accent,18)
    add(item.title,'bold 17px Segoe UI',ink,24)
    if(goal){
      const p=progress(goal,localDay())
      const amount=p.measurement?[p.measurement.current??'–',p.measurement.op,goal.target,goal.unit].join(' '):
        p.weekly?p.weekly.successful+' / '+p.weekly.closed:p.total+' / '+goal.target
      add(goal.title+(results?' · '+t(p.status)+' · '+amount:''),'bold 16px Segoe UI',accent,22)
    }
    const quote=item.kind==='quote'
    const size=item.size??(quote?22:16)
    const font=((item.italic??quote)?'italic ':'')+(item.bold?'bold ':'')+size+'px "'+(item.font||(quote?'Georgia':'Segoe UI'))+'"'
    add(displayBody(item),font,ink,size*1.35)
    add(item.description,'14px Segoe UI','#475569',20)
    const total=lines.reduce((n,l)=>n+l.height,0)
    let top=Math.max(12,(b.height-total)/2)
    const pic=item.picture??(item.kind==='goalCard'?goal?.cover:undefined)
    if(pic){
      const blob=await store.image(pic.id)
      if(!blob)throw Error('Missing image')
      const bitmap=await createImageBitmap(blob)
      const pad=total?12:0
      const iw=b.width-2*pad,ih=total?Math.max(b.height*.26,b.height-total-36):b.height
      const factor=Math.max(iw/bitmap.width,ih/bitmap.height)
      const sw=iw/factor,sh=ih/factor
      ctx.drawImage(bitmap,(bitmap.width-sw)/2,(bitmap.height-sh)/2,sw,sh,pad,pad,iw,ih)
      bitmap.close()
      top=ih+24
    }
    if(bg?.kind==='image'&&transparentCard(item)&&!item.ink){
      ctx.shadowColor=automatic==='#ffffff'?'#000a':'#fffa';ctx.shadowBlur=3*scale
    }
    ctx.textBaseline='top';ctx.textAlign=item.align??(quote?'center':'left')
    for(const line of lines){
      ctx.font=line.font;ctx.fillStyle=line.color
      ctx.fillText(line.text,ctx.textAlign==='center'?b.width/2:ctx.textAlign==='right'?b.width-16:16,top,b.width-32)
      top+=line.height
    }
    ctx.restore()
  }
  return canvas
}

// A single-page PDF with one JPEG image. Stream lengths and xref offsets are byte counts.
export function pdf(jpeg:Blob,width:number,height:number,a4:boolean){
  const landscape=width>height
  const w=a4?(landscape?297:210)*72/25.4:width*.75
  const h=a4?(landscape?210:297)*72/25.4:height*.75
  const parts:BlobPart[]=['%PDF-1.4\n']
  const offsets:number[]=[]
  let length=9
  function append(value:string|Blob){
    parts.push(value)
    length+=typeof value==='string'?value.length:value.size
  }
  function object(content:string,stream?:Blob){
    offsets.push(length)
    append(offsets.length+' 0 obj\n<< '+content+' >>\n')
    if(stream){append('stream\n');append(stream);append('\nendstream\n')}
    append('endobj\n')
  }
  object('/Type /Catalog /Pages 2 0 R')
  object('/Type /Pages /Kids [3 0 R] /Count 1')
  object('/Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Board 4 0 R >> >> /Contents 5 0 R')
  object('/Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size,jpeg)
  const draw=new Blob(['q '+w+' 0 0 '+h+' 0 0 cm /Board Do Q'])
  object('/Length '+draw.size,draw)
  const start=length
  append('xref\n0 6\n0000000000 65535 f \n')
  for(const offset of offsets)append(String(offset).padStart(10,'0')+' 00000 n \n')
  append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
  return new Blob(parts,{type:'application/pdf'})
}
