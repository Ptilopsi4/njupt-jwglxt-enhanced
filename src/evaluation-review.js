// Read the school's visible form only. Do not infer scores from option positions.
const compact=node=>(node?.innerText||'').normalize('NFKC').replace(/\s+/g,'')
const visible=node=>node?.getClientRects().length&&getComputedStyle(node).visibility!=='hidden'
const score=value=>{
  const number=value.replace(/^\((.+)\)$/,'$1').match(/^(?:(?:本次)?(?:评价|评教|总)?分(?:数)?[:为]?)?(\d+(?:\.\d+)?)分?$/)
  return number?Number(number[1]):null
}

function roster(){
  const excellent=[],regular=[]
  for(const row of document.querySelectorAll('[data-ny-eval-grid] tr.jqgrow')){
    if(!visible(row))continue
    const cells=[...row.cells].filter(visible)
    const field=pattern=>compact(cells.find(c=>pattern.test(c.dataset.nyEvalLabel||'')))
    const category=field(/^(?:教师类别|教师类型|评价对象类别|评教类别)$/)
    const target=/^优秀(?:教师)?$/.test(category)?excellent:/^(?:一般|普通)(?:教师)?$/.test(category)?regular:null
    if(!target)continue
    const status=field(/状态/)
    const saved=/^(已保存|已提交|已评|评价完成|已完成)$/.test(status)
    const pending=/^(未评|未评价|未保存|待评价|待评|未完成|评教中)$/.test(status)
    target.push({pending,points:saved?score(field(/^(?:评价分数|评教分数|评价得分|评教得分|总分)$/)):null})
  }
  return {excellent,regular}
}

export function evaluationReview(groups){
  const messages=[]
  const answers=groups.map(g=>g.find(input=>input.checked))
  const missing=answers.filter(a=>!a).length
  const labels=answers.map(a=>(a?.labels?.[0]?.textContent||a?.getAttribute('aria-label')||'').trim())
  if(missing)messages.push('当前表单还有 '+missing+' 道单选题未选。')
  else if(labels.length>1&&labels[0]&&new Set(labels).size===1)messages.push('所有单选题都选了同一项，请逐题核对。')
  else messages.push('当前表单的单选题已填完。')
  const {excellent,regular}=roster()
  const pending=excellent.filter(item=>item.pending).length
  if(pending)messages.push('本页还有 '+pending+' 条优秀教师评价待完成或保存，请先处理。')
  const excellentScores=excellent.map(item=>item.points).filter(n=>n!==null)
  const regularScores=regular.map(item=>item.points).filter(n=>n!==null)
  if(excellentScores.length&&regularScores.length&&Math.min(...excellentScores)<=Math.max(...regularScores)){
    messages.push('本页已保存的优秀教师最低分未高于一般教师最高分，请核对。')
  }
  const panel=groups[0]?.[0]?.closest('.panel-pjdx')
  const heading=panel?.querySelector('.panel-heading')
  const rule=compact(heading)
  if(/优秀教师最低分/.test(rule)&&/本次评[价教]分(?:数)?(?:必须|须|应)低于/.test(rule)){
    const limit=rule.match(/优秀教师最低分(?:数)?[为是:]*\(?(\d+(?:\.\d+)?)(?![\d.])/)
    const total=score(compact(heading.querySelector('.xspjSum')))
    if(!limit)messages.push('未读取到优秀教师最低分，请先确认优秀教师评价均已保存。')
    else if(missing||total===null)messages.push('本次评分须低于学校显示的 '+limit[1]+' 分。')
    else messages.push('当前 '+total+' 分，'+(total<Number(limit[1])?'低于':'未低于')+'学校显示的优秀教师最低分 '+limit[1]+' 分。')
  }else if(!excellent.length||excellent.some(x=>x.points===null)||!regular.length||regular.some(x=>x.points===null)){
    messages.push('本页的教师类别或分数不全，暂时无法核对两组分数。')
  }
  return messages
}
