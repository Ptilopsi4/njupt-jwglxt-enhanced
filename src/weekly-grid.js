// The dated page nests a separate display table inside every .lesson.
// Read the school's structured fields first and never infer a week from
// a semester code or the index of the selected option.
const dayMs=86400000
const clean=s=>String(s||'').replace(/\s+/g,' ').trim()
function dateNumber(s){
  const stamp=Date.parse(s.replace(/[./]/g,'-')+'T00:00:00Z')
  return Number.isFinite(stamp)?stamp/dayMs:null
}
export function weekRanges(doc){
  const options=doc.querySelector('select#zs,select[name=zs]')?.options||[]
  const rows=[]
  for(const option of options){
    const s=clean(option.textContent).normalize('NFKC')
    const number=Number(s.match(/^第?\s*(\d{1,2})/)?.[1]||option.value)
    const dates=s.match(/\d{4}[-./]\d{2}[-./]\d{2}/g)
    if(!number||number>53||dates?.length!==2)continue
    const start=dateNumber(dates[0]),end=dateNumber(dates[1])
    if(start===null||end===null||end<start||end-start>6)continue
    rows.push({number,start,end,option})
  }
  return rows
}
export function weeklyGrid(table){
  const doc=table.ownerDocument
  const selector=doc.querySelector('select#zs,select[name=zs]')
  if(!table.matches('table#myTab')||(!selector&&!table.querySelector('.lesson[data-kcmc]')))return null
  const range=weekRanges(doc).find(x=>x.option.selected)
  const semester=doc.querySelector('input[name=radio1]:checked')?.value==='2'
  const headers=new Map(),events=[]
  if(range&&!semester){
    for(let day=range.start;day<=range.end;day++){
      const date=new Date(day*dayMs)
      headers.set((date.getUTCDay()+6)%7,(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日')
    }
  }
  const count=Math.max(12,table.rows.length-1)
  for(const node of table.querySelectorAll('.lesson')){
    const cell=node.closest('td')
    const slot=cell?.id?.match(/td_(\d+)-(\d+)/)
    const data=node.dataset
    const d=Number(data.xqj||slot?.[1])-1
    const periods=(data.jcor||'').match(/\d+/g)?.map(Number)||[]
    const from=periods[0]||Number(slot?.[2])||cell?.parentElement?.rowIndex
    const to=periods.at(-1)||from+Math.max(1,cell?.rowSpan||1)-1
    if(!Number.isInteger(d)||d<0||d>6||!from||from>24||to<from||to>24)continue
    const parts=[...node.querySelectorAll('p.weui-grid__label')].map(n=>clean(n.textContent))
    const title=clean(data.kcmc||parts[0])
    if(!title)continue
    const room=clean(data.cdmc||parts[2]),teacher=clean(data.jsxm||parts[3])
    const weeks=clean(data.zcd||parts.at(4))
    const lines=[title,parts[1],room,teacher,weeks].filter(Boolean)
    const links=[...node.querySelectorAll('a,button,[onclick]')]
    if(!links.length)links.push(node)
    events.push({d,from,to,title,room,teacher,weeks,lines,full:lines.join(' · '),cell,links})
  }
  return {table,events,headers,periods:new Map(),notes:[],other:[],count:Math.max(count,...events.map(e=>e.to)),
    days:[0,1,2,3,4,5,6],datedGrid:true,selectedWeek:semester?0:range?.number||0}
}

export function weeklyURL(items){
  const row=items.find(x=>/学生课表查询.*周次|按周次.*课表/.test(x.title))
  if(!row)return null
  const el=row.node
  const match=el.getAttribute('onclick')?.match(/clickMenu\(\s*['"](N\d+)['"]\s*,\s*['"](\/kbcx\/xskbcxZccx_cxXskbcxIndex\.html)['"]/i)
  const raw=match?.[2]||el.dataset.url||el.dataset.href||el.getAttribute('href')
  if(!raw)return null
  try{
    const url=new URL(raw,location.origin)
    if(url.origin!==location.origin||!/^\/kbcx\/xskbcxZccx_cxXskbcxIndex\.html$/i.test(url.pathname))return null
    if(match)url.searchParams.set('gnmkdm',match[1])
    url.searchParams.set('layout','default')
    return url.href
  }catch{return null}
}
function choose(option){
  const select=option.closest('select')
  select.selectedIndex=option.index
  select.dispatchEvent(new select.ownerDocument.defaultView.Event('change',{bubbles:true}))
}
export async function readDatedWeek(root,url,today,manual,signal){
  const frame=document.createElement('iframe')
  frame.name='ny-week-source'
  frame.title='读取学校教学周'
  frame.inert=true
  frame.setAttribute('aria-hidden','true')
  frame.style.cssText='position:fixed;top:0;left:-2000px;width:1200px;height:900px;border:0;visibility:hidden;pointer-events:none'
  const limit=Date.now()+18000
  const wait=async(fn,timeout=4500)=>{
    const end=Math.min(limit,Date.now()+timeout)
    while(!signal.aborted&&Date.now()<end){
      const value=fn()
      if(value)return value
      await new Promise(resolve=>setTimeout(resolve,120))
    }
    return null
  }
  try{
    frame.src=url
    root.appendChild(frame)
    const doc=await wait(()=>{
      const doc=frame.contentDocument
      return doc?.readyState==='complete'&&weekRanges(doc).length?doc:null
    },9000)
    if(!doc)return null
    const term=doc.querySelector('select#xqm')
    const year=doc.querySelector('select#xnm')
    const date=new Date(today*dayMs)
    const academicYear=date.getUTCFullYear()-(date.getUTCMonth()<7?1:0)
    const filterYear=[...year?.options||[]].find(o=>Number(o.value)===academicYear)
    if(filterYear&&!filterYear.selected){
      const prev=doc.querySelector('#zs')?.options[0]
      choose(filterYear)
      await wait(()=>weekRanges(doc).length&&doc.querySelector('#zs')?.options[0]!==prev,2200)
    }
    const find=()=>weekRanges(doc).find(x=>x.start<=today&&today<=x.end)
    let target=find()
    // The portal can default to the NEXT semester. Only request other
    // published ranges for this academic year until today's date matches.
    for(const opt of [...term?.options||[]].filter(o=>!o.selected&&!o.disabled&&o.value)){
      if(target||signal.aborted)break
      const previous=doc.querySelector('#zs')?.options[0]
      choose(opt)
      await wait(()=>weekRanges(doc).length&&doc.querySelector('#zs')?.options[0]!==previous,2400)
      target=find()
    }
    if(!target||signal.aborted)return null
    if(manual!==null)target=weekRanges(doc).find(x=>x.number===manual)
    if(!target)return null
    if(!target.option.selected)choose(target.option)
    const button=doc.querySelector('button#to-search')
    if(button&&!button.disabled&&clean(button.textContent).replace(/\s/g,'')==='查询')button.click()
    const validTable=()=>{
      const table=doc.querySelector('table#myTab')
      if(!table||!target.option.selected||table.rows.length<2)return null
      if(table.closest('[hidden],.hidden,.hide')||!table.getClientRects().length)return null
      return table
    }
    if(!await wait(validTable,5000))return null
    await new Promise(resolve=>setTimeout(resolve,360))
    const table=validTable()
    if(!table||signal.aborted)return null
    const data=weeklyGrid(table)
    if(!data||data.selectedWeek!==target.number)return null
    data.events=data.events.map(({cell,links,...e})=>({...e,links:[]}))
    data.table=null
    return {week:target.number,data}
  }finally{frame.remove()}
}
