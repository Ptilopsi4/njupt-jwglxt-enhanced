const omit='.modal,[role=dialog],.ui-dialog,.ny-filter-title,.ny-sheet-bar,.ny-choice-host,[data-ny-selected],#njupt-miuix'
const normalized=n=>(n?.textContent||'').replace(/\s+/g,'')
const caption=n=>String(n?.value||normalized(n)||n?.title||'').replace(/\s+/g,'')
const onlyToggle=/^(?:展开|收起|展开筛选|收起筛选|展开更多筛选|隐藏更多筛选|展开条件|收起条件)$/
const ignored='script,style,template,input[type=hidden]'
const options='a,button,[onclick],[role=button],input:not([type=hidden]),select'
function nativeExpander(root){
  const matches=[]
  let box=root
  for(let i=0;box&&box!==document.body&&i<4;box=box.parentElement,i++){
    for(const el of box.querySelectorAll('a,button,span,input[type=button],div,li,[role=button],[onclick]')){
      if(!onlyToggle.test(caption(el))||el.closest(omit+',.ui-jqgrid,.nav-tabs,[data-ny-filter-row]'))continue
      if(el.querySelector('table,.form-group,[data-ny-filter-row]'))continue
      const actual=el.closest('a,button,[role=button],input,[onclick]')||el
      if(actual===root||actual.contains(root)||actual.closest(omit)||!onlyToggle.test(caption(actual)))continue
      if(actual.closest('td,th')&&!root.contains(actual))continue
      matches.push(actual)
    }
    if(matches.length)break
  }
  return matches.find(el=>el.matches('button,a,input,[onclick],[role=button]'))||matches.at(-1)
}
function tagExpander(node,root){
  if(!node)return
  let shell=node
  for(let i=0;i<3;i++){
    const p=shell.parentElement
    if(!p||p===root||p.contains(root)||p.matches('body,form,table,tbody')||
      p.querySelector('[data-ny-filter-row],input:not([type=hidden])')||!onlyToggle.test(normalized(p)))break
    shell=p
  }
  shell.dataset.nySchoolToggle=''
}
export function bindExpansion(){
  let last,asked=false,ready=false,priorState=false
  function request(node,desired){
    if(!node?.isConnected||node.matches('[disabled],.disabled,[aria-disabled=true]'))return
    const expanded=node.getAttribute('aria-expanded')
    const isOpen=expanded===null?/收起|隐藏/.test(caption(node)):expanded==='true'
    if(isOpen===desired)return
    node.click()
  }
  function bind(root,expanded){
    const node=nativeExpander(root)
    if(node){
      tagExpander(node,root)
      if(!ready&&(/收起|隐藏/.test(caption(node))||node.getAttribute('aria-expanded')==='true'))expanded.value=true
      if(node!==last&&expanded.value&&priorState&&!asked){
        asked=true
        request(node,true)
      }
    }
    last=node
    priorState=expanded.value
    ready=true
    return !!node
  }
  function toggle(root,expanded){
    const next=!expanded.value
    expanded.value=next
    priorState=next
    asked=false
    root.dataset.nyExpanded=String(next)
    const node=nativeExpander(root)||last
    // One activation per user gesture. The school may inject the missing
    // fields asynchronously, so do not click again on every DOM mutation.
    request(node,next)
  }
  return {bind,toggle}
}

