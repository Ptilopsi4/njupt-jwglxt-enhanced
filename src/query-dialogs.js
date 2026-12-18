import {createApp,h,ref,shallowRef} from 'vue'
import {MiuixSwitch} from 'miuix-vue'
import {calendarView,parseTimetable} from './calendar.js'
import {hideSchoolSwitch} from './course-list.js'
import {gradeCards,gradeSummary,gradeSwitch,gradeView,prepareGrades} from './grade.js'
import skin from './query-dialogs.css'

const modalSelector='.modal,.ui-dialog,.layui-layer,dialog,[role=dialog]'
const clean=n=>(n?.textContent||'').trim().replace(/\s+/g,' ')
const visible=n=>n.isConnected&&n.getClientRects().length>0&&getComputedStyle(n).visibility!=='hidden'
function attach(style,className){
  const host=document.createElement('div')
  host.className=className
  const shadow=host.attachShadow({mode:'open'})
  const target=document.createElement('div')
  target.className='desktop app'
  shadow.append(style.cloneNode(true),target)
  return {host,target}
}
function caption(table){
  const header=table.querySelector('.timetable_title')
  if(!header)return ''
  const text=[...header.childNodes].filter(n=>n.nodeType===3).map(clean).join('').trim()
  const term=clean(header.querySelector('h6.pull-left'))
  return [text.length<50&&/课表/.test(text)?text:'',term].filter(Boolean).join('　')
}
function preview(style,table){
  const {host,target}=attach(style,'ny-output ny-preview-host')
  const current=shallowRef(null),mode=ref('table')
  const calendar=calendarView(),list=gradeView()
  const app=createApp({render(){
    const model=current.value
    if(!model)return null
    if(model.preview){
      const title=caption(model.table)
      return h('div',{class:'calendar-preview'},[
        title&&model.events.length?h('h2',{class:'preview-heading'},title):null,
        calendar(model,'')
      ])
    }
    const toggle=gradeSwitch(mode.value,value=>{mode.value=value})
    return h('div',{class:'score-preview'},[
      model.gradeFields.point&&model.gradeFields.credit?gradeSummary(model.summary,'当前记录',toggle):
        h('div',{class:'score-toolbar'},[h('b',model.breakdown?'分项成绩':'成绩明细'),toggle]),
      mode.value==='cards'?gradeCards(model,model.records):list(model,model.records)
    ])
  }})
  app.mount(target)
  return {app,host,current,table}
}
function gradeReport(table,report){
  const model=report(table)
  if(!model||!model.score)return
  prepareGrades(model)
  if(model.cards)return model
}
function pairFor(cell){
  const inputs=[...cell.querySelectorAll('input[type=radio]')]
  if(inputs.length!==2)return
  const caption=n=>clean(n.closest('label'))
  const yes=inputs.find(n=>caption(n)==='是')||inputs.find(n=>n.value==='1')
  const no=inputs.find(n=>caption(n)==='否')||inputs.find(n=>n.value==='0')
  if(!yes||!no||yes===no||yes.name!==no.name)return
  return {yes,no}
}
function switchFor(cell,style){
  const state=shallowRef(null)
  const {host,target}=attach(style,'ny-field-control')
  function sync(){
    const pair=pairFor(cell)
    if(!pair)return
    const {yes,no}=pair
    // Bootstrap marks the active LABEL before populating radio.checked.
    const active=n=>!!n.closest('label.active,label.btn-primary,label[aria-pressed=true]')
    const on=active(yes)!==active(no)?active(yes):yes.checked
    const next=on?no:yes
    const disabled=next.matches(':disabled')||!!next.closest('.disabled,[aria-disabled=true]')
    const name=clean(cell.previousElementSibling)
    state.value={on,disabled,name}
  }
  function change(value){
    const pair=pairFor(cell)
    if(!pair||state.value.disabled||value===state.value.on)return
    const option=value?pair.yes:pair.no
    if(option.disabled)return
    // Activate one original option. The school owns persistence and sorting.
    const btn=option.closest('label.btn')
    if(btn)btn.click()
    else option.click()
    sync()
    requestAnimationFrame(sync)
  }
  sync()
  const app=createApp({render(){
    const {on,disabled,name}=state.value
    return h(MiuixSwitch,{'aria-label':name,modelValue:on,disabled,'onUpdate:modelValue':change})
  }})
  cell.appendChild(host)
  app.mount(target)
  cell.dataset.nyToggle=''
  return {app,host,cell,sync}
}
export function queryDialogs(style,report){
  const sheet=document.createElement('style')
  sheet.textContent=skin
  document.head.appendChild(sheet)
  const previews=new Map(),switches=new Map()
  function syncFields(scope,keep){
    for(const table of scope.querySelectorAll('table')){
      const head=clean(table.rows[0]).replace(/\s/g,'')
      if(!/字段名称/.test(head)||!/是否显示/.test(head))continue
      table.dataset.nySettings=''
      scope.dataset.nySettingsDialog=''
      for(const row of table.rows){
        const cell=row.cells[row.cells.length-1]
        if(!cell||!pairFor(cell))continue
        let item=switches.get(cell)
        if(item&&!item.host.isConnected){item.app.unmount();item=null}
        if(!item){item=switchFor(cell,style);switches.set(cell,item)}
        else item.sync()
        keep.add(cell)
      }
    }
  }
  return kind=>{
    const live=new Set(),fields=new Set()
    for(const scope of document.querySelectorAll(modalSelector)){
      if(scope.parentElement.closest(modalSelector)||!visible(scope))continue
      if(scope.querySelector('.dy-box'))scope.dataset.nyCustomQuery=''
      if(kind==='week'||scope.id==='xszdConfigModal')syncFields(scope,fields)
      let hasCalendar=false,hasScore=false
      for(const table of scope.querySelectorAll('table.timetable1,table.timetable,table.kbtable,table#kbtable,table[id^=kbgrid_table],table#subtab,table.ui-jqgrid-btable,table.table')){
        if(table.closest('.ui-jqgrid-htable,.ui-pg-table,td,th,.tab-pane:not(.active),[hidden],.hidden,.hide')||table.style.display==='none')continue
        let item=previews.get(table)
        if(item&&!item.host.isConnected){item.app.unmount();previews.delete(table);item=null}
        if(!item&&!visible(table))continue
        const schedule=table.matches('.timetable1,.timetable,.kbtable,#kbtable,[id^=kbgrid_table]')||!!table.querySelector('.timetable_con,.kbcontent')
        const model=schedule?parseTimetable(table):kind==='grade'?gradeReport(table,report):null
        if(!model)continue
        if(schedule){model.preview=true;hasCalendar=true}
        else hasScore=true
        if(!item){item=preview(style,table);previews.set(table,item)}
        const anchor=table.closest('.ui-jqgrid,.ny-table-frame')||table
        if(item.host.nextSibling!==anchor)anchor.before(item.host)
        item.hidden=table.closest('.ui-jqgrid-view,.ny-table-frame')||table
        item.hidden.dataset.nyReplaced=''
        item.current.value=model
        live.add(table)
      }
      if(hasCalendar||scope.hasAttribute('data-ny-class-preview')){
        scope.toggleAttribute('data-ny-class-preview',hasCalendar)
        hideSchoolSwitch(hasCalendar,scope)
        for(const b of scope.querySelectorAll('button,a,input[type=button]')){
          if(/^(?:输出|导出|打印|下载)(?:课表)?PDF$/i.test((b.value||clean(b)).replace(/\s/g,'')))b.toggleAttribute('data-ny-print-old',hasCalendar)
        }
      }
      scope.toggleAttribute('data-ny-score-preview',hasScore)
    }
    for(const [table,item] of previews)if(!live.has(table)){
      item.hidden?.removeAttribute('data-ny-replaced')
      item.app.unmount()
      item.host.remove()
      previews.delete(table)
    }
    for(const [cell,item] of switches)if(!fields.has(cell)){
      item.app.unmount()
      item.host.remove()
      cell.removeAttribute('data-ny-toggle')
      switches.delete(cell)
    }
  }
}
