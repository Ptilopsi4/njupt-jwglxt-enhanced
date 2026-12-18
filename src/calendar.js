import {weeklyGrid} from './weekly-grid.js'
import {pdfAction} from './timetable-pdf.js'
import {courseListView,schoolSchedule} from './course-list.js'
import {fieldsFromText,cleanField,courseIcon,splitBlocks,inferMeeting} from './course-fields.js'
import {Choice} from './choices.js'
import {readPeriods,scheduleEditor,courseStyle} from './periods.js'
import {supplementalRows,extrasTable} from './extras.js'
import { h, ref } from 'vue'
import { MiuixCard } from 'miuix-vue'

const days = ['周一','周二','周三','周四','周五','周六','周日']
const tidy = value => (value || '').replace(/\s+/g,' ').trim()
const weekday = value => {
  const token = tidy(value).match(/(?:星期|礼拜|周)\s*([一二三四五六日天1-7])/)
  if (!token) return -1
  return '一二三四五六日'.indexOf(token[1].replace('天','日')) >= 0
    ? '一二三四五六日'.indexOf(token[1].replace('天','日')) : Number(token[1])-1
}

// Expand the geometry without copying a merged cell into every covered period.
function geometry(table) {
  const matrix = []
  const rows = [...table.rows]
  let width = 0
  for (const [y, row] of rows.entries()) {
    const line = matrix[y] ||= []
    let x = 0
    for (const cell of row.cells) {
      while (line[x]) x++
      const item = { cell, x, y, span: cell.rowSpan || rows.length-y }
      for (let j=y;j<Math.min(rows.length,y+item.span);j++) {
        const target = matrix[j] ||= []
        for (let i=0;i<cell.colSpan;i++) target[x+i]=item
      }
      x += cell.colSpan
      width = Math.max(x,width)
    }
  }
  return {matrix,width}
}

function readLines(node) {
  const result = []
  function walk(el) {
    if(el.nodeType===3){result.push(el.nodeValue);return}
    if(el.nodeType!==1 || el.matches('script,style,template,[hidden],.hidden,.hide,.kbcontent1[style*="display: none"]') || el.style.display==='none')return
    if(el.matches('br,div,p,li,hr,.kcmc,.course-name,.jsxm,.jsmc,.teacher,[title="教师"],[title="任课教师"]'))result.push('\n')
    if(el.matches('hr,.fgx,.kb-fgx'))result.push('----\n')
    for(const child of el.childNodes)walk(child)
    if(el.matches('div,p,li'))result.push('\n')
  }
  walk(node)
  return result.join('').split('\n').map(tidy).filter(Boolean)
}

