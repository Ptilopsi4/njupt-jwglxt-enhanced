import {gradeFields,gradeOf,aggregate} from './grade.js'

// Both the grade and roster screens have a read-only jqGrid. Use the largest
// size offered by the school. No guessing an API limit or replaying requests.
const rowsOf=t=>[...t.rows].filter(r=>r.cells.length>1&&!r.matches('.jqgfirstrow,.jqgroup,.footrow,.ui-subgrid,[hidden]'))
const compact=n=>(n?.textContent||'').replace(/\s/g,'')
const mainGrid='.ui-jqgrid:not(.modal *,.ui-dialog *,[role=dialog] *)'
function pageNode(n){
  try{
    const w=typeof unsafeWindow==='undefined'?window:unsafeWindow
    if(n.id&&n.ownerDocument===document)return w.document.getElementById(n.id)||n
    return n.wrappedJSObject||n
  }catch{return n}
}
function pageSize(grid){
  return grid.querySelector('select.ui-pg-selbox,select[name=rows],select[name=pageSize]')
}
function setAllTerms(doc){
  for(const select of doc.querySelectorAll('select#xnm,select#xqm')){
    const all=[...select.options].find(o=>!o.disabled&&/^(全部|所有)(学年|学期)?$/.test(compact(o)))
    if(!all||all.selected)continue
    select.selectedIndex=all.index
    select.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}))
    try{
      const w=doc===document&&typeof unsafeWindow!=='undefined'?unsafeWindow:doc.defaultView
      w.jQuery?.(pageNode(select)).trigger('chosen:updated')
    }catch{}
  }
}
export function allTerms(doc){
  return [...doc.querySelectorAll('select#xnm,select#xqm,select#kcbjdm_cx,select#cjxnm,select#cjxqm')].every(el=>
    !el.value||/^(全部|所有)(学年|学期)?$/.test(compact(el.selectedOptions[0])))
}
export function completeness(table){
  const grid=table.closest('.ui-jqgrid')
  const count=rowsOf(table).length
  let total=0,pages=0
  try{
    const opts=pageNode(table).p
    total=Number(opts?.records)||0
    pages=Number(opts?.lastpage)||0
  }catch{}
  const label=compact(grid?.querySelector('.ui-paging-info')).replace(/[,，]/g,'')
  if(!total)total=Number(label.match(/共(?:计)?(\d+)(?:条|项|个)/)?.[1])||0
  const next=grid?.querySelector('[id^="next_"],[data-ny-page-button=next]')
  const multiple=total?count<total:pages>1||!!next&&!next.matches('.ui-state-disabled,.disabled,[disabled],[aria-disabled=true]')
  return {count,total,multiple}
}
function initialQuery(grid,initial){
  const doc=grid.ownerDocument
  const table=grid.querySelector('table.ui-jqgrid-btable')
  const select=pageSize(grid)
  if(!table||!select||select.disabled)return false
  const option=[...select.options].filter(o=>!o.disabled&&/^\d+$/.test(o.value)).sort((a,b)=>+b.value-+a.value)[0]
  if(!option||!+option.value)return false
  const native=pageNode(table)
  if(native.grid?.hDiv?.loading||native.grid?.loading)return false
  const button=doc.querySelector('button#search_go,input#search_go')
  const query=initial&&button&&!button.disabled&&/^(查询|搜索|检索)$/.test(compact(button)||button.value)
  const changed=select.value!==option.value
  if(query)setAllTerms(doc)
  select.value=option.value
  if(native.p){
    try{
      native.p.rowNum=+option.value
      native.p.page=1
    }catch{}
  }
  if(query)button.click()
  else if(changed)select.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}))
  return true
}
// Match completed courses only by course code, academic year and semester.
// A retake or a different term must never inherit an unrelated grade.
function keyOf(row,cols,byName=false){
  const cell=rx=>compact(row.cells[cols.find(c=>rx.test(c.name))?.index])
  const year=cell(/^学年$/).match(/\d{4}/)?.[0]
  const term=cell(/^学期$/).replace(/[第学期]/g,'')
  const code=cell(/^(课程代码|课程号)$/)
  if(!year||!term)return ''
  if(!byName&&code)return JSON.stringify([year,term,'code',code])
  if(!byName&&cols.some(c=>/^(课程代码|课程号)$/.test(c.name)))return ''
  const name=cell(/^(课程名称|课程名)$/)
  const credits=Number(cell(/^学分$/))
  return name&&credits>0?JSON.stringify([year,term,'name',name,credits]):''
}
function columns(header){
  return [...header.cells].map((n,index)=>({name:compact(n.querySelector('.ui-jqgrid-sortable')||n).replace(/排序$/,''),index}))
}
export function gradeHistory(rows,cols,fields){
  const scores=new Map(),excluded=new Set()
  for(const row of rows){
    const grade=gradeOf(row,fields)
    if(!grade.valid&&!grade.elective)continue
    for(const key of new Set([keyOf(row,cols),keyOf(row,cols,true)])){
      if(key&&grade.elective)excluded.add(key)
      if(key)scores.set(key,scores.has(key)?null:grade)
    }
  }
  return {scores,excluded}
}
export function excludedCourses(report,excluded){
  return new Set(report.rows.filter(row=>excluded?.has(keyOf(row,report.cols))))
}
export function profileTab(element){
  if(element?.closest('#content_xsxxgl_xscjxx,#ckCjTabGrid'))return 'grade'
  if(element?.closest('#content_xsxxgl_xsxkxx,#ckXkTabGrid'))return 'roster'
  return ''
}
export function activeProfileTab(){
  for(const el of document.querySelectorAll('#content_xsxxgl_xscjxx,#content_xsxxgl_xsxkxx')){
    if(el.matches('.active')&&el.getClientRects().length)return profileTab(el)
  }
  return ''
}
export function shadeRoster(scores){
  for(const grid of document.querySelectorAll(mainGrid)){
    const table=grid.querySelector('table.ui-jqgrid-btable')
    const header=grid.querySelector('.ui-jqgrid-labels,.ui-jqgrid-htable tr')
    if(!table||!header||!grid.getClientRects().length||profileTab(table)!=='roster')continue
    const cols=columns(header),fields=gradeFields(cols)
    for(const row of rowsOf(table)){
      const grade=fields.grade?gradeOf(row,fields):scores?.get(keyOf(row,cols))
      if(grade&&(grade.failed||grade.valid)){
        row.dataset.nyShaded=grade.failed?'failed':'passed'
        const fill=grade.percent+'%'
        if(row.style.getPropertyValue('--ny-fill')!==fill)row.style.setProperty('--ny-fill',fill)
      }else if(row.hasAttribute('data-ny-shaded')){
        delete row.dataset.nyShaded
        row.style.removeProperty('--ny-fill')
      }
    }
  }
}
export function installResultLoading(kind){
  const profile=kind==='profile'||!!document.querySelector('#content_xsxxgl_xscjxx,#content_xsxxgl_xsxkxx')||/xsgrxxwh_cxXsgrxx/i.test(location.pathname)
  if(!profile&&!['grade','roster','course'].includes(kind)&&!location.pathname.includes('/cjcx/'))return
  const seen=new WeakMap()
  let touched=false,timer=0,initialized=false
  const note=e=>{
    if(e.isTrusted&&e.target.closest?.('form,.chosen-container,.searchbox,.form-horizontal,#search_go'))touched=true
  }
  document.addEventListener('pointerdown',note,true)
  document.addEventListener('change',note,true)
  function update(){
    timer=0
    if(document.readyState!=='complete')return
    for(const grid of document.querySelectorAll(mainGrid)){
      const table=grid.querySelector('.ui-jqgrid-btable')
      const size=pageSize(grid)
      if(!table||!size||!grid.getClientRects().length)continue
      const tab=profileTab(table)
      if(profile&&!tab)continue
      const header=compact(grid.querySelector('.ui-jqgrid-htable'))
      if(!/课程名|课程代码|课程号/.test(header)||(tab||kind)==='grade'&&!/成绩|绩点/.test(header))continue
      const pager=size.closest('.ui-jqgrid-pager,.ui-jqgrid-toppager')||size.parentElement
      if(!seen.has(table)||tab&&seen.get(table)!==size){
        const start=!tab&&!initialized&&!touched&&kind!=='course'&&!rowsOf(table).length
        if(!initialQuery(grid,start))continue
        seen.set(table,size)
        initialized=true
      }
      size.dataset.nyAllSize=''
      if(size.previousElementSibling?.matches('.ny-choice-host'))size.previousElementSibling.dataset.nyAllSize=''
      const info=completeness(table)
      if(pager.matches('.ui-jqgrid-pager,.ui-jqgrid-toppager')&&!pager.querySelector('.navtable button,.navtable [onclick],.ui-userdata button,.navtable .ui-pg-button')){
        pager.toggleAttribute('data-ny-all-loaded',!!info.count&&!info.multiple)
      }
    }
  }
  function schedule(){
    if(!timer)timer=setTimeout(update,160)
  }
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled','hidden']})
  window.addEventListener('load',schedule,{once:true})
  schedule()
}

