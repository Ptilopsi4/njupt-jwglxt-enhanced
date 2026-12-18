const {chromium}=require(process.env.PW_PATH||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const base='<style>*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui}.panel{background:white}.row{margin:0 -10px}.row:after{content:"";display:table;clear:both}.col-md-4{float:left;width:33.333%;padding:0 10px}.panel-body,.panel-footer{border-radius:20px}.panel-footer{height:92px}.duo{display:flex;align-items:center;justify-content:space-between}.ui-jqgrid-titlebar{height:32px;overflow:visible}.ui-jqgrid-title{position:absolute;left:20px;top:24px}.ui-jqgrid{width:620px}.ui-jqgrid-htable,.ui-jqgrid-btable{border-collapse:collapse;table-layout:fixed;width:620px}td,th{padding:8px}.modal{z-index:1050}.modal-dialog{top:480px;left:0;position:absolute}.modal-backdrop{background:#123;opacity:.4;position:fixed;inset:0;z-index:1040}.col-md-6{float:left;width:50%;padding-inline:15px}.form-group:before,.form-group:after{content:"";display:table}.form-group:after{clear:both}.radio-inline{position:relative;display:inline-block;padding:0 0 0 18px;margin:0 5px}.radio-inline input{position:absolute;margin-top:6px;margin-left:-21px}.control-label{float:left;width:35%;line-height:16px;text-align:right}.col-sm-8{float:left;width:65%}.query-panel .form-group{margin:0;height:42px}.query-panel .chosen-single{display:block;text-decoration:none;color:#41516a}.data-wrap{display:grid;grid-template-columns:minmax(260px,25%) minmax(0,1fr);gap:24px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0 16px}.grid-box{margin-bottom:14px}.table-caption{height:26px;overflow:hidden}.panel-heading{height:34px}.side{padding-right:0}.area{display:grid;grid-template-columns:1fr 1fr;gap:8px}.area>*{width:100%}.cols input{width:100%}.query-panel .panel-heading{height:auto}</style>'
function grid(title='',head=['操作','申报类型','审核状态','流程跟踪','报名学年','报名学期','课程名称','任课教师','申请原因','备注'],rows=[]){
 return '<div class="ui-jqgrid grid-box"><div class="ui-jqgrid-view">'+(title?'<div class="ui-jqgrid-titlebar"><span class="ui-jqgrid-title">'+title+'</span></div>':'')+'<div class="ui-jqgrid-hdiv"><table class="ui-jqgrid-htable"><thead><tr class="ui-jqgrid-labels">'+head.map(n=>'<th><div class="ui-jqgrid-sortable">'+n+'</div></th>').join('')+'</tr></thead></table></div><div class="ui-jqgrid-bdiv"><table class="ui-jqgrid-btable"><tbody><tr class="jqgfirstrow">'+head.map(()=>'<td></td>').join('')+'</tr>'+rows.map(r=>'<tr class="jqgrow">'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<div style="padding:36px;text-align:center;color:#71819b">没有符合条件记录！</div>')+'</div></div><div class="ui-jqgrid-pager" style="padding:14px;text-align:center">共 0 页</div></div>'
}
async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1780,height:970}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3200)
 let doc=''
 await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:doc}))
 async function visit(path,title,markup){
   doc='<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title>'+base+'<body>'+markup+'</body></html>'
   await page.goto('https://fixture.invalid/'+path+'.html')
   await page.addScriptTag({content:script})
   await page.locator('#njupt-miuix h1').waitFor()
   await page.evaluate(()=>document.fonts.ready)
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 }
 const card=(name,i)=>'<div class="col-md-4"><div class="panel"><div class="panel-body"><div class="duo"><h4>'+name+'</h4><span>'+(i<2?'还剩余'+(i?90:27)+'天':'已过报名时间')+'</span></div><span>已报信息0条记录</span></div><div class="panel-footer"><div class="duo"><span>报名学年:2026-2027</span><span>报名学期: '+(i+1)+'</span></div><div style="text-align:right;margin-top:8px"><button type="button" class="btn btn-primary" '+(i===2?'disabled':'')+'>报 名</button></div></div></div></div>'
 await visit('jxrwxmbm_cxJxrwxmbmIndex','教学项目报名','<div class="container"><div class="row" id="programs">'+['缓考','补修','自学免修'].map(card).join('')+'</div>'+grid()+'</div>')
 const geometry=async()=>page.evaluate(()=>{
  const cards=[...document.querySelectorAll('[data-ny-project]')],g=document.querySelector('.ui-jqgrid').getBoundingClientRect()
  return cards.map(c=>{
   const a=c.querySelector('.panel-body'),b=c.querySelector('.panel-footer')
   return {r:getComputedStyle(c).borderTopLeftRadius,edge:getComputedStyle(a).borderBottomRightRadius,seam:b.getBoundingClientRect().y-a.getBoundingClientRect().bottom,gap:g.y-c.getBoundingClientRect().bottom}
  })
 })
 const dims=await geometry()
 console.log('registration geometry',dims)
 assert.equal(dims.length,3)
 for(const c of dims)assert(c.r==='21px'&&c.edge==='0px'&&Math.abs(c.seam)<1&&c.gap>=18)
 assert(await page.locator('.panel-footer button').last().isDisabled())
 await page.screenshot({path:'registration-cards.png',clip:{x:0,y:0,width:1780,height:560}})
 await page.setViewportSize({width:390,height:844})
 const mobile=await geometry()
 assert(mobile.every(c=>c.gap>=18))
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.setViewportSize({width:1730,height:970})
 await visit('xskcthsq_cxXskcthIndex','校内课程替代申请','<button id="apply" class="btn-primary">申请</button>')
 const side=(id,title,options)=>'<div class="col-md-6"><b>'+title+'</b><div class="cols"><input placeholder="全部开课部门"><input placeholder="全部课程类别"><input placeholder="全部课程归属"><input placeholder="按课程代码或名称模糊查询"></div><div class="form-group"><label class="control-label">类型</label><div class="col-sm-8">'+options.map((option,i)=>'<label class="radio-inline"><input type=radio name="'+id+'" value="'+i+'" '+(i===1?'checked':'')+'><span>'+option+'</span></label>').join('')+'</div><button type=button class="btn-primary">查询</button></div>'+grid('', ['选择','课程号','课程名称','学分','课程性质','开课学期'],[['<input type=checkbox>','001','大学物理（上）','3','必修','第一学期'],['<input type=checkbox>','002','程序设计基础','2','必修','第一学期']])+'</div>'
 const dialog='<div class="modal-backdrop"></div><div class="modal in" role="dialog"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><h3 style="margin:0">申请</h3><button class="close" type="button" onclick="this.closest(\'.modal\').remove();document.querySelector(\'.modal-backdrop\').remove()">×</button></div><div class="modal-body"><div class="row">'+side('old','替代课程（已修课程）',['全部','计划外课程','计划内课程'])+side('new','被替代课程',['全部','未修读或未通过课程','已通过课程'])+'</div><label>替代说明<textarea style="display:block;width:100%;height:120px;margin-top:8px"></textarea></label></div><div class="modal-footer" style="text-align:right"><button class="btn-primary">确定</button></div></div></div></div>'
 await page.evaluate(markup=>{document.querySelector('#apply').onclick=()=>document.body.insertAdjacentHTML('beforeend',markup)},dialog)
 await page.locator('#apply').click()
 await page.locator('[data-ny-app-radio]').first().waitFor()
 const alignment=async()=>page.evaluate(()=>[...document.querySelectorAll('label.radio-inline')].map(l=>{
  const a=l.querySelector('input').getBoundingClientRect(),b=l.querySelector('span').getBoundingClientRect()
  return [Math.abs(a.y+a.height/2-b.y-b.height/2),b.x-a.right]
 }))
 const radios=await alignment()
 console.log('radio offset and gap',radios)
 assert.equal(radios.length,6)
 assert((await page.locator('.modal .form-group button').first().boundingBox()).width>=70)
 assert(radios.every(([y,x])=>y<1&&x>=5))
 await page.getByText('计划内课程',{exact:true}).click()
 assert.equal(await page.locator('[name=old]:checked').inputValue(),'2')
 assert.equal(await page.locator('[name=new]:checked').inputValue(),'1')
 await page.mouse.move(1,1)
 await page.screenshot({path:'substitution-dialog.png',clip:{x:0,y:0,width:1730,height:810}})
 await page.setViewportSize({width:750,height:820})
 assert((await alignment()).every(([y,x])=>y<1&&x>=5))
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('.modal').count(),0)
 await page.setViewportSize({width:1820,height:950})
 const filters=['学年','学期','校区','开课学院','课程类别','课程归属','课程性质','课程标记','课程','教师','审核状态']
 const field=(name,i)=>'<div class="form-group"><label class="control-label">'+name+'</label><div class="col-sm-8">'+(i===8||i===9?'<input class="form-control" placeholder="输入'+name+'查询">':i===1?'<select class="form-control"><option>全部</option><option>第一学期</option></select>':'<div class="chosen-container" style="width:300px"><a class="chosen-single">全部</a></div>')+'</div></div>'
 const head=['选择','状态','课程代码','课程名称','课程性质修改前','课程性质修改后','学分修改前','学分修改后']
 await visit('cjkcxzsq_cxCjkcxzsqIndex','成绩课程性质修改申请','<div class="data-wrap"><div class="query-panel panel"><div class="panel-heading">查询条件</div><div class="panel-body">'+filters.map(field).join('')+'</div><div class="panel-footer" style="padding:12px"><button class="btn-primary">查询</button></div></div><div style="min-width:0">'+grid('',head)+grid('成绩课程性质修改申请列表',head)+'</div></div>')
 await page.locator('[data-ny-result-heading]').waitFor()
 const gradeGeometry=async()=>page.evaluate(()=>{
  const offset=[...document.querySelectorAll('.query-panel .form-group')].map(r=>{
    const a=r.querySelector('label').getBoundingClientRect()
    const b=r.querySelector('.chosen-single,.ny-choice-host,input').getBoundingClientRect()
    return Math.abs(a.y+a.height/2-b.y-b.height/2)
  })
  const title=document.querySelector('.ui-jqgrid-title').getBoundingClientRect()
  const hdr=document.querySelectorAll('.ui-jqgrid-hdiv')[1].getBoundingClientRect()
  return {offset,gap:hdr.top-title.bottom}
 })
 const grades=await gradeGeometry()
 console.log('grade fields center offset and title clearance',grades)
 assert(grades.offset.every(y=>y<=1)&&grades.gap>=8)
 await page.screenshot({path:'grade-change.png'})
 await page.evaluate(()=>{const title=document.querySelector('.ui-jqgrid-titlebar');title.outerHTML='<div class="panel-heading" style="height:22px"><h4>成绩课程性质修改申请列表</h4></div>'})
 await page.locator('.panel-heading[data-ny-result-heading]').waitFor()
 const title=await page.locator('[data-ny-result-heading] h4').boundingBox()
 const headers=await page.locator('.ui-jqgrid-hdiv').last().boundingBox()
 assert(title.y+title.height<headers.y)
 const retakeFilters=['开课学院','课程','教师','教学班'].map((label,i)=>
   '<div class="col-md-2 col-sm-5"><div class="form-group"><label class="col-sm-4 control-label">'+label+'</label><div class="col-sm-8">'+
   (i?'<input class="form-control" placeholder="请输入查询条件">':'<select class="form-control"><option>全部</option></select>')+'</div></div></div>').join('')
 const sidebar='<div class="outer" style="position:fixed;right:0;top:0;height:100vh;background:orange"><div class="outer_left"><a id="outer_xkxx">重修报名信息</a></div><div class="outer_right" style="width:0;overflow:hidden"><div class="mCSB_container"><div id="right_div" class="right_div" style="width:580px"><div class="panel"><div class="panel-heading">重修选课列表</div><div class="panel-body">'+grid('',['课程名称','学分','操作'],[['测试课程','3','<button id="original" onclick="window.calls++">详情</button>']])+'</div></div></div></div></div></div>'
 await visit('cxbm/cxbm_cxXscxbmIndex','重修报名','<div id="innerContainer"><form id="searchForm" class="form-horizontal"><div class="row">　'+retakeFilters+'<div class="col-md-2"><div class="col-sm-8"></div><div class="col-sm-4"><div class="form-group"><button type="button" id="search_go">查询</button></div></div></div><div class="col-md-12"> </div></div></form>'+grid('',['课程','任课教师','学分'],[['测试课程','示例教师','3']])+sidebar+'</div><script>window.calls=0</script>')
 const handle=page.locator('.ny-sheet-handle')
 await handle.waitFor()
 assert.equal(await handle.textContent(),'重修报名信息')
 assert(await page.locator('.outer_left').isHidden())
 for(const width of [2080,1500,1090,810,390,320]){
   await page.setViewportSize({width,height:920})
   await page.waitForTimeout(270)
   assert(await page.evaluate(()=>{
    const row=document.querySelector('#searchForm>.row')
    const labels=[...row.querySelectorAll('label')]
    return document.documentElement.scrollWidth<=innerWidth+1&&Math.abs(labels[0].getBoundingClientRect().x-row.getBoundingClientRect().x)<2&&
      labels.every(l=>l.getBoundingClientRect().height<36&&l.nextElementSibling.getBoundingClientRect().width>=150)
   }),'retake fields '+width)
   const picker=await page.locator('#searchForm .mi-choice button').boundingBox()
   const cell=await page.locator('#searchForm .ny-choice-host').boundingBox()
   assert(Math.abs(picker.width-cell.width)<2,'retake picker width '+width)
   if(width===2080){
    assert(await page.locator('#right_div').isVisible())
    await page.screenshot({path:'retake.png'})
    await handle.click()
    await page.locator('#right_div').waitFor({state:'hidden'})
    await handle.click()
    await page.locator('#right_div').waitFor()
   }
 }
 await handle.click()
 await page.waitForTimeout(350)
 await page.locator('#original').click()
 assert.equal(await page.evaluate(()=>window.calls),1)
 await page.keyboard.press('Escape')
 await page.locator('#right_div').waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
 console.log('PASS retake filters, drawer, registration desktop/mobile, replacement filter selection, title after DOM redraw')
 }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1})
