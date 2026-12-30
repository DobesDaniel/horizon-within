import {branding} from '../config/branding'
import {derivedBackground} from '../domain/boardColors'
import {localDay,type Goal,type Scope} from '../domain/goals'
import type {Challenge} from '../domain/challenges'
import {emptyBoard,place,type Board,type VisionItem} from '../domain/vision'

const titles=[
 ['Read 24 books','Přečíst 24 knih'],['Visit Japan','Navštívit Japonsko'],['Run 10 km','Uběhnout 10 km'],
 ['Morning walks','Ranní procházky'],['Learn Spanish','Naučit se španělsky'],['Build a bookshelf','Postavit knihovnu'],
 ['Plant a tree','Zasadit strom'],['Finish a sketchbook','Dokončit skicák'],['Explore Asia','Procestovat Asii'],
 ['Write a novel','Napsat román'],['Run a marathon','Uběhnout maraton'],['A garden of my own','Vlastní zahrada'],
 ['Evening reading','Večerní čtení'],['No sweets','Bez sladkostí'],['Swim three times a week','Plavat třikrát týdně'],
 ['Daily steps','Denní kroky'],['Cycling distance','Kilometry na kole'],['Bedtime','Čas spánku'],
 ['Photo a day','Fotka denně'],['Learn to cook','Naučit se vařit'],['Stretching','Protahování'],['Morning pages','Ranní psaní'],
 ['Weekend hike','Víkendová túra'],['Start a podcast','Začít podcast'],['Make pottery','Tvořit keramiku'],
 ['Leave space for curiosity.','Nech prostor zvědavosti.'],['A quiet place to read','Klidné místo na čtení'],
 ['Beyond the hills','Za kopci'],['One page at a time.','Stránku po stránce.'],['By the sea','U moře'],
]
function landscape(ocean:boolean){
  const canvas=document.createElement('canvas')
  canvas.width=720;canvas.height=480
  const c=canvas.getContext('2d')!
  const sky=c.createLinearGradient(0,0,0,400)
  sky.addColorStop(0,ocean?'#6ca3c6':'#f3ad80');sky.addColorStop(1,'#fff6d8')
  c.fillStyle=sky;c.fillRect(0,0,720,480)
  c.fillStyle='#ffefb5';c.beginPath();c.arc(ocean?220:510,192,75,0,Math.PI*2);c.fill()
  const tones=ocean?['#629cb1','#367994','#164960']:['#c38985','#815673','#433659']
  tones.forEach((tone,n)=>{
    c.fillStyle=tone;c.beginPath();c.moveTo(0,480)
    for(let x=0;x<=720;x++)c.lineTo(x,265+70*n+Math.sin(x/90+n*2)*(ocean?10:60)+Math.cos(x/27+n)*7)
    c.lineTo(720,480);c.fill()
  })
  const raw=atob(canvas.toDataURL().split(',')[1])
  return new Blob([Uint8Array.from(raw,v=>v.charCodeAt(0))],{type:'image/png'})
}

// The long-term board uses the upper half of the same editorial grid.
const [deep,,gold,mist,mint]=branding.palette
const tiles:[column:number,row:number,columns:number,rows:number,paper?:string][]=[
  [0,0,2,2], [2,0,2,1,deep], [4,0,1,1,gold],
  [2,1,1,1,mint], [3,1,1,1,mist], [4,1,1,1,'#fff3cc'],
  [0,2,1,1,mist], [1,2,1,1,'#ffffff'], [2,2,1,1,deep],
  [3,2,2,2], [0,3,2,1], [2,3,1,1,gold],
]

