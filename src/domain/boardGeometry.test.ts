import {expect,test} from 'vitest'
import {fittedView,selectionInset} from './boardGeometry'

test('M10.16 rotated cards fit the viewport with proportional margins',()=>{
  const boxes=[{x:100,y:-70,width:400,height:160,angle:90}]
  for(const inset of [.05,selectionInset]){
    const view=fittedView(boxes,500,200,inset)
    expect(view.y+view.z*(10-200)).toBeCloseTo(200*inset)
    expect(view.x+view.z*300).toBeCloseTo(250)
  }
  expect(fittedView([],500,200)).toEqual({x:0,y:0,z:1})
  expect(fittedView(boxes,900,900).z).toBe(1)
})
