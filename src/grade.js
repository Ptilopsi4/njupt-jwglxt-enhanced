import {h,ref} from 'vue'
import {MiuixButton as Button,MiuixCard as Card} from 'miuix-vue'

const compact=s=>String(s??'').normalize('NFKC').replace(/\s+/g,'')
const value=n=>(n?.textContent||'').trim().replace(/\s+/g,' ')
const number=s=>{
  const n=compact(s).replace(/(?:学分|分)$/,'')
  return /^(?:\d+\.?\d*|\.\d+)$/.test(n)?Number(n):null
}
export function gradeFields(cols){
  const column=rx=>cols.find(c=>rx.test(compact(c.name).replace(/[：:*↕↑↓]/g,'')))
  return {
    grade:column(/^(成绩|总评成绩|最终成绩|分数|课程成绩|得分|分项成绩)$/),
    point:column(/^(绩点|课程绩点|成绩绩点)$/),
    credit:column(/^(学分|课程学分)$/),
    weighted:column(/^学分绩点$/),
    affiliation:column(/^(课程归属|课程所属|课程归属名称|课程所属名称|kcgs(mc)?)$/i),
    category:column(/^课程类别$/),
    voided:column(/^(是否成绩作废|是否作废|作废)$/),
    name:column(/^(课程名称|课程名|课程|成绩分项|成绩分项名称|分项名称|考核项目)$/),
    year:column(/^学年$/),term:column(/^学期$/),type:column(/^课程性质$/)
  }
}
export function gradeOf(row,fields){
  const field=c=>c?value(row.cells[c.index]):''
  const score=compact(field(fields.grade))
  const mark=number(score)
  const failed=mark!==null?mark<60:/^(不及格|不合格|未通过|未及格|不通过|未达标)$/.test(score)
  const voided=/^(是|1|作废|已作废|Y)$/i.test(compact(field(fields.voided)))
  const credit=number(field(fields.credit))
  let point=number(field(fields.point))
  const weighted=number(field(fields.weighted))
  if(point===null&&weighted!==null&&credit>0)point=weighted/credit
  if(point===null&&failed)point=0
  const pending=fields.grade&&/^(?:|[-—]+|尚未公布|未发布|未出分|未录入|待定|缓考|免修|免考|无成绩)$/.test(score)
  const elective=[fields.affiliation,fields.category,fields.type].some(c=>/全校任选课/.test(compact(field(c))))||!!fields.excluded?.has(row)
  const valid=!elective&&!pending&&!voided&&point!==null&&point<=5&&credit>0
  const zeroElective=elective&&number(field(fields.point))===0
  const percent=failed||zeroElective?100:point===null?0:Math.min(100,Math.max(0,(point-1)*25))
  return {failed,point,credit,valid,voided,elective,zeroElective,percent:Number(percent.toFixed(5))}
}
export function aggregate(rows,fields){
  let count=0,credits=0,weighted=0,electives=0
  for(const row of rows){
    const {valid,credit,point,elective}=gradeOf(row,fields)
    if(elective)electives++
    if(!valid)continue
    count++
    credits+=credit
    weighted+=credit*point
  }
  return {count,electives,credits:Number(credits.toFixed(4)),total:rows.length,average:credits?(weighted/credits).toFixed(2):'—'}
}

export function prepareGrades(r){
  const fields=gradeFields(r.cols)
  if(!fields.affiliation)fields.affiliation=gradeFields(r.headers||[]).affiliation
  fields.excluded=r.excluded
  if(!fields.name||!fields.grade)return
  r.breakdown=/分项|考核项目/.test(fields.name.name)
  r.gradeFields=fields
  r.title=fields.name
  r.score=fields.grade
  r.summary=aggregate(r.rows,fields)
  // A real grade grid includes a "查看" link on every row. Keep the actual
  // action bound to its row, including when the displayed order changes.
  const unsafe='select,textarea,input:not([type=hidden]),[contenteditable],table,[rowspan],[colspan]:not([colspan="1"])'
  if(r.table.querySelector(unsafe)||r.rows.some(n=>n.cells.length<=r.cols.at(-1).index))return
  const records=[]
  for(const node of r.rows){
    const actions=[]
    const values=[]
    for(const col of r.cols){
      const cell=node.cells[col.index]
      const controls=[...cell.querySelectorAll('a,button,[role=button],[onclick]')].filter(n=>!n.parentElement.closest('a,button,[role=button],[onclick]'))
      if(controls.length){
        for(const control of controls)actions.push({control,label:value(control)||control.title||col.name})
        if(/^(查看|详情|操作|成绩详情)$/.test(col.name))continue
      }
      values.push({col,name:col.name,value:value(cell)})
    }
    records.push({node,actions,values,grade:gradeOf(node,fields),content:values.map(v=>v.value).join(' ')})
  }
  r.records=records
  r.cards=true
  r.primary=!r.breakdown&&(fields.point||r.cols.length>10)?
    [fields.name,fields.year,fields.term,fields.credit,fields.grade,fields.point,fields.type].filter(Boolean):r.cols
}