export function samples(goals:Map<string,Goal>,daily:Map<string,Challenge>,boards:Map<Scope,Board>,images:Map<string,Blob>){
  const now=new Date(),year=now.getFullYear()
  const day=(offset:number)=>localDay(new Date(year,now.getMonth(),now.getDate()+offset))
  const base={revision:1,category:'book',description:'',motivation:'',target:1}
  for(let i=0;i<12;i++){
    const id='goal-'+i
    const g:Goal={...base,id,title:titles[i][0],type:'completion',state:'active',priority:i<3?'high':'',
      scope:i<8?year:'longTerm',entries:[],deadline:i===1?day(21):''}
    if(i===1)Object.assign(g,{category:'plane',longTermId:'goal-8'})
    if(i===0||i===2){
      Object.assign(g,i===0?{type:'count',target:24}:{type:'numeric',target:10,unit:'km',comparison:'>=',category:'heart',longTermId:'goal-10'})
      g.entries=Array.from({length:6},(_,n)=>({date:day(-1-n*6),id:'e'+n,note:'',amount:i?8-n:1}))
    }
    if(i===6)g.entries=[{date:day(-3),id:'e',note:'',amount:1}]
    goals.set(id,g)
  }
  for(const offset of [-1,1]){
    const id='goal-year-'+offset
    const scope=year+offset
    goals.set(id,{...base,id,scope,title:titles[offset<0?5:7][0],type:'completion',state:'active',priority:'medium',
      deadline:scope+'-09-10',entries:offset<0?[{date:scope+'-09-01',amount:1,id:'done',note:''}]:[]})
  }
  for(let i=0;i<13;i++){
    const id='challenge-'+i
    const type:Challenge['type']=(['dailyCompletion','avoidance','frequency','dailyNumeric','cumulative','threshold'] as const)[i]??'dailyCompletion'
    const c:Challenge={...base,id,title:titles[i+12][0],type,percent:100,cancelled:false,unit:'',logs:[],
      start:i>=10?'':day(i<6?-31-i:i<8?i: -60),end:i>=10?'':day(i<8?14+i:-31)}
    if(i===0)c.goalId='goal-0'
    if(i===2)Object.assign(c,{weekStart:1,target:3})
    if(i===3)c.target=8000
    if(i===4)Object.assign(c,{unit:'km',target:200})
    if(i===5)Object.assign(c,{readingType:'time',comparison:'<=',target:1380})
    if(i<6||i===8)for(let n=1;n<=30;n+=i===2?2:1){
      if(i>0&&i<6&&(n+i)%11===0)continue
      c.logs.push({date:day(i===8?-30-n:-n),note:'',...(i===2||i===4?{id:'log'+n}:{}),
        value:i===3?7500+n*80:i===4?3:i===5?1370:true})
    }
    daily.set(id,c)
  }
  for(const scope of [year,'longTerm'] as const){
    let board=emptyBoard(scope)
    board.revision=1
    board.background=derivedBackground(branding.palette,'blend')
    for(let i=0;i<(scope===year?12:6);i++){
      const id='card-'+i
      const item:VisionItem={id,kind:'goalCard',category:'',body:'',title:'',alt:'',description:'',goalId:'goal-'+(scope===year?i%8:8+i%4)}
      if(i===0||i===9){
        const blob=landscape(i===9),key=scope+'-'+i
        images.set(key,blob)
        Object.assign(item,{kind:'image',alt:titles[i===0?27:29][0],goalId:'',picture:{id:key,mime:blob.type,bytes:blob.size,width:720,height:480}})
      }else if([1,5,10].includes(i))Object.assign(item,{kind:i===5?'note':i===10?'freeText':'quote',body:titles[i===1?25:i===5?26:28][0],goalId:''})
      const [column,row,columns,rows,paper]=tiles[i]
      if(paper)item.paper=paper
      if(item.kind!=='image'){
        item.align='center'
        item.size=24
        if(item.kind==='quote'||item.kind==='freeText'||item.kind==='note'){
          item.font='Georgia'
          item.italic=true
          item.size=item.kind==='note'?24:36
        }
      }
      board.items.push(item)
      board=place(board,id,{x:column*306,y:row*204,width:columns*306-18,height:rows*204-18,angle:0})
    }
    boards.set(scope,board)
  }
  return (cs:boolean)=>{
    function translate(s:string){return titles.find(row=>row.includes(s))?.[cs?1:0]??s}
    for(const row of [...goals.values(),...daily.values()])if(row.id.startsWith('goal-')||row.id.startsWith('challenge-'))row.title=translate(row.title)
    for(const board of boards.values())for(const item of board.items)if(item.id.startsWith('card-')){
      item.body=translate(item.body);item.alt=translate(item.alt)
    }
  }
}