export function normalizeFilters(root,rows,expanded){
  const marked=new Set()
  for(const [row,{key}] of rows){
    if(row.dataset.nyFilterRow==='more'){
      for(let p=row;p&&p!==root;p=p.parentElement){
        if(p!==row&&p.querySelector('[data-ny-filter-row=base]'))break
        if(!p.matches('script,style,.modal,template')&&!p.closest('.tab-pane:not(.active),[inert]')){
          marked.add(p)
          p.dataset.nyMoreZone=''
        }
      }
    }
    if(row.dataset.nyFilterRow==='summary'){
      const tags=[...row.querySelectorAll('a,button,li,dd,span,div,[onclick]')].filter(n=>{
        if(n.closest('[data-ny-filter-name]')||n.matches('[data-ny-filter-row]'))return false
        const s=normalized(n)
        return s.length>1&&s.length<70&&(/[：:]/.test(s)||n.matches('li,dd')&&n.querySelector('[onclick],a,button,i'))
      })
      const chips=tags.filter(el=>!tags.some(n=>n!==el&&el.contains(n)))
      for(const tag of chips){
        const holder=tag.closest('li,dd,a,button,[onclick]')||tag
        const item=row.contains(holder)&&!holder.contains(row)&&holder.querySelectorAll('li').length<2?holder:tag
        item.dataset.nyChosenChip=''
        for(const n of item.querySelectorAll('.close,.del,.remove,.clear,.delete,i,a,button,em,b,[onclick]')){
          if(/^(?:x|×|清除|删除|移除)?$/i.test(caption(n)))n.dataset.nyChipClose=''
        }
        for(let p=item.parentElement;p&&p!==row;p=p.parentElement)p.dataset.nyChipsWrap=''
      }
      row.dataset.nyHasPicks=String(!!chips.length||!!row.querySelector('a,button,[onclick]'))
    }
  }
  for(const n of root.querySelectorAll('[data-ny-more-zone]'))if(!marked.has(n))delete n.dataset.nyMoreZone
  for(const el of root.querySelectorAll('[data-ny-filter-options]')){
    // Only release clipping on containers, never on individual hidden options.
    for(const child of el.querySelectorAll('div,ul,ol,dl,dd')){
      if(child.querySelector('[data-ny-option]')&&!child.closest('.dropdown-menu,.chosen-container,.select2-container'))child.dataset.nyOptionGroup=''
    }
  }
  return !!root.querySelector('[data-ny-filter-row=summary][data-ny-has-picks=true]')
}
export function queryLayout(root){
  const inputs=[...document.querySelectorAll('input[type=text],input[type=search],input[placeholder],input:not([type])')].filter(el=>
    !el.closest(omit+',.ui-jqgrid,table.right_table_head')&&/课程号|课程名|教学班名|教师姓名|课程代码|教师工号/.test(el.placeholder||el.title||''))
  for(const input of inputs){
    let line=input.parentElement
    const actions=n=>[...n.querySelectorAll('button,a,input[type=button],input[type=submit],.btn,[role=button]')].filter(b=>/^(查询|搜索|检索|重置|重置条件|清空条件)$/.test(caption(b)))
    for(let k=0;k<6&&line&&line!==document.body;k++,line=line.parentElement){
      if(line.contains(root)&&line!==root||line.querySelector('[data-ny-filter-row]'))break
      const buttons=actions(line)
      if(!buttons.length)continue
      if(buttons.length===1&&line.parentElement&&line.parentElement!==root&&!line.parentElement.querySelector('[data-ny-filter-row]')&&actions(line.parentElement).length>1)continue
      line.dataset.nyCourseQuery=''
      input.dataset.nyKeyword=''
      for(const n of [input,...buttons]){
        if(n!==input)n.dataset.nyQueryAction=/查询|搜索|检索/.test(caption(n))?'search':'reset'
        for(let p=n.parentElement;p&&p!==line;p=p.parentElement){
          if(!p.matches('td,tr,table,tbody'))p.dataset.nyQueryPart=''
        }
      }
      for(let p=line;p&&p!==root&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
        if(p.contains(root)||p.querySelector('[data-ny-filter-row],.right_table_head,.ui-jqgrid'))break
        p.dataset.nyQueryBox=''
        if(p.matches('[data-ny-available],form'))break
      }
      break
    }
  }
}
// This list is made of expandable panels. Preserve the originals and their
// delegated handlers. The optional prerequisite must not shift the course.
function schoolOfferings(){
  for(const title of document.querySelectorAll('.tjxk_list .kc_head .panel-title')){
    if(!title.querySelector('.kcmc'))continue
    title.dataset.nyCatalogRow=''
    const credit=title.querySelector('.l-kc-xf')
    if(credit&&!credit.childElementCount&&/^\s*[-–—]\s*[\d.]+\s*学分\s*$/.test(credit.textContent)){
      credit.textContent=credit.textContent.replace(/^\s*[-–—]\s*/,'')
    }
    for(const n of title.children){
      if(n.matches('.kcmc'))continue
      const s=normalized(n)
      if(/预修课|先修课/.test(s))n.dataset.nyCatalogPart='prerequisite'
      else if(/教学班/.test(s))n.dataset.nyCatalogPart='classes'
      else if(/状态/.test(s)){
        n.dataset.nyCatalogPart='status'
        n.dataset.nyEnrolled=String(/已选/.test(s))
      }
    }
  }
}