function gradeLabel(item){
  if(item.grade.elective)return '全校任选课 · 未计入'
  if(item.grade.voided)return '已作废'
  if(!item.grade.valid&&!item.grade.failed)return '未计入'
  return ''
}
function nativeActions(item){
  return item.actions.map(({control,label})=>h('button',{type:'button',class:'grade-link',
    disabled:control.matches(':disabled,.disabled,[aria-disabled=true]'),
    onClick:e=>{e.stopPropagation();if(control.isConnected)control.click()}},label))
}
function fieldsList(values){
  return h('dl',values.flatMap(v=>[h('dt',v.name),h('dd',v.value||'—')]))
}
function more(item,primary){
  return item.values.filter(v=>v.value&&!primary.includes(v.col))
}
export function gradeCards(report,items){
  const primary=report.primary
  return h('div',{class:'results grade-view'},[
    h('div',{class:'records'},items.map(item=>{
      const get=col=>item.values.find(v=>v.col===col)?.value
      const other=more(item,primary)
      return h(Card,{key:item.node},()=>h('div',{class:'record'},[
        h('div',{class:'rowtitle'},[h('b',get(report.title)||'—'),
          h('strong',{class:{failed:item.grade.failed}},[h('small','成绩'),h('span',get(report.score)||'—')])]),
        fieldsList(item.values.filter(v=>primary.includes(v.col)&&v.col!==report.title&&v.col!==report.score)),
        h('div',{class:'grade-foot'},[
          other.length?h('details',[h('summary','更多信息'),fieldsList(other)]):null,
          gradeLabel(item)&&report.gradeFields.point?h('small',gradeLabel(item)):null,
          item.actions.length?h('div',{class:'grade-links'},nativeActions(item)):null
        ])
      ]))
    }))
  ])
}
export function gradeView(){
  const order=ref(''),descending=ref(false)
  const expanded=ref(new Set())
  const compare=new Intl.Collator('zh-CN',{numeric:true})
  return (report,items)=>{
    const fields=report.primary
    const sorted=items.map(item=>({...item,shown:fields.map(col=>item.values.find(v=>v.col===col)?.value||''),other:more(item,fields)}))
    const index=fields.findIndex(c=>c.name===order.value)
    if(index!==-1)sorted.sort((a,b)=>{
      const x=a.shown[index],y=b.shown[index]
      if(!x||!y)return x?-1:y?1:0
      const delta=Number.isFinite(+x)&&Number.isFinite(+y)?+x-y:compare.compare(x,y)
      return descending.value?-delta:delta
    })
    const last=sorted.some(x=>x.other.length||x.actions.length)
    return h('div',{class:'modern-results grade-view'},[
      h('div',{class:'data-scroll'},h('table',{class:'new-data grade-list','aria-label':'课程成绩'},[
        h('thead',h('tr',[
          ...fields.map((col,i)=>h('th',{scope:'col','aria-sort':index===i?descending.value?'descending':'ascending':'none'},
            h('button',{type:'button',onClick:()=>{descending.value=index===i&&!descending.value;order.value=col.name}},[col.name,h('span',index===i?descending.value?'↓':'↑':'↕')]))),
          last?h('th',{scope:'col'},'详情'):null
        ])),
        h('tbody',sorted.flatMap(item=>{
          const {node,grade,shown,other}=item
          const open=expanded.value.has(node)
          const row=h('tr',{key:node,class:['grade-row',{failed:grade.failed&&!grade.zeroElective}],style:{'--ny-fill':grade.percent+'%'},
            onClick:()=>node.isConnected&&node.click(),onDblclick:()=>node.isConnected&&node.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))},[
            ...fields.map((col,i)=>h('td',{class:col===report.score?'grade':col===report.title?'emphasis':''},
              col===report.score?h('b',shown[i]||'—'):col===report.gradeFields.point&&gradeLabel(item)?h('span',[shown[i]||'—',h('small',gradeLabel(item))]):shown[i]||'—')),
            last?h('td',h('div',{class:'grade-links'},[
              ...nativeActions(item),
              other.length?h('button',{type:'button',class:'grade-link','aria-expanded':open,onClick:e=>{
                e.stopPropagation()
                if(open)expanded.value.delete(node)
                else expanded.value.add(node)
              }},open?'收起':'更多'):null
            ])):null
          ])
          return open&&other.length?[row,h('tr',{class:'grade-details'},h('td',{colspan:fields.length+1},fieldsList(other)))]:[row]
        }))
      ]))
    ])
  }
}
export function gradeSummary(summary,scope,extra){
  const detail=summary?['计入 '+summary.count+' 门','共 '+summary.credits+' 学分',summary.total>summary.count?'另有 '+(summary.total-summary.count)+' 门未计入'+(summary.electives?'（含全校任选课 '+summary.electives+' 门）':''):''].filter(Boolean).join(' · '):''
  return h('div',{class:'grade-summary'},[
    h('div',{class:'grade-info'},[h('div',{class:'gpa-main'},[
      h('span',scope+'平均学分绩点'),h('strong',summary?.average||'—')]),
      h('small',detail||'正在读取成绩')]),
    extra
  ])
}
export function gradeSwitch(mode,change){
  return h('div',{class:'grade-switch',role:'group','aria-label':'成绩显示方式'},[['table','列表'],['cards','卡片']].map(([key,label])=>
    h(Button,{type:'default','aria-pressed':mode===key,onClick:()=>change(key)},()=>label)))
}