function entries(cell,start,end,d) {
  let parts=[...cell.querySelectorAll('.kbcontent,.timetable_con,.course-card,[data-course]')].filter(el=>!el.matches('[hidden],.hidden,.hide')&&el.style.display!=='none'&&!el.parentElement.closest('.kbcontent,.timetable_con,[data-course]'))
  if(!parts.length)parts=[cell]
  const output=[]
  for(const part of parts){
    const linesInPart=readLines(part)
    // In a class preview the label sits on an empty icon beside the text.
    const labeledLines=part.matches('.timetable_con')?[...part.querySelectorAll('p:not(.title)')].map(p=>{
      const tag=p.querySelector('[title],[data-original-title]')
      return [tidy(tag?.getAttribute('data-original-title')||tag?.title),readLines(p).join(' ')]
    }).filter(([,v])=>v):[]
    const isolated=linesInPart.length===1?linesInPart[0]:''
    const previous=output.at(-1)
    // Some templates split the lecturer into an adjacent block in the same cell.
    if(previous && !previous.teacher && isolated && !part.querySelector('.title,.kcmc,.course-name,a,button,[onclick]') &&
       (part.matches('.teacher,.jsxm,.xm,[title="教师"]') || part.querySelector('[title="教师"],[title="任课教师"],.teacher,.jsxm') ||
        (/^[\u3400-\u9fff]{2,4}$/.test(isolated) && previous.room && previous.weeks && !/课|学|实验|体育|设计|实践|竞赛|实习|周/.test(isolated)))){
      previous.teacher=isolated
      previous.lines.push(isolated)
      previous.full+=' · '+isolated
      continue
    }
    const chunks=splitBlocks(linesInPart)
    const titles=[...part.querySelectorAll('.title,.course-name,.kcmc,[data-kcmc]')].filter(n=>tidy(n.textContent))
    const labeled=rx=>[...part.querySelectorAll('[title],[data-original-title],[aria-label]')].filter(el=>rx.test(el.getAttribute('data-original-title')||el.title||el.getAttribute('aria-label'))).map(el=>tidy(el.textContent)).filter(Boolean)
    for(const [index,lines] of chunks.entries()){
      if(!lines.length)continue
      const full=lines.join(' · ')
      const info=fieldsFromText(full)
      const inferred=inferMeeting(lines,info)
      const course=labeled(/课程名称|课程名$/)[index] || tidy(titles[index]?.textContent) || (lines.length>1&&!/\d+\s*(?:节|周)/.test(lines[0])?lines[0]:info.name||lines[0])
      if(/学号\s*[：:]|学期.*的课表|^(?:星期[一二三四五六日天]?|节次|课表信息|课程信息|\d{1,2}[-–－]\d{1,2})$/.test(course))continue
      if(!course||/^(?:无课|空|休息|午休|晚休|[-—]+)$/.test(course))continue
      const weekLine=labeled(/周次|节\/周/)[index]||lines.find(t=>/\d\s*周|单周|双周|每周/.test(t))||''
      const explicitParity=weekLine.match(/(?:\d\s*周\s*[（(]?\s*([单双])\s*(?:周)?\s*[）)]?|([单双])周)/)
      const listed=weekLine.replace(/[（(]?(?:第)?\d+(?:\s*[-~至]\s*\d+)?节[)）]?/g,'').replace(/^(上课)?周次[：: ]*/,'').trim()
      const weeks=info.weeks?(explicitParity&&!/[单双]/.test(info.weeks)?info.weeks+'('+(explicitParity[1]||explicitParity[2])+')':info.weeks):listed
      const room=cleanField(labeled(/教室|地点|上课场所|教学场所|场地/)[index])||inferred.room||cleanField((lines.slice(1).find(t=>/教室|地点|楼|馆|实验室|操场|教[一二三四五六]|[A-Z]\d?[-－]\d+/.test(t))||'').replace(/^(上课)?(地点|教室)[：: ]*/,''))
      const teacher=cleanField(labeled(/教师|老师|授课人|任课人/)[index])||inferred.teacher||cleanField((lines.find(t=>/教师|老师/.test(t))||'').replace(/^(任课|授课)?(教师|老师)[：: ]*/,''))
      const span=full.match(/(?:第|[(（])?\s*(\d{1,2})\s*[-~至]\s*(\d{1,2})\s*节/)
      const from=span&&+span[1]>0&&+span[2]<=24?+span[1]:start
      const to=span&&+span[2]>=from&&+span[2]<=24?+span[2]:end
      const links=[...part.querySelectorAll('a,button,[role=button],[onclick]')].filter(el=>!el.disabled&&el.getClientRects().length)
      if(!links.length && part.matches('[onclick],a,button'))links.push(part)
      if(!links.length && cell.matches('[onclick]'))links.push(cell)
      const named=(selector,attribute)=>{
        const el=part.querySelectorAll(selector)[index]
        return tidy(el?.getAttribute(attribute)||el?.textContent)
      }
      const selected=pattern=>labeledLines.find(([label])=>pattern.test(label))?.[1]
      const details=labeledLines.filter(([label])=>!(/^(?:上课地点|场地|教室|教师|任课教师|上课时间|时间|节次|周次|节\/周)$/.test(label)))
      output.push({title:course,full,lines,weeks,details,
        room:selected(/^(?:上课地点|场地|教室)$/)||named('.cdmc,.room,.location,[data-room]','data-room')||room,
        teacher:selected(/^(?:教师|任课教师)$/)||named('.xm,.teacher,.jsxm,.jsmc,[data-teacher]','data-teacher')||teacher,
        from,to:Math.max(from,to),d,links,cell})
    }
  }
  return output
}

export function parseTimetable(table) {
  if(table.id==='myTab')return weeklyGrid(table)
  const vertical=schoolSchedule(table)
  if(vertical)return vertical
  const template=table.matches('.timetable1,.timetable,#kbtable,.kbtable,[id^=kbgrid_table]')
  // A semester without scheduled lessons can contain just two merged
  // cells. Parse its supplementary courses before looking for weekdays.
  const withoutSlots=()=>({
    table,headers:new Map(),periods:new Map(),notes:[],events:[],days:[],count:0,
    other:supplementalRows([...table.rows].flatMap(r=>[...r.cells]).filter(cell=>
      /其[他它]课程|未安排时间|未排课程/.test(cell.textContent)),readLines)
  })
  if(vertical===null)return template?withoutSlots():null
  const {matrix,width}=geometry(table)
  if(template&&matrix.length&&matrix.every(line=>new Set(line).size===1)&&
      (table.querySelector('.timetable_title')||/其[他它]课程|未安排时间|未排课程|暂无课表|没有课程/.test(table.textContent)))return withoutSlots()
  if(width<5||!matrix.length)return null
  const map=new Map(), headers=new Map(), events=[],periods=new Map(), notes=[],extras=[]
  let first=0
  for(const [y,line] of matrix.entries()){
    const labels=line.map(it=>it&&weekday(it.cell.textContent))
    if(new Set(labels.filter(d=>d>=0)).size<4)continue
    labels.forEach((d,x)=>{
      if(d>=0){
        map.set(x,d)
        const date=tidy(line[x].cell.textContent).match(/(?:\d{4}[-/.])?\d{1,2}[-/.月]\d{1,2}日?/)
        if(date)headers.set(d,date[0])
      }
    })
    first=y+1
    break
  }
  if(!map.size){
    if(width<7||!table.querySelector('.kbcontent,.course-card,[data-course]'))return null
    for(let d=0;d<7;d++)map.set(width-7+d,d)
  }
  const offset=Math.min(...map.keys())
  let last=0
  for(let y=first;y<matrix.length;y++){
    const line=matrix[y]
    const label=line.slice(0,offset).map(it=>it?tidy(it.cell.innerText||it.cell.textContent):'').join(' ')
    const extraRow=/其[他它]课程|未安排时间|未排课程/.test(line.map(e=>tidy(e?.cell.textContent)).join(' '))
    if(extraRow || line.some(it=>it?.cell.colSpan>=5)){
      if(extraRow||line.some(it=>it?.cell.querySelector('.kbcontent,table')||/其[他它]课程/.test(it?.cell.textContent))){
        extras.push(...line.filter(it=>it?.y===y).map(it=>it.cell))
        continue
      }
      const note=[...new Set(line.map(it=>tidy(it?.cell.textContent)).filter(Boolean))].join(' ')
      if(note)notes.push(note)
      continue
    }
    if(!line.some((it,x)=>it && map.has(x) && it.cell.tagName==='TD'))continue
    const strip=label.replace(/\d{1,2}[:：]\d\d/g,' ')
    const range=strip.match(/(?:第)?(\d{1,2})(?:\s*[-~至]\s*(\d{1,2}))?节?/)
    let start=range?+range[1]:last+1
    if(start<1||start>24)start=last+1
    const end=Math.max(start,range?.[2]?Math.min(24,+range[2]):start)
    readPeriods(line,offset,start,end,periods)
    last=end
    for(const [x,d] of map){
      const it=line[x]
      if(!it||it.y!==y||it.x!==x||it.cell.tagName==='TH')continue
      const courses=entries(it.cell,start,Math.max(end,start+it.span-1),d)
      for(const c of courses){
        const same=events.find(o=>o.cell===it.cell && o.d===c.d&&o.full===c.full&&o.from===c.from&&o.to===c.to)
        if(!same)events.push(c)
      }
    }
  }
  const other=supplementalRows(extras,readLines)
  if(!events.length&&!other.length)return template&&map.size>=4?withoutSlots():null
  const count=Math.max(last,...events.map(e=>e.to))
  return {table,events,headers,periods,notes,other,count,days:[...new Set(map.values())].sort((a,b)=>a-b)}
}

function happens(e,week) {
  if(!week || !e.weeks)return true
  const normalized=e.weeks.replace(/\s/g,'')
  const parts=normalized.split(/[,，、;；]/).filter(Boolean)
  if(!parts.length)return true
  return parts.some(part=>{
    if(/单/.test(part)&&week%2===0||/双/.test(part)&&week%2===1)return false
    const match=part.match(/(?:第)?(\d{1,2})(?:[-—~至](\d{1,2}))?周?/)
    return !match || (week>=+match[1]&&week<=+(match[2]||match[1]))
  })
}

// A slot may contain several alternating courses. Keep them all reachable.
function clusters(events) {
  const groups=[]
  for(const e of [...events].sort((a,b)=>a.from-b.from||a.to-b.to)){
    const prev=groups.at(-1)
    if(prev && prev.end>=e.from){prev.items.push(e);prev.end=Math.max(prev.end,e.to)}
    else groups.push({start:e.from,end:e.to,items:[e]})
  }
  return groups
}

export function calendarView() {
  const chosen=ref(-1),week=ref(0),agenda=ref(matchMedia('(max-width: 720px)').matches)
  const expanded=ref(''),showList=ref(false),listView=courseListView()
  let previousTable,previousWeek
  const print=pdfAction()
  const readSchedule=scheduleEditor()
  return (model,filter)=>{
    if(previousTable!==model.table){previousTable=model.table;showList.value=!!model.fromList}
    if(model.datedGrid&&previousWeek!==model.selectedWeek){
      previousWeek=model.selectedWeek
      week.value=model.selectedWeek
      chosen.value=-1
      expanded.value=''
    }
    if(!model.events.length){
      const hasOther=model.other.length>0
      return h(MiuixCard,{class:'calendar empty-calendar'},()=>h('div',{class:'calendar-body'},[
        h('div',{class:'no-lessons',role:'status'},[
          h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','aria-hidden':true},[
            h('rect',{x:3,y:5,width:18,height:16,rx:4}),h('path',{d:'M7 3v4m10-4v4M3 10h18m-12 5h6'})
          ]),
          h('div',[h('strong',model.selectedWeek?'第 '+model.selectedWeek+' 周暂无课程':hasOther?'本学期暂无固定课次':'本学期暂无课程'),
            h('small',model.selectedWeek?'可以选择其他教学周查看安排':hasOther?'下方列出 '+model.other.length+' 门未安排上课时间的课程':'可以更换学年或学期后重新查询')])
        ]),
        hasOther?extrasTable(model.other,filter):null
      ]))
    }
    const schedule=readSchedule(model)
    const {timeline,format,parts}=schedule
    const period=e=>e.from===e.to?'第 '+e.from+' 节':e.from+'–'+e.to+' 节'
    const visible=model.events.filter(e=>happens(e,week.value)&&e.full.toLowerCase().includes(filter.trim().toLowerCase()))
    const columns=chosen.value<0?model.days:[chosen.value]
    const events=visible.filter(e=>columns.includes(e.d))
    const current=events.find(e=>expanded.value===[e.d,e.from,e.full].join('/'))
    const button=(caption,selected,click)=>h('button',{type:'button','aria-pressed':selected,onClick:click},caption)
    const tile=e=>{
      const id=[e.d,e.from,e.full].join('/')
      return h('button',{type:'button',key:id,class:'course',style:courseStyle(e.title),'aria-expanded':expanded.value===id,title:e.full,onClick:()=>expanded.value=expanded.value===id?'':id},[
        h('span',{class:'duration'},period(e)),h('b',e.title),
        h('span',{class:'lesson-time'},format(e.from,e.to)),
        e.room||!model.preview?h('span',{class:'location'},[courseIcon('room'),e.room||'未标明']):null,
        e.teacher||!model.preview?h('span',{class:'lecturer'},[courseIcon('teacher'),e.teacher||'未标明']):null,
        ...(e.details||[]).map(([label,v])=>h('span',{class:'course-fact'},(label?label+'　':'')+v)),
        e.weeks?h('span',{class:'weeks'},e.weeks):null
      ])
    }
    const daysList=columns.map(d=>({d,items:events.filter(e=>e.d===d).sort((a,b)=>a.from-b.from)}))
    const cells=[],rows=['46px'],track=[0]
    for(let n=1;n<=model.count;n++){
      const t=timeline[n]
      if(n===1||t.section!==timeline[n-1].section){
        rows.push('39px')
        cells.push(h('div',{class:'day-part',style:{gridRow:rows.length,gridColumn:'1 / -1'}},[h('strong',parts[t.section])]))
      }
      rows.push('minmax(92px,auto)')
      track[n]=rows.length
      cells.push(h('div',{class:'period',style:{gridRow:track[n],gridColumn:1}},[
        h('b','第 '+n+' 节'),h('small',t.start||'待定'),h('small',t.end||'')
      ]))
    }
    for(const [i,{d,items}] of daysList.entries()){
      const col=i+2
      cells.push(h('div',{class:'weekday',style:{gridColumn:col,gridRow:1}},[days[d],model.headers.has(d)?h('small',model.headers.get(d)):null]))
      for(let n=1;n<=model.count;n++)cells.push(h('div',{class:'slot',style:{gridColumn:col,gridRow:track[n]}}))
      for(const g of clusters(items)){
        for(const [i,event] of g.items.entries()){
          const stack={gridColumn:col,gridRow:track[event.from]+' / '+(track[event.to]+1)}
          if(g.items.length>1){
            stack['--count']=g.items.length
            stack['--offset']=i
          }
          cells.push(h('div',{class:['stack',{'parallel':g.items.length>1}],style:stack},[tile(event)]))
        }
      }
    }
    const choices=[...new Set(model.events.flatMap(e=>e.weeks.match(/\d+/g)||[]).map(Number).filter(n=>n>0&&n<=30))]
    const controls=h('div',{class:'cal-controls'},[
      h('div',{class:'seg'},[button('周历',!showList.value&&!agenda.value,()=>{showList.value=false;agenda.value=false}),button('日程',!showList.value&&agenda.value,()=>{showList.value=false;agenda.value=true}),button('列表',showList.value,()=>showList.value=true)]),
      model.selectedWeek?h('span',{class:'data-week'},'第 '+model.selectedWeek+' 教学周'):choices.length?h(Choice,{label:'按教学周筛选',index:week.value,items:[{text:'全部教学周'},...Array.from({length:Math.max(20,...choices)},(_,i)=>({text:'第 '+(i+1)+' 周'}))],onSelect:i=>week.value=i}):null,
      schedule.setting,print(model,week.value,happens),
      h('span',{class:'cal-stat'},events.length+' 个课程安排')
    ])
    const detail=current?h('div',{class:'course-detail',style:courseStyle(current.title)},[
      h('b',days[current.d]+'　'+period(current)+'　'+current.title),
      h('div',current.lines.slice(1).join('　')),
      ...current.links.map(el=>h('button',{type:'button',onClick:()=>el.isConnected&&el.click()},tidy(el.textContent)||el.title||'查看课程')),
      h('button',{type:'button',onClick:()=>expanded.value=''},'收起')
    ]):null
    return h(MiuixCard,{class:'calendar'},()=>h('div',{class:'calendar-body'},[
      controls,schedule.editor,
      h('div',{class:'day-filter'},[button('整周',chosen.value<0,()=>chosen.value=-1),...model.days.map(d=>button(days[d],chosen.value===d,()=>chosen.value=d))]),
      showList.value?null:detail,
      showList.value?listView(model,events,format,chosen.value,week.value,happens):!events.length?h('p',{class:'empty'},'当前条件下没有课程'):agenda.value?
        h('div',{class:'agenda'},daysList.filter(x=>x.items.length).map(x=>h('div',[
          h('h3',days[x.d]+'　'+(model.headers.get(x.d)||'')),...parts.flatMap((part,i)=>{
            const lessons=x.items.filter(e=>timeline[e.from]?.section===i)
            return lessons.length?[h('div',{class:'day-part'},h('strong',part)),...lessons.map(tile)]:[]
          })
        ]))):
        h('div',{class:'week-scroll'},h('div',{class:'week-canvas',style:{gridTemplateColumns:'66px repeat('+columns.length+',minmax(119px,1fr))',gridTemplateRows:rows.join(' ')}},cells)),
      showList.value?null:extrasTable(model.other,filter),
      ...model.notes.map(n=>h('p',n))
    ]))
  }
}
