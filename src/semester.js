import {h,ref} from 'vue'
import {MiuixButton as Button} from 'miuix-vue'
const day=86400000
function parseMonday(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
  const dt=new Date(value+'T00:00:00Z')
  if(!Number.isFinite(dt.valueOf())||dt.toISOString().slice(0,10)!==value||dt.getUTCDay()!==1)return null
  return dt.valueOf()/day
}
function read(key){
  try{return typeof GM_getValue==='function'?GM_getValue(key,''):localStorage.getItem(key)||''}catch{return ''}
}
function write(key,value){
  try{
    if(typeof GM_setValue==='function')GM_setValue(key,value)
    else localStorage.setItem(key,value)
    return read(key)===value
  }catch{return false}
}
export function semesterStart(refresh){
  const editing=ref(false),draft=ref(''),error=ref(''),value=ref('')
  let key='',first=0
  function calculate(site,today){
    const date=new Date(today*day)
    const fallbackYear=date.getUTCFullYear()-(date.getUTCMonth()<7?1:0)
    const term=site.year&&site.half?[site.year,site.half]:[fallbackYear,date.getUTCMonth()<7?2:1]
    const id='semesterMonday:'+term.join('-')
    if(key!==id){
      key=id
      value.value=read(key)
      editing.value=false
    }
    first=today-((today+3)%7)
    const start=parseMonday(value.value)
    return start===null?null:Math.floor((first-start)/7)+1
  }
  const preview=()=>{
    const start=parseMonday(draft.value)
    if(start===null)return ''
    const n=(first-start)/7+1
    return n<1?'学期尚未开始':'今天是第 '+n+' 教学周'
  }
  function save(reset=false){
    const next=reset?'':draft.value
    if(!reset&&parseMonday(next)===null){error.value='请选择星期一作为第一教学周的第一天。';return}
    if(!write(key,next)){error.value='保存失败，请检查脚本存储权限。';return}
    value.value=next
    editing.value=false
    refresh()
  }
  function button(){
    return h('button',{type:'button',class:'semester-toggle','aria-expanded':editing.value,onClick:()=>{
      draft.value=value.value
      editing.value=!editing.value
      error.value=''
    }},editing.value?'取消':value.value?'修改开学日':'设置开学日')
  }
  function editor(){
    if(!editing.value)return null
    return h('div',{class:'semester-editor'},[
      h('label',[
        h('b','本学期第一天'),
        h('input',{type:'date',value:draft.value,'aria-label':'本学期第一天',required:true,
          'aria-invalid':!!error.value,onInput:e=>{draft.value=e.target.value;error.value=draft.value&&parseMonday(draft.value)===null?'开学日必须是星期一。':''}})
      ]),
      error.value?h('p',{role:'alert'},error.value):h('small',preview()||'选择第一教学周的星期一，按北京时间计算。'),
      h('div',[h(Button,{type:'primary',disabled:!draft.value||parseMonday(draft.value)===null,onClick:()=>save()},()=>'保存开学日'),
        value.value?h(Button,{onClick:()=>save(true)},()=>'恢复自动识别'):null])
    ])
  }
  return {calculate,button,editor,value}
}
