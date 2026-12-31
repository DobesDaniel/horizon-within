import type {Box} from './vision'

export const boardInset=.05
export const selectionInset=.08

export function boxBounds(boxes:Box[]) {
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity
  for(const b of boxes){
    const r=b.angle*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r))
    const dx=(b.width*c+b.height*s)/2,dy=(b.height*c+b.width*s)/2
    const cx=b.x+b.width/2,cy=b.y+b.height/2
    x=Math.min(x,cx-dx);right=Math.max(right,cx+dx)
    y=Math.min(y,cy-dy);bottom=Math.max(bottom,cy+dy)
  }
  return {x,y,width:right-x,height:bottom-y}
}

export function fittedView(boxes:Box[],width:number,height:number,inset=boardInset){
  if(!boxes.length||width<=0||height<=0)return {x:0,y:0,z:1}
  const area=boxBounds(boxes)
  const fraction=1-2*inset
  const z=Math.min(1,width*fraction/area.width,height*fraction/area.height)
  return {x:width/2-z*(area.x+area.width/2),y:height/2-z*(area.y+area.height/2),z}
}
