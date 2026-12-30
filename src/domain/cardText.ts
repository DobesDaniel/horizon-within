import {clamp,displayBody,type VisionItem} from './vision'

export type TextMetricsForCard={
  measure:(text:string,font:string)=>number
  details:Record<string,{goal?:string,category?:string,image:boolean}>
}

export function fitCard(item:VisionItem,width:number,height:number,metrics:TextMetricsForCard,variation:number,grow:boolean,fit:boolean){
  const detail=metrics.details[item.id]
  const image=item.picture||detail?.image
  const lines=[detail?.category,item.title,detail?.goal,displayBody(item),item.description].filter((s):s is string=>!!s)
  if(!lines.length)return {height,size:item.size,overflow:false}
  const quote=item.kind==='quote'
  const family=item.font??(quote?'Georgia':'Segoe UI')
  const available=Math.max(100,width-40)
  function needed(size:number){
    const font=((item.italic??quote)?'italic ':'')+(item.bold||detail?.goal||item.title?'bold ':'')+size+'px "'+family+'"'
    const measure=(s:string)=>metrics.measure(s,font)
    let rows=0
    for(const text of lines)for(const paragraph of text.split('\n')){
      rows++
      let line=''
      for(const token of paragraph.split(/(\s+)/)){
        if(measure(line+token)<=available){line+=token;continue}
        if(line.trim()){rows++;line=''}
        if(measure(token)<=available){line=token.trimStart();continue}
        for(const letter of token){
          if(measure(line+letter)>available){rows++;line=''}
          line+=letter
        }
      }
    }
    const content=46+rows*size*1.52+(lines.length-1)*7
    return Math.ceil(image?(content+30)/.7:content)
  }
  let size=item.size??(quote?24:item.kind==='freeText'?36:16)
  if(fit){
    let low=14,high=clamp(Math.round(Math.sqrt(width*height)*(.125+.045*variation)),18,52)
    while(low<high){
      const mid=Math.ceil((low+high)/2)
      if(needed(mid)<=height)low=mid
      else high=mid-1
    }
    size=low
  }
  const min=needed(size)
  const finalHeight=grow?Math.min(1600,Math.max(height,min)):height
  return {size:fit?size:item.size,height:finalHeight,overflow:min>finalHeight}
}
