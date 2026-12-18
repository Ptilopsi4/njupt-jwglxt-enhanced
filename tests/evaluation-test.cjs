const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PW_PATH||'playwright')
const {markup,question,choices}=require('./evaluation-fixture.cjs')
const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1060},hasTouch:true})
 const errors=[]
 page.setDefaultTimeout(3800)
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:markup}))
 await page.goto('https://fixture.invalid/xspjgl/xspj_cxXspjIndex.html')
 // The university builds this jqGrid asynchronously after the page first renders.
 await page.evaluate(()=>{
  window.coursesGrid=document.getElementById('gbox_tempGrid')
  coursesGrid.remove()
 })
 await page.addScriptTag({content:script})
 await page.evaluate(()=>{
  document.querySelector('.jxb-body').append(coursesGrid)
  coursesGrid.querySelector('#tempGrid tr.jqgrow:nth-child(3) td:nth-child(5)').textContent='COURSE-2026-ENG-12345678901234567890-GROUP-01'
 })
 await page.locator('[data-ny-eval-grid]').waitFor()
 const assertCards=async()=>{
   const bounds=await page.evaluate(()=>{
     const panel=document.querySelector('[data-ny-eval-courses] .panel').getBoundingClientRect()
     const row=document.querySelector('#tempGrid .jqgrow').getBoundingClientRect()
     return {panel:panel.width,card:row.width,inside:[...document.querySelectorAll('.jxb-body .jqgrow,.jxb-body .ui-jqgrid-htable,.jxb-body .ui-jqgrid-pager')].every(n=>{
      const r=n.getBoundingClientRect()
      return r.left>=panel.left-1&&r.right<=panel.right+1&&n.scrollWidth<=n.clientWidth+2
     })}
   })
   assert(bounds.inside&&bounds.card>bounds.panel-48,JSON.stringify(bounds))
 }
 await assertCards()
 const bars=page.getByRole('slider')
 const first=bars.first()
 const answers=()=>page.evaluate(()=>changes)
 const snap=async name=>{await page.mouse.move(0,0);await page.waitForTimeout(300);await page.screenshot({path:name+'.png',animations:'disabled'})}
 await first.waitFor()
 assert.equal(await bars.count(),5)
 assert.equal(await first.getAttribute('aria-valuetext'),'未选择')
 assert.equal(await bars.nth(1).getAttribute('aria-valuetext'),'比较符合')
 assert.equal(await bars.nth(2).getAttribute('aria-valuemax'),'2')
 assert.equal(await page.locator('input:checked').count(),2)
 assert.equal(await page.locator('.ny-table-frame .table-xspj').count(),0)
 await page.getByText('单选题已完成 2 / 5').waitFor()
 const appearance=()=>first.evaluate(track=>{
  const root=track.getRootNode()
  const style=selector=>getComputedStyle(root.querySelector(selector))
  return {
   gradient:getComputedStyle(track).backgroundImage,
   fill:style('.m-slider__fill').display,
   overlay:style('.m-slider__drag-overlay').display,
   ticks:[...root.querySelectorAll('.m-slider__keypoint')].map(n=>getComputedStyle(n).backgroundColor),
   labels:[...root.querySelectorAll('.ticks button')].map(n=>getComputedStyle(n).color)
  }
 })
 const initial=await appearance()
 assert.match(initial.gradient,/linear-gradient\(90deg, rgb\(40, 185, 130\).*rgb\(235, 96, 101\)\)/)
 assert.equal(initial.fill,'none')
 assert.equal(initial.overlay,'none')
 assert.equal(new Set(initial.ticks).size,1)
 assert.equal(new Set(initial.labels).size,1)
 assert.equal(await first.locator('.m-slider__thumb').isVisible(),false)
 assert(await page.locator('.panel-pjdx blockquote p').evaluateAll(ps=>ps.every(p=>
   getComputedStyle(p).borderLeftWidth==='0px'&&parseFloat(getComputedStyle(p.parentElement).columnGap)>=12)))
 await snap('evaluation')
 const review=page.locator('.evaluation-review')
 const toggleReview=()=>page.getByRole('button',{name:/^(一键检查|收起检查)$/}).click()
 await toggleReview()
 await review.getByText('当前表单还有 3 道单选题未选。').waitFor()
 await review.getByText(/暂时无法核对/).waitFor()
 await toggleReview()
 assert.deepEqual(await answers(),[])
 const box=await first.boundingBox()
 const y=box.y+box.height/2,x=box.x
 await page.mouse.move(x+8,y)
 await page.mouse.down()
 await page.mouse.move(x+box.width-7,y,{steps:18})
 assert.deepEqual(await answers(),[])
 assert.deepEqual(await appearance(),initial)
 await page.mouse.up()
 assert.deepEqual(await answers(),[['rating0','code-5']])
 assert.deepEqual(await appearance(),initial)
 assert.equal(await first.locator('.m-slider__thumb').isVisible(),true)
 await first.click({position:{x:4,y:10}})
 assert.equal(await first.getAttribute('aria-valuetext'),'很好')
 assert.equal(await page.evaluate(()=>new FormData(ajaxForm1).get('rating0')),'code-9')
 await first.press('ArrowRight')
 assert.equal(await first.getAttribute('aria-valuetext'),'较好')
 assert.deepEqual(await appearance(),initial)
 await first.press('End')
 assert.equal(await first.getAttribute('aria-valuetext'),'很差')
 await page.getByText('下一道未选题').click()
 await page.waitForTimeout(550)
 assert(await bars.nth(2).evaluate(n=>n.getRootNode().activeElement===n),await page.evaluate(()=>document.activeElement?.className))
 await page.locator('.ny-eval-scale').nth(2).getByRole('button',{name:'经常',exact:true}).tap()
 assert.equal((await answers()).at(-1)[1],'code-9')
 await page.locator('textarea').first().fill('本地模拟意见')
 assert.equal(await page.locator('textarea').first().inputValue(),'本地模拟意见')
 await page.evaluate(()=>ajaxForm1.reset())
 await page.waitForTimeout(200)
 assert.equal(await first.getAttribute('aria-valuetext'),'未选择')
 const c=await first.boundingBox()
 await page.mouse.move(c.x+3,c.y+12)
 await page.mouse.down()
 await first.dispatchEvent('pointercancel',{pointerId:1,pointerType:'mouse',isPrimary:true,bubbles:true})
 await page.mouse.up()
 assert.equal(await first.getAttribute('aria-valuetext'),'未选择')
 await page.getByRole('button',{name:'按课程排序'}).click()
 await page.getByRole('button',{name:'按教师排序'}).press('Enter')
 assert.deepEqual(await page.evaluate(()=>sorts),['课程','教师'])
 await page.locator('#tempGrid .jqgrow').nth(1).click()
 assert.equal(await page.evaluate(()=>clicks),1)
 for(const width of [320,390,740,820,1024,1270,1680]){
  await page.setViewportSize({width,height:930})
  await page.waitForTimeout(130)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width)
  assert(await bars.evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().width>120&&el.parentElement.parentElement.scrollWidth<=el.parentElement.parentElement.clientWidth+1)),'slider width '+width)
  assert(await page.locator('.ui-jqgrid-hdiv').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'sorting overflow '+width)
  await assertCards()
  if(width===390){
   await page.locator('.panel-pjdx').evaluate(n=>n.scrollIntoView({block:'start'}))
   await snap('evaluation-mobile')
  }
 }
 const prior=await answers()
 await page.evaluate(html=>{document.getElementById('qs').innerHTML=html},question(20,'临时指标','题目与选项可变化',['选项甲','选项乙','选项丙','选项丁','选项戊','选项己'],-1,[1]))
 await page.getByRole('slider',{name:/题目与选项可变化/}).waitFor()
 assert.equal(await bars.count(),1)
 assert.equal(await first.getAttribute('aria-valuemax'),'5')
 assert.deepEqual(await answers(),prior)
 await first.press('Home')
 await first.press('ArrowRight')
 assert.equal(await first.getAttribute('aria-valuetext'),'选项丙')
 assert.equal(await page.evaluate(()=>new FormData(ajaxForm1).get('rating20')),'code-7')
 await page.evaluate(html=>document.querySelector('#qs td:last-child').innerHTML=html,choices('changed',['同意','不同意'],1,[0,1]))
 await page.getByRole('slider',{disabled:true}).waitFor()
 assert.equal(await first.getAttribute('aria-valuetext'),'不同意')
 await page.evaluate(()=>{document.querySelector('#qs td:last-child').innerHTML='<label><input type="checkbox" name="extra">多选</label>'})
 await first.waitFor({state:'detached'})
 assert.equal(await page.locator('input[type=checkbox]:visible').count(),1)
 // Review reads the original form and the school's displayed values only.
 const readings=await answers()
 await page.evaluate(html=>{
  document.querySelector('#qs').innerHTML=html
  document.querySelector('.panel-pjdx .panel-heading').innerHTML='<i class="xspjSum">90分</i><i>优秀教师最低分为90，本次评价分必须低于该分数</i>'
 },question(21,'示例 A','题干一',['甲','乙'],0)+question(22,'示例 B','题干二',['甲','乙'],0))
 await first.waitFor()
 await toggleReview()
 await review.getByText(/同一项/).waitFor()
 await review.getByText(/未低于学校显示的优秀教师最低分 90 分/).waitFor()
 await page.evaluate(()=>document.querySelector('.xspjSum').textContent='89.5')
 await review.getByText(/89.5 分，低于学校/).waitFor()
 await page.evaluate(()=>document.querySelector('.panel-pjdx i:last-child').textContent='优秀教师最低分----，本次评价分必须低于该分数')
 await review.getByText(/未读取到优秀教师最低分/).waitFor()
 await page.evaluate(()=>{
  document.querySelector('.panel-pjdx .panel-heading').textContent='评价'
  document.querySelector('.ui-jqgrid-labels').insertAdjacentHTML('beforeend','<th>教师类别</th><th>评价分数</th>')
  document.querySelectorAll('#tempGrid tr').forEach((row,i)=>{
   row.insertCell().textContent=i===2?'一般教师':'优秀教师'
   row.insertCell().textContent=String([0,92,92][i])
  })
 })
 await review.getByText(/还有 1 条优秀教师评价/).waitFor()
 await review.getByText(/最低分未高于一般教师/).waitFor()
 await page.evaluate(()=>{
  const rows=document.querySelectorAll('#tempGrid tr')
  rows[0].cells[1].textContent='已保存'
  rows[0].cells[7].textContent='99'
  rows[2].cells[7].textContent='91'
 })
 await page.waitForTimeout(250)
 assert.equal(await review.locator('p').count(),1)
 assert.deepEqual(await answers(),readings)
 assert.deepEqual(await page.evaluate(()=>actions),[])
 await page.getByRole('button',{name:'保存',exact:true}).click()
 await page.getByRole('button',{name:'提交',exact:true}).click()
 assert.deepEqual(await page.evaluate(()=>actions),['btn_xspj_bc','btn_xspj_tj'])
 assert.deepEqual(errors,[])
 console.log('PASS evaluation: read-only review, fixed gradient, spacing, sorting, live labels, one native change on release, cancel, keyboard, disabled ticks, reset, course reload, text, local save/submit controls')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
