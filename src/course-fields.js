import {h} from 'vue'
const trim=value=>String(value||'').replace(/[\s·]+/g,' ').trim()
const clean=value=>trim(value).replace(/^[，,；;|：:\s]+|[，,；;|：:\s]+$/g,'')
const labels='授课教师|任课教师|上课教师|教师姓名|教师|老师|授课人|教学场所|上课教室|上课地点|教室|场地|地点|课程类型|课程性质|课程名称|课程名|学分|周次|教学班|校区|学时|备注|考核方式'
const suffix=new RegExp('[【\\[]([^【】\\[\\]]+)[】\\]](?:[\\s·]*[（(]?('+labels+')[)）]?)','gu')
const weekPattern=/(?:第\s*)?\d{1,2}(?:\s*[-~—－至]\s*\d{1,2})?(?:[,，、]\s*\d{1,2}(?:\s*[-~—－至]\s*\d{1,2})?)*\s*周(?:\s*[（(]?[单双](?:周)?[）)]?)?/g
export function fieldsFromText(value){
  const raw=String(value||'').replace(/[\r\n\t\u3000]+/g,' · ').replace(/ {2,}/g,' · ').trim()
  const slots={room:[],teacher:[],name:[],weeks:[],more:[]}
  if(/(?:课程名称|任课教师|教师|地点|教室|课程名)\s*[:：]/.test(raw))return {tagged:false,room:'',teacher:'',name:'',weeks:'',more:''}
  let remainder=raw.replace(suffix,(whole,v,label)=>{
    const key=/教师|老师|授课人/.test(label)?'teacher':/地点|教室|教学场所|场地/.test(label)?'room':/^课程名/.test(label)?'name':label==='周次'?'weeks':'more'
    slots[key].push(key==='more'?label+' '+clean(v):clean(v))
    return ' '
  })
  const weeks=[...remainder.matchAll(weekPattern)].map(m=>m[0].trim())
  // Campus text can be plain text, with the label immediately after the value.
  // Split on the period/week and field boundaries before removing whitespace.
  const timePart=/[（(]?\s*第?\s*\d+(?:\s*[-–—－至]\s*\d+)?\s*节\s*[)）]?/g
  let body=remainder.replace(weekPattern,'\n').replace(timePart,'\n').trim()
  const postfix=/(?:[（(]\s*)?(任课教师|授课教师|上课教师|教师姓名|教师|授课人|上课地点|上课教室|教学场所|地点|教室|场地|课程性质|课程类型|学分|学时|校区|教学班)(?:\s*[)）])?(?!\s*[:：])/g
  const fragments=[]
  let cursor=0
  for(const match of body.matchAll(postfix)){
    const label=match[1]
    const key=/教师|老师|授课人/.test(label)?'teacher':/地点|教室|教学场所|场地/.test(label)?'room':'more'
    let item=body.slice(cursor,match.index)
    cursor=match.index+match[0].length
    const fields=item.split(/[\n·]+/).map(clean).filter(Boolean)
    if(!fields.length)continue
    item=fields.pop()
    fragments.push(...fields)
    if(key==='teacher' && !/^(?:[\u3400-\u9fff·、,， /]{2,24}|[a-zA-Z .-]+)$/.test(item)){
      const end=item.match(/(?:^|\s)([\u3400-\u9fff]{2,5})$/)
      if(end&&end.index){fragments.push(item.slice(0,end.index));item=end[1]}
    }
    if(key==='more' && label==='学分'){
      const credit=item.match(/\d+(?:\.\d+)?$/)
      if(credit&&credit.index){fragments.push(item.slice(0,credit.index));item=credit[0]}
    }
    if(item)slots[key].push(key==='more'?label+' '+item:item)
  }
  fragments.push(body.slice(cursor))
  const title=clean(fragments.join(' ').replace(/^\d+[.、]\s*/,''))

  const collect=key=>[...new Set(slots[key])].join('、')
  return {teacher:collect('teacher'),room:collect('room'),weeks:collect('weeks')||weeks.join('、'),name:collect('name')||title,more:slots.more.join(' · '),tagged:Object.values(slots).some(a=>a.length)}
}
export function cleanField(value){
  return clean(value).replace(/^[【\[]/,'').replace(/[】\]]\s*[（(]?(?:教室|教师|地点|老师)?[）)]?$/,'').trim()
}
export function courseIcon(type){
  const pin=type==='room'
  return h('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.9,'stroke-linejoin':'round','stroke-linecap':'round',role:'img','aria-label':pin?'教室':'教师'},[
    h('path',{d:pin?'M20 10c0 5.4-8 12-8 12s-8-6.6-8-12a8 8 0 1 1 16 0Z':'M4 21c0-4.6 3.5-7 8-7s8 2.4 8 7'}),
    h('circle',{cx:12,cy:pin?10:7,r:pin?2.8:4})
  ])
}

