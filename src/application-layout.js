import styles from './application-layout.css'

const compact=node=>(node?.textContent||'').replace(/\s+/g,'')
const popup='.modal,.ui-dialog,[role=dialog],.layui-layer,dialog'
const grid='.ui-jqgrid,.ui-jqgrid-view,.ui-jqgrid-pager,.ui-pg-table'
const valid=node=>node&&node!==document.body&&node!==document.documentElement
const keyFields=/^(学年|学期|校区|开课学院|开课部门|课程类别|课程归属|课程性质|课程标记|课程|课程名称|教师|教师姓名|审核状态|申请状态)[：:]?$/
const tags='input:not([type=hidden],[type=button],[type=submit],[type=checkbox],[type=radio]),select,textarea,.chosen-container,.select2-container,.ny-choice-host'
function markProjects(){
  const cards=new Set()
  for(const button of document.querySelectorAll('button,input[type=button],input[type=submit],a,.btn,[role=button]')){
    if(button.closest(grid+','+popup)||!/^报名$/.test((button.value||compact(button)).replace(/\s+/g,'')))continue
    let card=button.parentElement
    for(let i=0;i<8&&valid(card);i++,card=card.parentElement){
      const text=compact(card)
      if(card.querySelector(grid)||text.length>500)break
      if(/报名学年|报名学期/.test(text)&&/已报信息|已过报名时间|还剩余|还剩|已报人数|已报记录/.test(text)&&card.querySelectorAll('button.btn-primary,input[value="报名"]').length<=1){
        cards.add(card)
        break
      }
    }
  }
  // A wide row can contain several projects. Work from the leaves so that
  // each project's footer joins only its own heading.
  for(const card of cards){
    card.dataset.nyProject=''
    const children=[...card.children].filter(el=>!el.matches('script,style,input[type=hidden],.hidden,[hidden]'))
    if(children.length>=2){
      children.forEach((n,i)=>n.dataset.nyProjectPart=i===0?'first':i===children.length-1?'last':'middle')
    }
    for(const part of card.querySelectorAll('.panel,.panel-body,.panel-heading,.panel-footer,.well,.sl_mod,.box,.card,[data-ny-block=section]')){
      if(!part.hasAttribute('data-ny-project-part'))part.dataset.nyProjectPart='inner'
    }
    let row=card.parentElement
    for(let k=0;k<4&&valid(row);k++,row=row.parentElement){
      if(row.querySelector(grid))break
      if(row.matches('.row,.row-fluid,.project-list,.panel-group')||row.querySelectorAll('[data-ny-project]').length>1){
        row.dataset.nyProjects=''
        break
      }
    }
  }
  if(cards.size||/教学项目报名|jxrwxmbm/i.test(document.title+location.pathname)){
    const first=document.querySelector('.ui-jqgrid,.ny-table-frame')
    if(first&&!first.closest(popup)){
      first.dataset.nyProjectResults=''
      let region=first
      for(let i=0;i<5&&valid(region);i++,region=region.parentElement){
        if(region.previousElementSibling?.matches('[data-ny-projects],[data-ny-project]')||
           region.previousElementSibling?.querySelector('[data-ny-project]')){
          region.dataset.nyResultStart=''
          break
        }
      }
    }
  }
}
function markRadioGroups(){
  for(const radio of document.querySelectorAll('input[type=radio]')){
    if(radio.closest(grid+',[data-ny-notice]'))continue
    const dialog=radio.closest(popup)
    const panel=dialog||radio.closest('.form-horizontal,.form-inline,.searchbox,.form-group')||document.body
    if(!dialog&&!/替代|xskcthsq/i.test(document.title+location.pathname)&&!/(替代课程|被替代课程|计划外课程|未修读或未通过课程)/.test(compact(panel)))continue
    const wrapping=radio.closest('label')
    const linked=radio.labels?.[0]
    radio.dataset.nyAppRadio=''
    const label=wrapping||linked
    if(label)label.dataset.nyAppChoice=wrapping?'wrap':'linked'
    let container=wrapping?.parentElement||radio.parentElement
    for(let i=0;i<4&&valid(container);i++,container=container.parentElement){
      if(container.matches('.modal-body,.modal-content,form,table,tbody,.row')||container.querySelector('.ui-jqgrid,table,select,input[type=text]'))break
      const peers=[...container.querySelectorAll('input[type=radio]')]
      if(peers.length<2)continue
      if(peers.some(n=>n.name!==radio.name))break
      container.dataset.nyRadioSet=peers.every(n=>n.closest('label')&&container.contains(n.closest('label')))?'labels':'inline'
      const row=container.closest('.form-group,.form-inline,.row,.control-group')
      if(row&&row!==container&&!row.querySelector('table,.ui-jqgrid,select')&&row.querySelectorAll('input[type=radio]').length===peers.length)row.dataset.nyRadioRow=''
      break
    }
  }
}
function markQuery(){
  for(const label of document.querySelectorAll('label,.control-label,dt,th,td,.form-label,.field-label,span[class*=label]')){
    if(!keyFields.test(compact(label))||label.closest(popup+','+grid+',.ny-table-frame table[data-ny-layout=list]'))continue
    let row=label.parentElement
    for(let i=0;i<4&&valid(row);i++,row=row.parentElement){
      if(row.matches('form,.panel,.panel-body,table,tbody,fieldset,.container,.container-fluid')||row.querySelector(grid))break
      const field=[...row.querySelectorAll(tags)].find(n=>!label.contains(n))
      if(!field)continue
      let tag=label,box=field
      while(tag.parentElement!==row)tag=tag.parentElement
      while(box.parentElement!==row)box=box.parentElement
      if(tag===box||row.querySelectorAll('select').length>1||row.querySelectorAll('.control-label').length>1)break
      row.dataset.nyQueryLine=row.matches('tr')?'tr':'row'
      tag.dataset.nyQueryLabel=''
      box.dataset.nyQueryField=''
      for(const host of row.querySelectorAll('.ny-choice-host'))host.dataset.nyQueryFill=''
      break
    }
  }
  for(const title of document.querySelectorAll('.panel-heading,.panel-title,.ui-jqgrid-titlebar,.ui-jqgrid-title,.sl_title,.title-top,.header,h2,h3,h4,h5,legend,strong,div,span')){
    if(title.closest('table,'+popup+' ,#njupt-miuix'))continue
    const text=compact(title)
    if(text.length>50||!/(课程性质.*申请列表|性质修改.*列表|课程性质.*修改记录|申请记录列表)/.test(text))continue
    let line=title
    for(let i=0;i<5&&valid(line);i++,line=line.parentElement){
      if(line.matches('.ui-jqgrid-view,.ui-jqgrid,.panel,.container,.row')||line.querySelector('table,.ui-jqgrid,.ui-jqgrid-hdiv'))break
      if(line.matches('.ui-jqgrid-titlebar,.panel-heading,.sl_title')||line.nextElementSibling?.matches('.ui-jqgrid,.ui-jqgrid-hdiv,.table-responsive,.panel-body')||line.nextElementSibling?.querySelector('.ui-jqgrid,.ui-jqgrid-hdiv')){
        line.dataset.nyResultHeading=''
        if(line.nextElementSibling)line.nextElementSibling.dataset.nyAfterHeading=''
        break
      }
    }
  }
}
export function installApplicationLayout(){
  const style=document.createElement('style')
  style.textContent=styles
  document.head.append(style)
  const route=document.title+' '+location.pathname
  const projects=/教学项目报名|jxrwxmbm/i.test(route)
  const grade=/成绩课程性质修改申请|课程性质修改|cjkcxzsq/i.test(route)
  const substitute=/校内课程替代|课程替代申请|xskcthsq/i.test(route)
  const retake=document.documentElement.hasAttribute('data-ny-retake')
  if(!projects&&!grade&&!substitute&&!retake&&document.documentElement.dataset.nybiz!=='request')return
  if(projects)document.documentElement.dataset.nyRegistration=''
  if(grade)document.documentElement.dataset.nyGradeChange=''
  if(substitute)document.documentElement.dataset.nySubstitution=''
  let ticket=0
  function refresh(){
    ticket=0
    // A full-width spacer in the school markup would occupy the first grid cell.
    if(retake)for(const row of document.querySelectorAll('#searchForm>.row,#searchForm>.row>.col-md-12')){
      for(const node of [...row.childNodes])if(node.nodeType===3&&!node.textContent.trim())node.remove()
    }
    if(projects)markProjects()
    if(grade)markQuery()
    if(substitute||document.querySelector('.modal input[type=radio],.ui-dialog input[type=radio]'))markRadioGroups()
  }
  const observer=new MutationObserver(records=>{
    if(ticket)return
    if(records.some(r=>r.type==='characterData'||
        [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===3||n.nodeType===1&&!n.matches('style,script,td,th,option,.ny-dismiss')))){
      ticket=requestAnimationFrame(refresh)
    }
  })
  observer.observe(document.body,{subtree:true,childList:true,characterData:true})
  refresh()
}
