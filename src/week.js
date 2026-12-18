import {weeklyURL,readDatedWeek} from './weekly-grid.js'
import {enrichCalendar} from './course-list.js'
import {semesterStart} from './semester.js'
import {h,ref,shallowRef} from 'vue'
import {MiuixCard as Card,MiuixButton as Button} from 'miuix-vue'
import {parseTimetable} from './calendar.js'
import {courseStyle,scheduleEditor} from './periods.js'
import {courseIcon} from './course-fields.js'

const days=['周一','周二','周三','周四','周五','周六','周日']
const dayMs=86400000
const chinaDay=()=>Math.floor((Date.now()+8*3600000)/dayMs)
const monday=day=>day-((day+3)%7)
const dateText=n=>{
  const date=new Date(n*dayMs)
  return (date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日'
}
const text=el=>String(el?.value||el?.textContent||'').trim()
const get=(doc,s)=>text(doc.querySelector(s))
const weekNum=t=>{
  const n=Number(String(t||'').trim().match(/^(?:第\s*)?(\d{1,2})(?:\s*(?:教学)?周)?$/)?.[1])
  return n>0&&n<=32?n:0
}
function dayNumber(s){
  const match=String(s||'').match(/(20\d{2})[-年/.](\d{1,2})[-月/.](\d{1,2})/)
  if(!match)return null
  return Date.UTC(+match[1],+match[2]-1,+match[3])/dayMs
}
function term(doc,home){
  const values=home?'#dqxn,#dqxnm,[name=dqxnm],#xnm,input[name=xnm]':'#xnm,select[name=xnm],input[name=xnm],#xn'
  const sem=home?'#dqxq,#dqxqm,[name=dqxqm],#xqm,input[name=xqm]':'#xqm,select[name=xqm],input[name=xqm],#xq'
  const raw=get(doc,values).match(/20\d{2}/)?.[0]
  const code=get(doc,sem)
  const part=({'3':1,'12':2,'16':3,'1':1,'2':2,'一':1,'二':2})[code]
  const banner=[...doc.querySelectorAll('.index_xl,.index_grxx,.current-term,.semester,.term-info,.kb-title,.xnxq,.term-name,.navbar-header,.school-calendar')].map(text).join(' ')
  const label=banner.match(/(20\d{2})\s*[-—–]\s*20\d{2}\s*(?:学年)?\s*[-第]?\s*([12一二])\s*(?:学期)?/)
  const year=Number(raw||label?.[1])
  const half=part||({'一':1,'二':2,'1':1,'2':2})[label?.[2]]
  return {year,half}
}
function timeInfo(doc,today){
  const site=term(doc,true)
  const current=doc.querySelector('[data-current-week],[data-teaching-week]')
  let week=weekNum(current?.dataset.currentWeek||current?.dataset.teachingWeek)
  const sources='#dqzc,#dqz,#dqjxz,#currentWeek,#jxz,#jxz_zc,[name=dqzc],[name=dqjxz],.current-week,.currentWeek,.index_xl,.index_grxx,.school-calendar,.index_rctx,.index_xq,.index_kb,.navbar-header,.calendar-today,.week-now,[data-week].today'
  const candidates=[...doc.querySelectorAll(sources)]
  for(const el of candidates){
    if(week)break
    const content=text(el)
    week=weekNum(el.dataset.week||content)||weekNum(content.match(/(?:当前|本周|今天|现在|教学周)[^\d]{0,8}(\d{1,2})\s*(?:教学)?周/)?.[1])
    if(!week && (content.match(/第\s*\d+\s*周/g)||[]).length===1)week=weekNum(content.match(/第\s*(\d{1,2})\s*周/)?.[1])
  }
  if(!week){
    const start=dayNumber(get(doc,'#xqksrq,#kxrq,#xqkssj,#xqksrqStr,[name=xqksrq],#firstWeekStart')||doc.querySelector('[data-first-monday]')?.dataset.firstMonday)
    if(start!=null)week=weekNum(1+(monday(today)-monday(start))/7)
  }
  return {...site,week}
}
function currentTerm(actual,site,today){
  if(!actual.year||!actual.half)return false
  const d=new Date(today*dayMs),month=d.getUTCMonth()+1,year=d.getUTCFullYear()
  if(site.year && site.year!==actual.year || site.half&&site.half!==actual.half)return false
  if(actual.year!==year && actual.year!==year-1)return false
  if(actual.half===1)return actual.year===year&&month>=8 || actual.year===year-1&&month<=2
  if(actual.half===2)return actual.year===year-1&&month>=1&&month<=8
  return actual.year===year-1&&month>=6&&month<=9
}
export function weekMatch(raw,week){
  const value=String(raw||'').normalize('NFKC').replace(/\s/g,'').replace(/[～~—－–至]/g,'-')
  if(!week||!value)return false
  if(/^(?:每周|全周|全部周|每星期)$/.test(value))return true
  const chunks=value.split(/[,，、;；\/]/).filter(Boolean)
  const common=chunks.length>1 && chunks.slice(0,-1).every(s=>!/[单双周]/.test(s))?value.match(/[单双]/)?.[0]:''
  return chunks.some(piece=>{
    const parity=piece.match(/[单双]/)?.[0]||common
    if(parity==='单'&&week%2===0||parity==='双'&&week%2===1)return false
    const stripped=piece.replace(/[第周()单双]/g,'')
    if(!stripped&&parity)return true
    const range=stripped.match(/^(\d{1,2})(?:-(\d{1,2}))?$/)
    return !!range && week>=+range[1] && week<=+(range[2]||range[1])
  })
}
function sourceURL(items){
  const row=items.find(r=>/个人课表|学生课表|我的课表/.test(r.title)&&!/按周次/.test(r.title))
  if(!row)return null
  const node=row.node
  for(const raw of [node.getAttribute('href'),node.dataset.url,node.dataset.href,node.getAttribute('data-dyym'),node.closest('[data-url]')?.dataset.url]){
    if(!raw||!/^\/?(?:[.\w/-]*\/)?xskbcx_cxXskbcxIndex\.html(?:\?|$)/i.test(raw.replace(location.origin,'')))continue
    const u=new URL(raw.startsWith('kbcx/')?'/'+raw:raw,location.href)
    if(u.origin===location.origin)return u.href
  }
  if(location.hostname==='jwglxt.njupt.edu.cn')return new URL('/kbcx/xskbcx_cxXskbcxIndex.html',location.origin).href
  return null
}
export function dashboard(root,items,go){
  const today=ref(chinaDay()),selected=ref(-1),snapshot=shallowRef(null),photo=ref('')
  const state=ref('正在读取教学周…'),schedule=scheduleEditor()
  const manual=semesterStart(refresh)
  let pending=0,frame,frameObserver,lastSource='',weekBase=null,delayed,stale=false
  let datedRequest
  const observe=()=>{clearTimeout(pending);pending=setTimeout(refresh,150)}
  function refresh(){
    if(window!==window.top||!root.host.isConnected)return
    const current=chinaDay()
    today.value=current
    const first=monday(current)
    const profile=document.querySelector('.index_grxx img,.profile img,img#userPhoto,img#photo,img#js_headPhoto,.user-photo img,img[src*="getPic"],img[src*="getStudent"]')||document.querySelector('.user-info img,.navbar-right img.avatar,.navbar-right .dropdown-toggle img,.navbar-user img,img[alt*="头像"]')
    const src=profile?.currentSrc||profile?.getAttribute('src')
    photo.value=src && (/^data:image\/(?:png|jpeg|webp|gif|svg\+xml)/i.test(src)||/^https?:/.test(profile.src)&&new URL(profile.src).origin===location.origin)?profile.src:''
    let now=timeInfo(document,current)
    let doc=document
    let tables=[...doc.querySelectorAll('table.timetable,table.timetable1,table#kbtable,table.kbtable,table[data-week-schedule]')]
    const datedURL=weeklyURL(items.value)
    const override=manual.calculate(now,current)
    const identity=[datedURL,current,override].join('|')
    if(datedRequest?.identity!==identity){
      datedRequest?.controller.abort()
      datedRequest=null
      if(datedURL&&(override===null||override>0)){
        const request={identity,controller:new AbortController(),waiting:true}
        datedRequest=request
        readDatedWeek(root,datedURL,current,override,request.controller.signal).then(value=>{request.value=value})
          .catch(()=>{request.value=null}).finally(()=>{
            request.waiting=false
            if(datedRequest===request)observe()
          })
      }
    }
    const byDate=datedRequest?.value
    const url=byDate||datedRequest?.waiting?null:sourceURL(items.value)
    if(!url&&frame){
      frameObserver?.disconnect()
      frame.remove()
      frame=null
      lastSource=''
    }
    if(!tables.length&&url&&url!==lastSource&&window===window.top){
      lastSource=url
      frameObserver?.disconnect()
      frame?.remove()
      frame=document.createElement('iframe')
      frame.name='ny-week-source'
      frame.title='本周课表数据'
      frame.setAttribute('aria-hidden','true')
      frame.tabIndex=-1
      frame.style.cssText='position:fixed;width:1280px;height:900px;left:-200vw;top:0;visibility:hidden;pointer-events:none;border:0'
      frame.addEventListener('load',()=>{
        try{
          const child=frame.contentDocument
          if(!child?.body||child.location.origin!==location.origin)return
          frameObserver?.disconnect()
          frameObserver=new MutationObserver(observe)
          frameObserver.observe(child.body,{childList:true,subtree:true,characterData:true})
          observe()
        }catch{}
      })
      frame.src=url
      root.appendChild(frame)
    }
    try{
      if(!tables.length && frame?.contentDocument?.body){
        doc=frame.contentDocument
        tables=[...doc.querySelectorAll('table.timetable,table.timetable1,table#kbtable,table.kbtable')]
      }
    }catch{}
    if(doc!==document&&!now.week){
      const frameInfo=timeInfo(doc,current)
      if(currentTerm(term(doc,false),now,current))now.week=frameInfo.week
    }
    if(weekBase!==null&&weekBase!==first){stale=snapshot.value?.week||0;weekBase=first;selected.value=-1}
    if(stale&&now.week&&now.week!==stale)stale=false
    if(weekBase===null)weekBase=first
    if(stale){now.week=0}
    const actual=doc===document?now:term(doc,false)
    const manualWeek=override
    const weekValue=manualWeek===null?(byDate?.week||now.week):manualWeek>0?manualWeek:0
    const dated=tables.find(t=>{
      const start=dayNumber(t.dataset.weekStart||'')
      return start!==null&&monday(start)===first
    })
    const verified=currentTerm(actual,now,current)||!!(manualWeek>0&&!actual.year&&!actual.half&&doc===document)
    const data=byDate?.data||(dated?[dated]:tables).filter(t=>!t.closest('.tab-pane:not(.active)')).map(parseTimetable).filter(Boolean).sort((a,b)=>b.events.length-a.events.length)[0]
    let rows=[]
    if(manualWeek!==null && manualWeek<1)state.value='学期尚未开始'
    else if(datedRequest?.waiting&&!tables.length)state.value='正在核对学校教学周…'
    else if(!weekValue)state.value=stale?'教学周已变化，请刷新教务首页':'暂未确认当前教学周'
    else if(!verified&&!dated&&!byDate)state.value='暂未确认当前学期'
    else if(!data)state.value='暂未读取到本学期课表'
    else{
      if(!data.fromList&&!data.datedGrid)enrichCalendar(data,doc)
      const timing=schedule(data)
      rows=data.events.filter(e=>weekMatch(e.weeks,weekValue)||(!e.weeks&&(byDate||dated===data.table))).map(e=>({
        title:e.title,from:e.from,to:e.to,d:e.d,room:e.room,teacher:e.teacher,
        time:timing.format(e.from,e.to),ref:timing.timeline[e.from]?.reference||timing.timeline[e.to]?.reference
      })).sort((a,b)=>a.d-b.d||a.from-b.from)
      state.value=rows.length?'':data.events.some(e=>!e.weeks)?'课程周次不完整，暂未确认本周安排':'本周没有排课'
    }
    snapshot.value={week:weekValue,first,rows}
  }
  const monitor=new MutationObserver(rs=>{
    if(rs.some(r=>r.target.closest?.('#dqzc,.current-week,.index_xl,.index_grxx,table.timetable,.navbar-right,[data-teaching-week],[data-current-week]')||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('img,table,.index_grxx,#dqzc,.current-week,iframe,[data-teaching-week],[data-current-week]')||n.querySelector('img,table,#dqzc,.current-week,[data-teaching-week],[data-current-week]')))))observe()
  })
  if(window===window.top){
    monitor.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-current-week','src','data-teaching-week','value'],characterData:true,childList:true})
    window.addEventListener('pageshow',observe)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)observe()})
    const clock=()=>{
      clearTimeout(delayed)
      delayed=setTimeout(()=>{refresh();clock()},dayMs-((Date.now()+8*3600000)%dayMs)+1000)
    }
    clock()
  }

  const render=()=>{
    const view=snapshot.value||{week:0,first:monday(today.value),rows:[]}
    const active=today.value-view.first
    const route=items.value.find(r=>/个人课表|学生课表|我的课表/.test(r.title))
    const list=view.rows.filter(e=>selected.value<0||selected.value===e.d)
    return h('div',{class:'weekly'},[
      h('div',{class:'week-title'},[h('b','本周课表'),manual.button(),route?h('button',{type:'button',onClick:()=>go(route)},'完整课表 ›'):null]),
      h(Card,{},()=>h('div',{class:'week-box'},[
        manual.editor(),
        h('div',{class:'today-label'},[h('strong',view.week?'第 '+view.week+' 教学周':'教学周待确认'),h('span',dateText(today.value)+' · '+days[active])]),
        manual.value.value?h('small',{class:'start-note'},'开学日 '+manual.value.value):null,
        h('div',{class:'week-pick'},days.map((day,i)=>h('button',{class:[{today:active===i}],type:'button','aria-pressed':selected.value===i,onClick:()=>selected.value=selected.value===i?-1:i},[day,h('b',String(new Date((view.first+i)*dayMs).getUTCDate())),h('i',{class:view.rows.some(e=>e.d===i)?'has':'blank'})]))),
        h('div',{class:'week-total'},[h('span',selected.value<0?'本周安排':days[selected.value]+'安排'),h('small',list.length+' 次课'),selected.value>=0?h('button',{type:'button',onClick:()=>selected.value=-1},'显示整周'):null]),
        state.value||!list.length?h('p',{class:'week-empty'},state.value||'当天没有排课'):null,
        ...days.flatMap((d,i)=>{
          const day=list.filter(e=>e.d===i)
          return day.length?[h('div',{class:'week-day'},[d,'　',dateText(view.first+i),i===active?h('small','今天'):null]),...day.map(e=>h('div',{class:'week-course',style:courseStyle(e.title)},[
            h('div',{class:'when'},[h('b',e.from===e.to?'第 '+e.from+' 节':e.from+'–'+e.to+' 节'),h('small',e.time+(e.ref?' *':''))]),
            h('div',{class:'what'},[h('b',e.title),h('div',[courseIcon('room'),e.room||'地点待定',courseIcon('teacher'),e.teacher||'教师待定'])])
          ]))]:[]
        }),
        list.some(e=>e.ref)?h('small','* 参考时间，可在完整课表校正'):null
      ]))
    ])
  }
  return {refresh,render,photo}
}
