import {h} from 'vue'
import {courseStyle} from './periods.js'
import {courseIcon} from './course-fields.js'

const clean=s=>String(s||'').trim().replace(/\s+/g,' ')
const key=s=>clean(s).normalize('NFKC').replace(/\s+/g,'').toLowerCase()
const days=['周一','周二','周三','周四','周五','周六','周日']
const definitions={
  name:/^(课程名称|课程名|课程|教学课程|上课课程|课程中文名称|kcmc)$/,
  teacher:/^(教师|教师姓名|任课教师|授课教师|上课教师|教师名称|教师信息|任课老师|授课老师|主讲教师|教师姓名及职称|授课教师姓名|姓名|jsxm|xm|jsmc)$/,
  room:/^(上课地点|上课教室|教学地点|教室|教室名称|场地名称|地点|上课场地|场地|教室名|教室地点|cdmc|jsmcdd)$/,
  day:/^(星期|星期几|周几|星期名称|星期几名称|星期节次|xqj|xqjmc)$/,
  periods:/^(节次|上课节次|起止节次|上课节次名称|jcs|jc|jcmc)$/,
  weeks:/^(周次|上课周次|周数|起止周|周次信息|上课周|周数分布|zcd|zc)$/,
  time:/^(上课时间|时间|上课时间地点|上课安排|时间地点|上课时间及地点|sksj)$/,
  code:/^(课程代码|课程号|课程编号|kch)$/,
  group:/^(教学班|教学班名称|教学班号|教学班组成|教学班名|选课课号|jxbmc)$/,
  credits:/^(学分|xf)$/,
  type:/^(课程类别|课程类型|课程性质|课程属性|课程归属|kcxzmc)$/,
  campus:/^(校区|校区名称|上课校区|xqmc)$/,
  year:/^(学年|学年名称|xnm|xnmc)$/,
  semester:/^(学期|学期名称|xqm|xqmcid)$/
}
function field(label){
  const token=key(label).replace(/[:：*↕↑↓▲▼]/g,'').replace(/\((?:必填|周次|节次|中文|学分|星期)\)$/,'')
  return Object.keys(definitions).find(name=>definitions[name].test(token))
}
function dayIndex(value){
  const raw=clean(value)
  const m=raw.match(/(?:星期|礼拜|周)\s*([一二三四五六日天1-7])/)||raw.match(/^([一二三四五六日天1-7])$/)
  if(!m)return -1
  return /\d/.test(m[1])?Number(m[1])-1:'一二三四五六日'.indexOf(m[1].replace('天','日'))
}
function parseSlot(row){
  const value=key(row.periods||row.time||row.day).replace(/[－–—～至]/g,'-').replace(/节[-~]第?/g,'-')
  const periodText=value.match(/(?:第|\()?\d{1,2}(?:(?:[-~,、])\d{1,2})*节/)?.[0] ||
    (row.periods && /^(?:第)?\d{1,2}(?:[-~,、]\d{1,2})*$/.test(value)?value:'')
  const nums=periodText.match(/\d+/g)?.map(Number)||[]
  const from=nums[0],to=nums.at(-1)
  const d=dayIndex(row.day||row.time)
  const weeks=row.weeks||[...String([row.time,row.periods,row.day].join(' ')).matchAll(/(?:第)?\d{1,2}(?:[-－~至]\d{1,2})?周(?:[（(][单双]周?[）)])?/g)].map(m=>m[0]).join('、')
  return {...row,d,from,to,weeks,scheduled:d>=0&&from>0&&to>=from&&to<=24}
}

// Pull rows from both ordinary HTML tables and jqGrid's separated header/body.
export function cellText(cell){
  if(!cell)return ''
  const parts=[]
  function walk(node){
    if(node.nodeType===3){parts.push(node.textContent);return}
    if(node.nodeType!==1||node.matches('script,style,.s-ico,[hidden],.ui-icon,.ui-jqgrid-resize,.sr-only'))return
    if(node.matches('br,p,div'))parts.push('\n')
    for(const child of node.childNodes)walk(child)
    if(node.matches('p,div'))parts.push('\n')
  }
  walk(cell)
  const t=parts.join('').split('\n').map(clean).filter(Boolean).join('\n')
  return clean(cell.title)&&(!t||/[.…]{2,}$/.test(t)||t.endsWith('…'))?clean(cell.title):t
}
export function courseColumns(table){
  const grid=table.closest('.ui-jqgrid')||table.closest('.ui-jqgrid-view')
  const head=grid?.querySelector('.ui-jqgrid-htable')||table
  const labels=head.querySelector('tr.ui-jqgrid-labels')||[...head.querySelectorAll('thead tr')].at(-1)||head.rows[0]
  const probe=table.querySelector('tbody tr.jqgrow,tbody tr:not(.jqgfirstrow)')
  const columns=[...labels?.cells||[]].map((cell,index)=>{
    const data=probe?.cells[index]
    const id=cell.id||data?.getAttribute('aria-describedby')||''
    const keyName=id.slice(id.lastIndexOf('_')+1)
    const label=clean(cellText(cell.querySelector('.ui-jqgrid-sortable')||cell))||clean(cell.title)||keyName
    return {index,label,name:field(label)||field(keyName)||field(cell.dataset.field),
      visible:!cell.hidden&&cell.style.display!=='none'&&data?.style.display!=='none'&&getComputedStyle(cell).display!=='none'&&!cell.matches('.hidden,.hide')}
  })
  return {labels,columns,grid}
}
export function readCourseLists(doc,exclude){
  const result=[]
  const filterYear=doc.querySelector('select#xnm,select[name=xnm]')?.value
  const filterTerm=doc.querySelector('select#xqm,select[name=xqm]')?.selectedOptions?.[0]?.textContent
  for(const table of doc.querySelectorAll('table')){
    if(table===exclude || table.closest('.timetable,.timetable1,.kbtable,#kbtable,.ui-jqgrid-htable,.ui-pg-table,.ui-jqgrid-ftable,.modal,td,th'))continue
    const {labels,columns}=courseColumns(table)
    if(!labels)continue
    if(!columns.some(c=>c.name==='name')||!columns.some(c=>['teacher','room','periods','time','weeks'].includes(c.name)))continue
    for(const tbody of table.tBodies)for(const tr of tbody.rows){
      if(tr===labels||tr.matches('.jqgfirstrow,.jqgroup,.ui-subgrid,.footrow,.grouping,[hidden]'))continue
      const data={extra:[]}
      for(const [i,col] of columns.entries()){
        const cell=tr.cells[i]
        if(!cell)continue
        const text=cellText(cell)
        if(!text||/^[-—]+$/.test(text))continue
        if(col.name&&col.visible)data[col.name]=text
        else if(col.visible&&col.label&&!/操作|序号|选择|详情/.test(col.label)&&cell.style.display!=='none'&&!cell.querySelector('input,button'))data.extra.push([col.label,text])
      }
      if(!data.name || data.year&&filterYear&&!data.year.includes(filterYear))continue
      if(data.semester&&filterTerm){
        const semester=s=>key(s).replace('一','1').replace('二','2').match(/\d+/)?.[0]
        const a=semester(data.semester),b=semester(filterTerm)
        if(a&&b&&a!==b&&!['3','12','16'].includes(a))continue
      }
      const lines=Math.max(...['time','day','weeks','periods'].map(k=>data[k]?.split('\n').length||1))
      for(let j=0;j<lines;j++){
        const one={...data}
        for(const k of ['time','day','weeks','periods','teacher','room']){
          const parts=data[k]?.split('\n')
          if(parts?.length===lines)one[k]=parts[j]
        }
        result.push(parseSlot(one))
      }
    }
  }
  return result
}
function weekSet(raw){
  const out=new Set()
  for(const piece of key(raw).split(/[、,;]/)){
    const m=piece.match(/(\d+)(?:[-~—至](\d+))?/)
    if(!m)continue
    for(let i=+m[1];i<=Math.min(40,+(m[2]||m[1]));i++){
      if(piece.includes('单')&&i%2!==1||piece.includes('双')&&i%2!==0)continue
      out.add(i)
    }
  }
  return out
}
function findRecord(event,rows){
  const active=weekSet(event.weeks)
  const same=rows.filter(r=>key(r.name)===key(event.title)&&r.scheduled&&r.d===event.d&&r.from===event.from&&r.to===event.to)
  const fit=same.filter(r=>{
    const weeks=weekSet(r.weeks)
    return !active.size||!weeks.size||[...active].every(n=>weeks.has(n))
  })
  if(fit.length===1)return fit[0]
  if(active.size){
    const exact=fit.filter(r=>weekSet(r.weeks).size===active.size)
    if(exact.length===1)return exact[0]
  }
  return null
}
export function enrichCalendar(model,doc){
  const rows=readCourseLists(doc,model.table)
  model.listRows=rows
  for(const event of model.events){
    const record=findRecord(event,rows)
    if(!record)continue
    event.record=record
    if(record.teacher && (!event.teacher||/未排|未标明|待定/.test(event.teacher)))event.teacher=record.teacher
    if(record.room && (!event.room||/未排|未标明|待定/.test(event.room)))event.room=record.room
    event.weeks ||= record.weeks
  }
  for(const entry of model.other){
    const match=rows.filter(r=>key(r.name)===key(entry[0])&&!r.scheduled)
    if(match.length===1){
      entry[1] ||= match[0].teacher||''
      entry[2] ||= match[0].room||''
      entry[3] ||= match[0].weeks||''
    }
  }
  return model
}
export function asCalendar(table,rows){
  const courses=rows.filter(r=>r.scheduled)
  if(!courses.length)return null
  const events=courses.map(r=>({...r,title:r.name,full:[r.name,r.weeks,r.room,r.teacher].filter(Boolean).join(' · '),lines:[r.name,r.weeks,r.room,r.teacher].filter(Boolean),links:[],record:r}))
  return {fromList:true,table,headers:new Map(),periods:new Map(),notes:[],events,count:Math.max(12,...events.map(e=>e.to)),days:[0,1,2,3,4,5,6],listRows:rows,other:rows.filter(r=>!r.scheduled).map(r=>[r.name,r.teacher,r.room,r.weeks,r.time||''])}
}

// School list mode uses one weekday cell spanning multiple rows. Its title
// and column headings are metadata, never events. Parse this before geometry.
const listHeader=/^(?:课表信息|课程信息|课程详情|课程安排|课程内容|教学信息)$/
function headerAt(table){
  for(const tr of [...table.rows].slice(0,10)){
    const headings=[...tr.cells].map(el=>key(el.textContent).replace(/[:：]/g,''))
    const day=headings.findIndex(v=>/^(星期|周几|星期几)$/.test(v))
    const period=headings.findIndex(v=>/^(节次|时间|上课节次|课程节次|上课时间)$/.test(v))
    const info=headings.findIndex(v=>listHeader.test(v))
    if(day>=0&&period>=0&&info>=0)return {tr,day,period,info}
  }
  return null
}
const detailKeys={
  周次:'weeks',周数:'weeks',上课周次:'weeks',上课周数:'weeks',校区:'campus',上课校区:'campus',
  地点:'room',教室:'room',上课地点:'room',上课教室:'room',教学地点:'room',场地:'room',
  教师:'teacher',教师姓名:'teacher',授课教师:'teacher',任课教师:'teacher',老师:'teacher',
  学分:'credits',课程性质:'type',课程类型:'type',课程类别:'type',教学班:'group',教学班名称:'group',
  课程代码:'code',课程号:'code',课程名称:'name',课程名:'name',考核方式:'assessment',备注:'remark',学时:'hours'
}
const inlineField=new RegExp('('+Object.keys(detailKeys).sort((a,b)=>b.length-a.length).join('|')+')\\s*[:：]','gu')
const strip=s=>clean(s).replace(/^[,，、;；|·：:\s]+|[,，、;；|·：:\s]+$/g,'')
function parseDetails(raw){
  const text=raw.replace(/\u00a0/g,' ').trim()
  const fields=[...text.matchAll(inlineField)]
  const record={name:strip(text.slice(0,fields[0]?.index??text.length)),extra:[]}
  for(const [i,m] of fields.entries()){
    const value=strip(text.slice(m.index+m[0].length,fields[i+1]?.index??text.length))
    const name=detailKeys[m[1]]
    if(!value)continue
    if(['assessment','remark','hours'].includes(name))record.extra.push([m[1],value])
    else if(name==='name'||!record[name])record[name]=value
    else if(record[name]!==value)record[name]+='、'+value
  }
  if(!fields.length){
    const lines=text.split(/\n+/).map(strip).filter(Boolean)
    record.name=lines.shift()||''
    if(lines.length)record.extra.push(['补充信息',lines.join(' · ')])
  }
  return record
}
function parseInfoCell(cell){
  const blocks=[...cell.querySelectorAll('.kbcontent,.course-item,.course-card,[data-course]')].filter(el=>!el.querySelector('.kbcontent,.course-item,.course-card,[data-course]'))
  const result=[]
  for(const block of blocks.length?blocks:[cell]){
    const lines=cellText(block).split(/\n+/).map(strip).filter(Boolean)
    let pending=[]
    const flush=()=>{
      if(!pending.length)return
      const record=parseDetails(pending.join('\n'))
      if(record.name&&!/^(?:星期[一二三四五六日天]?|节次|课表信息|课程信息|无|未排)$|学号\s*[:：]|学期.*的课表/.test(record.name))result.push(record)
      pending=[]
    }
    for(const [index,line] of lines.entries()){
      if(/^[-—─=]{3,}$/.test(line)){flush();continue}
      const tagged=/^(?:上课)?周[次数]\s*[:：]|^(?:地点|上课地点|上课教室|教室|教师|授课教师|任课教师|校区|学分|课程性质|课程类别|课程类型|教学班|课程代码|备注|考核方式|学时)\s*[:：]/.test(line)
      if(pending.length&&!tagged&&(/^(?:课程名|课程名称)\s*[:：]/.test(line)||/^(?:上课)?周[次数]\s*[:：]/.test(lines[index+1]||'')||/周[次数]\s*[:：]/.test(line)))flush()
      pending.push(line)
    }
    flush()
  }
  return result
}
export function schoolSchedule(table){
  const header=headerAt(table)
  if(!header)return undefined
  const records=[]
  const carry=[]
  const periods=new Map()
  for(const tr of [...table.rows].slice(header.tr.rowIndex+1)){
    if(tr.hidden||tr.matches('.hidden,.hide,.jqgfirstrow'))continue
    const cells=[]
    for(let i=0;i<carry.length;i++){
      if(carry[i]?.remaining>0){cells[i]=carry[i].el;carry[i].remaining--}
    }
    let pos=0
    for(const cell of tr.cells){
      while(cells[pos])pos++
      // Use logical columns here. The wide summary cell frequently has colspan=5.
      cells[pos]=cell
      if(cell.rowSpan!==1)carry[pos]={el:cell,remaining:cell.rowSpan?cell.rowSpan-1:table.rows.length}
      pos++
    }
    const day=cellText(cells[header.day])
    const period=cellText(cells[header.period])
    const detail=cells[header.info]
    const d=dayIndex(day)
    if(!detail||d<0||!period||/学号[：:]|的课表/.test(day))continue
    const slot=parseSlot({day,periods:period.split(/\n/)[0]})
    if(!slot.scheduled)continue
    for(const item of parseInfoCell(detail)){
      const r={...slot,...item,day,periods:period,links:[...detail.querySelectorAll('a,button,[role=button]')]}
      records.push(r)
    }
  }
  const model=asCalendar(table,records)
  if(!model)return null
  for(const event of model.events)event.links=event.record.links||[]
  return model
}

export function hideSchoolSwitch(enabled,scope=document){
  const here=el=>scope===document?!el.closest('.modal,.ui-dialog,.layui-layer,[role=dialog],dialog'):scope.contains(el)
  const selector='a,button,input[type=button],input[type=submit],[role=button],[role=tab],.btn,li[onclick],span[onclick]'
  const candidates=[...scope.querySelectorAll(selector)].filter(el=>here(el)&&!el.closest('table'))
  const caption=el=>clean(el.value||el.textContent||el.title||el.getAttribute('aria-label')).replace(/\s/g,'')
  const controls=candidates.filter(el=>/^(表格|列表)(模式|形式|显示|视图)?$/.test(caption(el)))
  const selected=new Set()
  if(enabled)for(const el of controls){
    const group=el.closest('.btn-group,[role=tablist],.nav-pills,.nav-tabs,.view-switch')||el.parentElement
    const pair=controls.find(other=>other!==el&&caption(other).slice(0,2)!==caption(el).slice(0,2)&&
      (group?.contains(other)||group?.parentElement?.contains(other)))
    if(pair){selected.add(el);selected.add(pair)}
  }
  for(const el of scope.querySelectorAll('[data-ny-mode-switch]'))if(here(el)&&!selected.has(el))el.removeAttribute('data-ny-mode-switch')
  for(const el of selected)el.setAttribute('data-ny-mode-switch','')
}

export function courseListView(){
  return (model,events,format,day,week,matches)=>{
    const entries=[]
    const unique=new Set()
    function add(event,record={}){
      const title=event.title||event.name
      const d=event.d??-1,from=event.from,to=event.to
      const teacher=record.teacher||event.teacher,room=record.room||event.room
      const label=event.weeks||record.weeks
      const identity=JSON.stringify([key(title),d,from,to,key(label),key(teacher),key(room),record.group,record.code])
      if(unique.has(identity))return
      unique.add(identity)
      const facts=[
        ['周次',label],['教师',teacher],['教室',[record.campus,room].filter(Boolean).join(' ')],
        ['学分',record.credits],['课程性质',record.type],['课程代码',record.code],['教学班',record.group],...(record.extra||[]),...(event.details||[])
      ].filter(pair=>pair[1])
      entries.push({d,from,to,title,facts,links:event.links||[],time:d>=0&&from?format(from,to):record.time||''})
    }
    const used=new Set()
    for(const e of events){
      if(e.record)used.add(e.record)
      add(e,e.record)
    }
    for(const row of model.listRows||[]){
      if(used.has(row)||day>=0&&row.d!==day||week&&!matches(row,week))continue
      add(row,row)
    }
    if(day<0)for(const [name,teacher,room,weeks,other] of model.other){
      if((model.listRows||[]).some(r=>!r.scheduled&&key(name)===key(r.name))||week&&!matches({weeks},week))continue
      add({name,teacher,room,weeks,d:-1},{extra:other?[['补充信息',other]]:[]})
    }
    const groups=[0,1,2,3,4,5,6,-1].map(d=>({d,items:entries.filter(e=>(e.d>=0&&e.from?e.d:-1)===d)
      .sort((a,b)=>a.from-b.from||a.to-b.to||a.title.localeCompare(b.title,'zh-CN'))})).filter(g=>g.items.length)
    return h('div',{class:'course-list'},[
      h('div',{class:'list-count'},'课程安排 · '+entries.length+' 条'),
      entries.length?h('div',{class:'agenda-list'},h('table',{class:'day-table','aria-label':'按星期排列的课表'},[
        h('colgroup',[h('col',{class:'day-col'}),h('col',{class:'time-col'}),h('col')]),
        h('thead',h('tr',['星期','时间','课程详情'].map(label=>h('th',{scope:'col'},label)))),
        ...groups.map(group=>h('tbody',{key:group.d},group.items.map((item,i)=>h('tr',[
          i===0?h('th',{scope:'rowgroup',rowspan:group.items.length,class:'day-key'},[
            h('strong',group.d<0?'其他课程':days[group.d]),h('small',group.items.length+' 门')
          ]):null,
          h('td',{class:'lesson-slot'},[
            h('b',group.d<0?'未排时间':'第 '+item.from+(item.from===item.to?'':'–'+item.to)+' 节'),
            item.time?h('small',item.time):null
          ]),
          h('td',{class:'lesson-details'},h('div',{class:'lesson-inner',style:courseStyle(item.title)},[
            h('strong',item.title),
            h('div',{class:'lesson-fields'},item.facts.map(([label,value])=>h('span',[
              h('em',label),value
            ]))),
            ...item.links.map(el=>h('button',{type:'button',onClick:()=>el.isConnected&&el.click()},clean(el.textContent)||el.title||'课程详情'))
          ]))
        ]))))
      ])):h('p','当前条件下没有课程')
    ])
  }
}