// Follow only the official student grade query exposed in this session's
// menu. Read the menu attributes as text without executing its onclick code.
function gradeRoute(doc){
  for(const link of doc.querySelectorAll('.navbar-nav a,#cdNav a')){
    if(!/^(学生|个人)?成绩查询$/.test(compact(link)))continue
    const match=link.getAttribute('onclick')?.match(/clickMenu\(\s*['"](N\d+)['"]\s*,\s*['"](\/cjcx\/cjcx_cxDgXscj\.html)['"]/i)
    const raw=match?.[2]||link.dataset.url||link.getAttribute('href')
    if(!raw)continue
    let url
    try{url=new URL(raw,location.origin)}catch{continue}
    if(url.origin!==location.origin||!/^\/cjcx\/cjcx_cxDgXscj\.html$/i.test(url.pathname))continue
    if(match)url.searchParams.set('gnmkdm',match[1])
    url.searchParams.set('layout','default')
    return url.href
  }
}
async function gradeSource(){
  for(const w of [window.parent,window.opener]){
    try{
      if(w&&w!==window){
        const url=gradeRoute(w.document)
        if(url)return url
      }
    }catch{}
  }
  const local=gradeRoute(document)
  if(local)return local
  const response=await fetch('/xtgl/index_initMenu.html',{credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!response.ok)return
  return gradeRoute(new DOMParser().parseFromString(await response.text(),'text/html'))
}
export async function readAllGrades(){
  const url=await gradeSource()
  if(!url)throw Error('grade menu unavailable')
  const frame=document.createElement('iframe')
  frame.name='ny-gpa-source'
  frame.title='读取全部学期成绩'
  frame.inert=true
  frame.tabIndex=-1
  frame.setAttribute('aria-hidden','true')
  frame.style.cssText='position:fixed!important;top:0!important;left:-2000px!important;width:1200px!important;height:760px!important;visibility:hidden!important;pointer-events:none!important;border:0!important'
  frame.src=url
  document.body.appendChild(frame)
  try{
    // Use the school's own query and wait for the page count to agree with
    // the rows. A timed-out, incomplete or unauthenticated grid is not a GPA.
    const limit=Date.now()+22000
    let sent=false
    while(Date.now()<limit){
      await new Promise(resolve=>setTimeout(resolve,250))
      const doc=frame.contentDocument
      if(!doc||doc.querySelector('input[type=password]'))break
      if(doc.readyState!=='complete')continue
      const grid=doc.querySelector(mainGrid)
      const body=grid?.querySelector('.ui-jqgrid-btable')
      const header=grid?.querySelector('.ui-jqgrid-labels,.ui-jqgrid-htable tr')
      if(!body||!header||!doc.querySelector('#search_go'))continue
      const cols=columns(header),fields=gradeFields(cols)
      if(!fields.grade||!fields.credit||(!fields.point&&!fields.weighted))break
      if(!sent){sent=initialQuery(grid,true);continue}
      if(!allTerms(doc)||pageNode(body).grid?.loading)continue
      const info=completeness(body)
      if(info.count&&!info.multiple){
        const rows=rowsOf(body)
        return {...aggregate(rows,fields),...gradeHistory(rows,cols,fields)}
      }
    }
    throw Error('grade data unavailable')
  }finally{frame.remove()}
}