// Split only at a real divider or at a second course with its own schedule.
// A teacher after a room can be a standalone text node with no visible label.
const timeLine=/(?:第\s*)?\d{1,2}(?:\s*[-~－–—至]\s*\d{1,2})?\s*(?:节|周)/
const separator=/^(?:[-—─━_=]{3,}|[＊*]{3,})$/
const detailLine=/^(?:周次|校区|地点|教室|教学班|学分|教师|课程类型|课程性质|任课教师|上课地点|备注|上课时间)\s*[:：]|(?:教室|场地|地点|任课教师|授课教师|教师|老师|学分|课程类型|课程性质|教学班|校区|周次)[）)]?$/
export function splitBlocks(lines){
  const blocks=[]
  let buf=[]
  const flush=()=>{if(buf.length)blocks.push(buf);buf=[]}
  const tokens=lines.flatMap(line=>line.split(/[；;]\s*(?=[^；;])/)).map(t=>t.replace(/^\s+|\s+$/g,'')).filter(Boolean)
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i], next=tokens[i+1]||''
    if(separator.test(token)){flush();continue}
    const finished=buf.some(t=>timeLine.test(t)||detailLine.test(t))
    const namedStart=buf.length>0 && fieldsFromText(buf.join(' · ')).tagged && /(?:教师|学分|课程类型|课程性质)/.test(next) && !detailLine.test(token) && !timeLine.test(token) && !/^(?:[\d.]+|必修|选修|限选|任选|无|未排)$/.test(token) && !/教室|地点|场地/.test(buf.at(-1))
    const nextTitle=/^(?:课程名称|课程名)\s*[:：]/.test(token)||/】[（(]?课程名/.test(token)
    const starts=nextTitle||(!detailLine.test(token)&&!timeLine.test(token)&&timeLine.test(next)&&
      !/^(?:仙林|三牌楼|未排|待定|无|第\d+周)/.test(token))
    if(buf.length&&finished&&(starts||namedStart))flush()
    buf.push(token)
  }
  flush()
  return blocks
}

const plainRoom=/^(?:(?:仙林|三牌楼|锁金村|鼓楼|江宁|校外|线上|本部|校区)\s*)?(?:未排|待定|无|.*(?:教室|教学楼|教[一二三四五六七八九十0-9]|实验室|报告厅|操场|体育馆|机房|会议室|楼|馆|球场|[A-Z]\d?[-－]\d+).*)$/
const plainName=/^[\u3400-\u9fff]{2,5}(?:[、,，/]\s*[\u3400-\u9fff]{2,5})*$/
export function inferMeeting(lines,info){
  const rest=lines.slice(1).flatMap(s=>s.split(/[·\t\u3000]/)).map(clean).filter(Boolean)
  const roomPart=rest.find(t=>plainRoom.test(t)&&!timeLine.test(t))||rest.find(t=>/^(仙林|三牌楼|锁金村|鼓楼|江宁|校外|线上)\s+\S+/.test(t))
  const teacher=rest.find(t=>plainName.test(t)&&t!==roomPart&&!/^(?:教室|未排|教师|任课教师|校区|无|未知|未定|学分|必修|选修|限选|任选|考查|考试|待定|课程性质|课程类型|实验|实践|理论|线上|线下|仙林|三牌楼)$/.test(t))
  const cleanLabel=t=>cleanField(t).replace(/(?:[（(]?(?:教室|教学场所|地点|任课教师|授课教师|教师)[）)]?)$/,'').trim()
  return {room:cleanLabel(info.room||roomPart||''),teacher:cleanLabel(info.teacher||teacher||'')}
}