// Only advance the read-only "more" link after the previous batch actually
// grew. A stalled or failed request leaves that link usable by hand.
export function catalogLoading(){
  let timer=0,started=false,first=null,count=0,last='',requested=false
  function cancel(){clearTimeout(timer);timer=0}
  function eligible(n){
    return n?.isConnected&&n.getClientRects().length&&!n.matches('[disabled],.disabled,[aria-disabled=true]')&&!n.closest('.modal,[role=dialog],[data-ny-selected],.panel-body,[data-ny-filter-row]')
  }
  const visibleRows=()=>[...document.querySelectorAll('.tjxk_list .kc_head')].filter(n=>n.getClientRects().length)
  function update(){
    if(document.readyState!=='complete')return
    const scope=document.querySelector('.innerContainer')||document
    const rows=visibleRows()
    if(!rows.length){
      if(first){first=null;count=0;last='';cancel()}
      if(!started&&!requested&&/自主选课/.test(document.title)&&/请使用上方的查询工具/.test(scope.textContent)){
        const actions=[...scope.querySelectorAll('[data-ny-query-action=search]')].filter(eligible)
        if(actions.length===1){
          requested=true
          timer=setTimeout(()=>{
            timer=0
            if(!started&&eligible(actions[0])&&!visibleRows().length)actions[0].click()
          },650)
        }
      }
      return
    }
    started=true
    if(first!==rows[0]||rows.length<count){
      first=rows[0];count=0;last='';cancel()
    }
    if(timer||rows.length<=count)return
    const link=[...scope.querySelectorAll('a[onclick],button,[data-load-more]')].find(n=>
      /^(点此查看更多|点击加载更多|加载更多课程|查看更多课程)$/.test(normalized(n))&&eligible(n))
    if(!link)return
    const tail=normalized(rows.at(-1).querySelector('.kcmc'))
    if(tail&&tail===last)return
    link.dataset.nyCourseMore=''
    timer=setTimeout(()=>{
      timer=0
      const fresh=visibleRows()
      if(fresh[0]!==first||!eligible(link)||fresh.length!==rows.length){update();return}
      count=fresh.length
      last=tail
      link.click()
    },850)
  }
  document.addEventListener('click',e=>{
    if(e.target.closest?.('[data-ny-query-action],.nav-tabs a,[data-ny-course-more]')){
      started=true
      cancel()
      if(e.isTrusted&&e.target.closest('[data-ny-course-more]'))count=visibleRows().length
    }
  },true)
  window.addEventListener('load',update,{once:true})
  return update
}
export function decorateOfferings(){
  schoolOfferings()
  const tables=document.querySelectorAll('table.tab-bor-col-1,table.table,table[data-ny-layout],table.left_table')
  for(const table of tables){
    if(table.closest(omit+',.ui-jqgrid,[data-ny-filters],.ui-pg-table'))continue
    const first=table.tHead?.rows[0]||table.rows?.[0]
    const title=normalized(first)
    if(!/教学班|课程名称/.test(title)||!/教师|上课|操作|学分/.test(title))continue
    table.dataset.nyOffering=''
    for(const row of table.rows){
      if(row===first)continue
      for(const cell of row.cells){
        if(/^\d+\/\d+$/.test(normalized(cell)))cell.dataset.nyCapacity=''
      }
    }
  }
  for(const block of document.querySelectorAll('.panel-heading,.course-title,.panel-title,.title,.course-name,.kcmc,.head,.item-title,h3,h4,h5,li,div,p')){
    if(block.closest(omit+',tr,[data-ny-filters],.tjxk_list')||block.querySelector('table,form,.nav-tabs'))continue
    const s=normalized(block)
    if(s.length>230||!s.includes('学分')||!(/教学班个数|教学班数|状态[:：]|[（(][A-Za-z0-9]{5,}[）)]/.test(s)))continue
    if([...block.children].some(el=>/学分/.test(normalized(el))&&/教学班个数|状态[:：]/.test(normalized(el))))continue
    block.dataset.nyOfferingTitle=''
    const parent=block.parentElement
    if(parent&&parent!==document.body&&parent.querySelectorAll('table').length<=1&&!parent.querySelector('[data-ny-filter-row]'))parent.dataset.nyOfferingItem=''
  }
}
