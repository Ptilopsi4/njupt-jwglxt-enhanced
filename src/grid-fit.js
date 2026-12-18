import css from './grid-fit.css'
const grids='.ui-jqgrid'
const names={first:'首页',prev:'上一页',next:'下一页',last:'末页'}
const clean=el=>(el?.textContent||'').replace(/\s+/g,' ').trim()
const set=(el,key,value)=>{
  if(el&&(el.style.getPropertyValue(key)!==value||el.style.getPropertyPriority(key)!=='important'))el.style.setProperty(key,value,'important')
}
const pixels=n=>Math.max(0,Math.round(n))+'px'
const canvas=document.createElement('canvas').getContext('2d')
function width(text,bold=false){
  canvas.font=(bold?'600 ':'400 ')+'14px "MiSans","HarmonyOS Sans SC","Microsoft YaHei",system-ui,sans-serif'
  return Math.ceil(canvas.measureText(text).width)
}
function stylePager(pager){
  if(!pager.querySelector('.ui-pg-button,.ui-pg-input'))return
  pager.dataset.nyPager=''
  const center=pager.querySelector('[id$="_center"]')||pager.querySelector('.ui-pg-input')?.closest('table')
  if(center)center.dataset.nyPageCenter=''
  for(const node of pager.querySelectorAll('.ui-pg-button')){
    const match=node.id.match(/^(first|prev|next|last)(?:_|$)/i)||node.querySelector('span')?.className?.match(/(?:seek-|step-)(first|prev|next|last)(?:\s|$)/)
    if(!match)continue
    const action=match[1].toLowerCase()
    node.dataset.nyPageButton=action
    node.setAttribute('aria-label',names[action])
    node.title=names[action]
    const disabled=node.matches('.ui-state-disabled,.disabled,[disabled]')
    node.setAttribute('aria-disabled',String(disabled))
    if(!node.matches('button,a')){
      node.setAttribute('role','button')
      node.tabIndex=disabled?-1:0
    }
  }
  const input=pager.querySelector('input.ui-pg-input')
  if(input)input.setAttribute('aria-label','当前页码')
}
function bookTotals(grid){
  if(!/教材明细查询/.test(document.title)&&!location.pathname.includes('/jcmxcx/'))return
  const body=grid.querySelector('table.ui-jqgrid-btable')
  if(!body)return
  const rows=[...body.querySelectorAll('tr.jqgrow')].filter(r=>!r.matches('[hidden],.jqgfirstrow'))
  for(const row of rows){
    const total=[...row.cells].some(c=>/^合计[：:]?$/.test(clean(c)))
    row.toggleAttribute('data-ny-book-total',total)
  }
  const totals=rows.filter(r=>r.hasAttribute('data-ny-book-total'))
  const empty=rows.length===1&&totals.length===1&&[...totals[0].cells].every(c=>
    !c.querySelector('a,input,button')&&(!clean(c)||/^(?:合计[：:]?|[￥¥]?0+(?:\.0+)?|[-—]+)$/.test(clean(c))||c.style.display==='none'))
  grid.toggleAttribute('data-ny-no-books',empty)
}
function fit(grid){
  bookTotals(grid)
  for(const pager of grid.querySelectorAll('.ui-jqgrid-pager,.ui-jqgrid-toppager'))stylePager(pager)
  // The grid can arrive before the evaluation view marks its course cards.
  // Never write fixed pixel widths to that list, even on the first frame.
  if(grid.hasAttribute('data-ny-eval-grid')||grid.closest('.jxb-body')||
    (document.documentElement.dataset.nybiz==='evaluate'&&grid.querySelector('#tempGrid')))return
  const view=grid.querySelector('.ui-jqgrid-view')||grid
  const head=view.querySelector('.ui-jqgrid-htable')
  const body=view.querySelector('.ui-jqgrid-btable')
  const heading=head?.querySelector('.ui-jqgrid-labels')||head?.rows[0]
  if(!heading||!body||!body.getClientRects().length||!grid.clientWidth)return
  if(grid.querySelector('.frozen-div,.frozen-bdiv')||[...heading.cells].some(c=>c.colSpan>1))return
  const headers=[...heading.cells]
  const source=[...body.rows].filter(r=>r.cells.length===headers.length&&!r.matches('.jqgfirstrow,.jqgroup,.footrow,.ui-subgrid'))
  const first=body.querySelector('tr.jqgfirstrow')||source[0]
  const viewport=body.closest('.ui-jqgrid-bdiv')||view
  const hview=head.closest('.ui-jqgrid-hdiv')
  const available=viewport.clientWidth||grid.clientWidth
  if(available<80)return
  let total=0,weight=0
  const geometry=headers.map((th,i)=>{
    if(getComputedStyle(th).display==='none'||th.hidden)return null
    const checkbox=th.querySelector('input[type=checkbox]')||first?.cells[i]?.querySelector('input[type=checkbox]')||source[0]?.cells[i]?.querySelector('input[type=checkbox]')
    const label=clean(th.querySelector('.ui-jqgrid-sortable')||th)
    let size=checkbox?44:Math.max(64,width(label,true)+32)
    const flex=checkbox?0:/名称|地点|时间|教室|项目|课程/.test(label)?1.65:1
    if(!checkbox){
      for(const row of source.slice(0,120)){
        const cell=row.cells[i]
        if(cell.colSpan!==1)continue
        const extra=cell.querySelector('button,.btn,select,textarea')?52:cell.dataset.nyStatus?43:26
        size=Math.max(size,Math.min(360,width(clean(cell),cell.dataset.nyColumn==='title')+extra))
      }
      if(/学年/.test(label))size=Math.max(size,108)
    }
    total+=size;weight+=flex
    return {size,flex}
  })
  if(!total)return
  const extra=Math.max(0,available-total)
  let distributed=0,consumed=0
  const widths=geometry.map(c=>{
    if(!c)return 0
    consumed+=c.flex
    const next=Math.round(extra*consumed/(weight||1))
    const w=c.size+next-distributed
    distributed=next
    return w
  })
  const full=pixels(widths.reduce((sum,n)=>sum+n,0))
  const tables=[head,body,view.querySelector('.ui-jqgrid-ftable')].filter(Boolean)
  for(const table of tables){
    set(table,'width',full)
    set(table,'min-width',full)
    set(table,'max-width','none')
    set(table,'table-layout','fixed')
    const cols=table.querySelectorAll(':scope > colgroup > col')
    const target=table===head?heading:table===body?first:table.rows[0]
    widths.forEach((w,i)=>{
      if(!w)return
      for(const c of [target?.cells[i],cols[i]]){
        if(!c||c.colSpan>1)continue
        set(c,'width',pixels(w))
        set(c,'box-sizing','border-box')
      }
    })
  }
  if(hview&&viewport!==view){
    set(hview,'width',pixels(available))
    const box=hview.querySelector('.ui-jqgrid-hbox')
    if(box){set(box,'width',full);set(box,'padding-right','0px')}
    hview.scrollLeft=viewport.scrollLeft
  }
}
export function installGridFit(){
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  const pending=new Set(),observed=new WeakSet()
  let scheduled=false
  const schedule=grid=>{
    if(!grid||!grid.matches?.(grids))return
    pending.add(grid)
    if(scheduled)return
    scheduled=true
    requestAnimationFrame(()=>{
      scheduled=false
      for(const target of pending)if(target.isConnected)fit(target)
      pending.clear()
    })
  }
  const resize=new ResizeObserver(entries=>{for(const e of entries)schedule(e.target)})
  function discover(root){
    if(root.nodeType!==1)return
    const targets=root.matches(grids)?[root]:root.querySelectorAll(grids)
    for(const grid of targets){
      if(!observed.has(grid)){
        observed.add(grid)
        resize.observe(grid)
        grid.addEventListener('scroll',e=>{
          if(!e.target.matches('.ui-jqgrid-bdiv'))return
          const h=grid.querySelector('.ui-jqgrid-hdiv'),footer=grid.querySelector('.ui-jqgrid-sdiv')
          if(h)h.scrollLeft=e.target.scrollLeft
          if(footer)footer.scrollLeft=e.target.scrollLeft
        },true)
      }
      schedule(grid)
    }
  }
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      const target=change.target.nodeType===1?change.target:change.target.parentElement
      const grid=target?.closest(grids)
      if(grid)schedule(grid)
      else if(change.type==='attributes'&&target?.matches('.modal,.tab-pane,[role=dialog],.collapse'))discover(target)
      for(const n of change.addedNodes)if(n.nodeType===1&&!n.matches('td,th,tr,span,option'))discover(n)
    }
  })
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden','style']})
  document.addEventListener('keydown',e=>{
    const page=e.target.closest?.('[data-ny-page-button]')
    if(!page||page.matches('button,a')||!['Enter',' '].includes(e.key))return
    e.preventDefault()
    if(!page.matches('[aria-disabled=true]'))page.click()
  })
  discover(document.body)
  document.fonts?.ready.then(()=>discover(document.body))
}
