import {fieldsFromText,cleanField,splitBlocks} from './course-fields.js'
import {h} from 'vue'
import {courseStyle} from './periods.js'
const clean=s=>(s||'').replace(/\s+/g,' ').trim()
const heading=/^(?:其[他它]|未排|未安排|无时间|未指定)(?:上课时间|时间)?(?:课程|课|教学任务)(?:信息|安排)?[：:\s]*/
const keys=['课程名称','任课教师','上课教室','周次','补充信息']
const fields=/((?:课程名称|课程名|课程|任课教师|授课教师|教师|老师|上课教师|上课地点|教学地点|地点|教室|场地|上课周次|周次|时间|学分|备注))\s*[:：]/g
function indexFor(label){
  if(/教师|老师/.test(label))return 1
  if(/地点|场地|教室/.test(label))return 2
  if(/周次|时间/.test(label))return 3
  if(/课程/.test(label))return 0
  return 4
}
function parseLine(raw){
  const row=['','','','','']
  const str=clean(raw).replace(heading,'').replace(/^\d+[、.]\s*/,'')
  if(!str||/^(无|无其他课程|暂无|无课|午休|晚休|备注[：:]?)$/.test(str))return null
  const tagged=fieldsFromText(str)
  if(tagged.tagged)return [tagged.name,tagged.teacher,tagged.room,tagged.weeks,tagged.more]
  const put=(i,v)=>{
    const s=clean(v).replace(/^[·、,，;；|/ ]+|[·、,，;；|/ ]+$/g,'')
    if(s)row[i]+=(row[i]?' · ':'')+s
  }
  const labels=[...str.matchAll(fields)]
  if(labels.length){
    put(0,str.slice(0,labels[0].index))
    labels.forEach((m,i)=>{
      const v=str.slice(m.index+m[0].length,labels[i+1]?.index??str.length)
      put(indexFor(m[1]),indexFor(m[1])===4?m[1]+' '+v:v)
    })
  }else{
    const pieces=str.split(/\s*[|｜/，,；;]\s*|\s+·\s+/)
    put(0,pieces.shift())
    for(const v of pieces)put(/周|节/.test(v)?3:/楼|馆|室|场|教[一二三四五六七]|[A-Z]\d/.test(v)?2:/老师|教师/.test(v)?1:4,v)
  }
  return row.some(Boolean)?row:null
}
// The condensed Zhengfang view may put all records in a single font or TD.
// A "(共 N 周)" marker belongs to one record, never to the teacher's name.
const totalPattern=/[（(]\s*共\s*(\d{1,2})\s*周\s*[）)]/g
const rangePattern=/^(?:第\s*)?\d{1,2}(?:\s*[-–—－~至]\s*\d{1,2})?(?:\s*[,，、]\s*\d{1,2}(?:\s*[-–—－~至]\s*\d{1,2})?)*\s*周(?:\s*[（(][单双]周?[）)])?/
const stripEdge=value=>value.replace(/^[\s;；|｜·、,，:/：—-]+|[\s;；|｜·、,，:/：—-]+$/g,'').trim()
const surname=/^[赵钱孙李周吴郑王冯陈蒋沈韩杨朱秦尤许何吕施张孔曹华金魏陶姜谢邹喻柏水窦章云苏潘葛范彭郎鲁韦昌马苗方俞任袁柳唐罗薛伍余米姚孟顾尹江钟徐邱高夏蔡田胡霍万段侯陆于董梁杜阮蓝季贾路娄江颜郭林刘邓洪包白石崔蒋丁曾邵熊秦严闫郝孔毛魏戴谭史傅单黎焦龚韦欧庞贺邹汤万武金侯雷龙史陶徐范卢翟汪程沈黄凌钱章朱余马任萧叶邱苏董陆柯纪郑薛邢倪施奚翁盛倪裴秦]/
function splitPerson(raw,names){
  const value=stripEdge(raw).replace(/^(?:序号)?\d+[.、]\s*/,'')
  const named=names.find(n=>value.endsWith(n))
  if(named)return [stripEdge(value.slice(0,-named.length)),named]
  const explicit=value.match(/^(.+?)(?:[|｜/·,，:：\s]+|(?:任课)?教师\s*[:：]?)\s*([\u3400-\u9fff]{2,5}(?:[、,，][\u3400-\u9fff]{2,5})*)$/)
  if(explicit)return [stripEdge(explicit[1]),explicit[2]]
  // Prefer explicit boundaries, including a roman numeral or a closing bracket.
  const boundary=value.match(/^(.+(?:[）)A-Za-z0-9Ⅰ-Ⅻ]))([\u3400-\u9fff]{2,4})$/)
  if(boundary)return [boundary[1],boundary[2]]
  for(const size of [3,2]){
    const end=value.slice(-size)
    if(value.length>=size+2 && surname.test(end) && /^[\u3400-\u9fff]+$/.test(end))return [value.slice(0,-size),end]
  }
  return [value,'']
}
function condensed(block,lines){
  const source=lines.join(' · ').replace(heading,'')
  const matches=[...source.matchAll(totalPattern)]
  if(!matches.length)return []
  const teachers=[...block.querySelectorAll('[title],[aria-label],[data-original-title],.jsxm,.jsmc,.teacher')].filter(n=>n.matches('.jsxm,.jsmc,.teacher')||/老师|教师|授课人/.test(n.title||n.getAttribute('data-original-title')||n.getAttribute('aria-label'))).map(n=>cleanField(n.textContent)).filter(Boolean)
  const rows=[]
  let start=0
  for(const [i,mark] of matches.entries()){
    let prefix=stripEdge(source.slice(start,mark.index)).replace(/^无(?=[\s·|｜/；;]|[\u3400-\u9fff])/,'')
    const before=prefix.match(/(?:第?\d{1,2}[-~–至]\d{1,2}周)\s*$/)?.[0]
    if(before)prefix=stripEdge(prefix.slice(0,-before.length))
    const [title,teacher]=splitPerson(prefix,teachers)
    start=mark.index+mark[0].length
    let tail=source.slice(start,matches[i+1]?.index||source.length)
    const leading=tail.match(/^[\s·,，;；|｜/：:－-]*(?:周次\s*[:：]?\s*)?/)?.[0]||''
    start+=leading.length
    tail=tail.slice(leading.length)
    const week=tail.match(rangePattern)?.[0]||''
    start+=week.length
    let room=''
    const rest=source.slice(start,matches[i+1]?.index||source.length)
    const loc=rest.match(/^[\s·,，;；|｜/：:－-]*(?:无|未排|((?:仙林|三牌楼|教室[：:])[^·|｜/；;]*?)(?=[·|｜/；;]|$))/)
    if(loc){room=clean(loc[1]);start+=loc[0].length}
    if(title)rows.push([title,teacher,room,week||before||'', '共'+mark[1]+'周'])
  }
  return rows
}

