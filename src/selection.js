import styles from './selection.css'

// Keep the school's original selection, validation and drop-course event handlers.
const chosenSelector=[
  '#right_div','#rightDiv','#rightdiv','#right_content','#yxkc','#yxkcDiv','#yxkc_list','#yxkclb','#selectedCourses',
  '.right_div','.right_div_new','.right-content','.right_content','.right_side','.right_box','.xk-right','.xk_right','.xkright','.yxkc','.selected-courses','.cart-panel','.right_panel','[data-selected-courses]'
].join(',')
function locate(){
  const headers=[...document.querySelectorAll('.right_table_head')]
  const candidates=[...document.querySelectorAll(chosenSelector)].filter(e=>!e.closest('.modal,.ui-dialog,table,template')&&!e.matches('input,button,select,textarea,span,a'))
  const valid=candidates.filter(el=>!el.querySelector('.left_div,.available-courses,[data-available-courses],#njupt-miuix'))
  const exact=valid.find(el=>headers.length&&headers.every(t=>el.contains(t)))||valid.find(el=>/已选|已修|预选结果|已选中|已选课程/.test(el.textContent))
  if(exact)return exact
  if(headers.length){
    let parent=headers[0].parentElement
    while(parent && parent!==document.body && !headers.every(t=>parent.contains(t)))parent=parent.parentElement
    for(let i=0;parent&&parent!==document.body&&i<5;i++,parent=parent.parentElement){
      if(parent.querySelector('.form-horizontal,.left_table,.xk_left,#left_div,.left_div'))break
      if(parent.matches('div,section,aside') && (/已选|选中课程|已修学分/.test(parent.textContent)||parent.matches(chosenSelector)))return parent
    }
  }
  for(const label of document.querySelectorAll('h2,h3,h4,h5,.title,.panel-heading,.right_title,.right_top')){
    if(!/^(我的)?已选(课程|教学班|列表|科目)/.test(label.textContent.trim()))continue
    const panel=label.closest('aside,.panel,.col-md-3,.col-md-4,.col-sm-4,.col-sm-3')||label.parentElement
    if(panel&&!panel.querySelector('.form-horizontal')&&panel!==document.body)return panel
  }
  return valid.find(n=>n.matches('.selected-courses,[data-selected-courses],#selectedCourses,.yxkc,#yxkc'))||null
}
export function installSelection(retake=false){
  const style=document.createElement('style')
  style.textContent=styles
  document.head.appendChild(style)
  const page=document.documentElement
  const mobile=matchMedia('(max-width: 1040px)')
  let area,bar,mask,handle,timer,origin,dragged=false
  let open=false
  const shells=new Set()
  function setOpen(next){
    open=next
    if(!area)return
    area.dataset.nyOpen=String(open)
    page.toggleAttribute('data-tray-open',mobile.matches&&open)
    const expanded=open||(!mobile.matches&&!retake)
    handle.setAttribute('aria-expanded',String(expanded))
    page.toggleAttribute('data-ny-retake-folded',retake&&!mobile.matches&&!open)
    mask.hidden=!mobile.matches||!open
    area.inert=!expanded
    if(open||retake)requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
  }
  // A parent left over from the sliding rail can still occupy the right edge
  // while only the inner list has moved to the bottom. Drop the parent's box,
  // without reparenting any course controls or losing delegated listeners.
  function updateShells(){
    const next=new Set()
    if(area?.isConnected){
      // The legacy scrollbar has several normal-flow boxes, including a
      // 740px-wide spacer. Only flatten ancestors of the live list. Its
      // nested tables, actions and any independent scroll areas stay intact.
      const nativeDrawer=area.closest('.outer_right')?.closest('.outer')
      for(let p=area.parentElement;p&&p!==document.body;p=p.parentElement){
        if(p.matches('form,main,[role=main],.modal,dialog,[role=dialog],.ny-sheet-bar')||
            p.querySelector('#njupt-miuix,[data-ny-available],.left_div,[data-ny-filters],.available-courses,.ny-sheet-bar'))break
        if(nativeDrawer?.contains(p)){
          next.add(p)
          continue
        }
        if(!mobile.matches)break
        const style=getComputedStyle(p)
        const drawer=/right|sidebar|slide|drawer|aside|xkxx|yxkc/i.test(p.id+' '+p.className)
        const anchored=/^(fixed|absolute|sticky)$/.test(style.position)
        const panel=drawer||anchored||style.transform!=='none'||style.contain!=='none'||
          style.filter!=='none'||style.perspective!=='none'||p.querySelector('[data-ny-legacy-handle],.right_side_btn,.right_toggle')
        if(panel||shells.has(p))next.add(p)
      }
    }
    for(const p of shells)if(!next.has(p))delete p.dataset.nyDrawerShell
    shells.clear()
    for(const p of next){
      shells.add(p)
      if(!p.hasAttribute('data-ny-drawer-shell'))p.dataset.nyDrawerShell=''
    }
  }
  function uninstall(){
    if(!area)return
    delete area.dataset.nySelected
    delete area.dataset.nyOpen
    area.inert=false
    bar.remove()
    mask.remove()
    page.removeAttribute('data-ny-selection')
    page.removeAttribute('data-tray-open')
    page.removeAttribute('data-ny-retake-folded')
    area=null
    updateShells()
  }
  function mount(){
    const next=retake?document.querySelector('.outer .outer_right #right_div'):locate()
    if(next===area&&area?.isConnected&&bar?.isConnected){updateShells();return}
    uninstall()
    if(!next||next.id==='njupt-miuix'||next.contains(document.querySelector('#njupt-miuix'))||next.querySelector('.left_div,.available-courses,[data-available-courses]'))return
    area=next
    page.dataset.nySelection=''
    area.dataset.nySelected=''
    for(const panel of document.querySelectorAll('.left_div,.left-content,.left_content,#left_div,#leftDiv,.xk-left,.xk_left,.xkleft,.left_box,.available-courses,[data-available-courses]')){
      if(!panel.contains(area)&&!area.contains(panel))panel.dataset.nyAvailable=''
    }
    mask=document.createElement('div')
    mask.className='ny-sheet-mask'
    mask.hidden=true
    mask.addEventListener('click',()=>setOpen(false))
    bar=document.createElement('div')
    bar.className='ny-sheet-bar'
    handle=document.createElement('button')
    handle.type='button'
    handle.className='ny-sheet-handle'
    handle.textContent=retake?'重修报名信息':'已选课程'
    if(area.id)handle.setAttribute('aria-controls',area.id)
    handle.addEventListener('click',()=>{
      if(dragged){dragged=false;return}
      if(mobile.matches||retake)setOpen(!open)
    })
    handle.addEventListener('pointerdown',e=>{
      if(!mobile.matches)return
      dragged=false
      origin=e.clientY
      handle.setPointerCapture?.(e.pointerId)
    })
    handle.addEventListener('pointerup',e=>{
      if(origin==null)return
      const delta=e.clientY-origin
      origin=null
      if(Math.abs(delta)>32){
        dragged=true
        setOpen(delta<0)
        setTimeout(()=>{dragged=false},350)
      }
    })
    handle.addEventListener('pointercancel',()=>{origin=null})
    bar.appendChild(handle)
    document.body.append(mask,bar)
    updateShells()
    setOpen(retake&&!mobile.matches)
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&mobile.matches&&open&&!document.querySelector('.modal.in,.modal.show,dialog[open]')){
      setOpen(false)
      handle?.focus()
    }
  })
  mobile.addEventListener('change',()=>{setOpen(retake&&!mobile.matches);updateShells()})
  mount()
  const observer=new MutationObserver(records=>{
    if(area?.isConnected&&bar?.isConnected){
      if(records.some(r=>r.target!==area&&r.target.contains?.(area)))updateShells()
      return
    }
    if(!area&&!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return
    clearTimeout(timer)
    timer=setTimeout(mount,100)
  })
  observer.observe(document.body,{childList:true,subtree:true})
  const ancestorObserver=new MutationObserver(records=>{
    if(area&&records.some(r=>r.target!==area&&r.target.contains(area)))updateShells()
  })
  ancestorObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','style']})
}