export function supplementalRows(cells,readLines){
  const rows=[]
  let pending=[]
  const flush=()=>{
    const parsed=parseLine(pending.join(' · '))
    if(parsed)rows.push(parsed)
    pending=[]
  }
  for(const cell of new Set(cells)){
    if(!cell)continue
    const table=cell.querySelector('table')
    if(table){
      const labels=[...table.rows[0]?.cells||[]].map(c=>clean(c.textContent))
      const hasHeader=labels.some(t=>/课程名|课程代码|教师|教室/.test(t))
      for(const tr of [...table.rows].slice(hasHeader?1:0)){
        const row=['','','','','']
        for(const [i,td] of [...tr.cells].entries()){
          const value=clean(td.textContent)
          if(!value)continue
          const k=hasHeader?indexFor(labels[i]||''):i===0?0:4
          row[k]+=(row[k]?' · ':'')+(k===4&&labels[i]&&hasHeader?labels[i]+' ':'')+value
        }
        if(row.some(Boolean))rows.push(row)
      }
      continue
    }
    const chunks=[...cell.querySelectorAll('.kbcontent,li,[data-course]')].filter(el=>!el.querySelector('.kbcontent,li,[data-course]'))
    for(const block of chunks.length?chunks:[cell]){
      const lines=readLines(block).map(t=>t.replace(heading,'').trim()).filter(Boolean)
      if(!lines.length)continue
      const records=condensed(block,lines)
      if(records.length){rows.push(...records);continue}
      if(fieldsFromText(lines.join(' · ')).tagged){
        for(const lineset of splitBlocks(lines)){
          const entry=parseLine(lineset.join(' · '))
          if(entry)rows.push(entry)
        }
        continue
      }
      const titles=[...block.querySelectorAll('.title,.kcmc,.course-name,[title="课程名称"]')]
      if(titles.length>1){
        const all=[...block.querySelectorAll('.title,.kcmc,.course-name,[title]')]
        let entry
        for(const el of all){
          if(titles.includes(el)){
            if(entry)rows.push(entry)
            entry=[clean(el.textContent),'','','','']
          }else if(entry&&el.title){
            const i=indexFor(el.title)
            const v=cleanField(el.textContent)
            if(v&&i)entry[i]+=(entry[i]?' · ':'')+(i===4?el.title+' ':'')+v
          }
        }
        if(entry)rows.push(entry)
        continue
      }
      const titled=[...block.querySelectorAll('[title]')].filter(el=>/教师|老师|地点|教室|周次/.test(el.title))
      if(titled.length && !titled.some((a,i)=>titled.slice(0,i).some(b=>b.title===a.title))){
        const row=['','','','','']
        row[0]=clean(block.querySelector('.title,.kcmc,[title="课程名称"]')?.textContent||readLines(block)[0]).replace(heading,'')
        for(const field of titled){
          const i=indexFor(field.title)
          const v=cleanField(field.textContent)
          if(v)row[i]+=(row[i]?' · ':'')+v
        }
        if(row[0]){rows.push(row);continue}
      }
      for(const source of lines){
        for(const part of source.split(/[;；]\s*(?=课程(?:名|名称)?[：:]|[\u4e00-\u9fff]{2,}(?:[（(]|[|｜]))/)){
          let line=clean(part).replace(heading,'')
          if(!line)continue
          if(/^[-—─━_]{3,}$/.test(line)){flush();continue}
          if(pending.length && !/^(?:教师|任课|授课|上课|周次|地点|教室|老师|场地|学分|备注|时间|教学地点|[（(]?\d+[-~至]\d+周)/.test(line))flush()
          pending.push(line)
        }
      }
      flush()
    }
  }
  return rows.filter(r=>r.some(Boolean))
}
export function extrasTable(rows,filter){
  if(!rows.length)return null
  const shown=rows.filter(r=>r.join(' ').toLowerCase().includes(filter.trim().toLowerCase()))
  return h('div',{class:'extra-area'},[
    h('div',{class:'data-title'},[h('b','其他课程'),h('small',shown.length+' 门')]),
    h('div',{class:'data-scroll'},h('table',{class:'new-data other-courses'},[
      h('thead',h('tr',keys.map(t=>h('th',{scope:'col'},t)))),
      h('tbody',shown.map(r=>h('tr',r.map((v,i)=>h('td',i===0?{class:'class-name',style:courseStyle(v)}:{},v||'—')))))
    ]))
  ])
}
