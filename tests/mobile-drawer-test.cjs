const {chromium}=require(process.env.PW_PATH||'playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {schoolMarkup,tracks}=require('./mobile-edge-fixture.cjs')
const source=fs.readFileSync(process.argv[2]||'../dist/njupt-miuix.user.js','utf8')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)})
 try{
  const p=await browser.newPage({viewport:{width:583,height:1305},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:schoolMarkup}))
  await p.goto('http://fixture.invalid/zzxkyzb_cxZzxkYzbIndex.html')
  await p.addScriptTag({content:source})
  const pause=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
  const expand=p.getByRole('button',{name:/更多筛选/})
  const tray=p.locator('.ny-sheet-handle')
  const major=p.getByText('软件工程',{exact:true})
  const check=async()=>{
   await pause()
   const m=await p.evaluate(()=>{
    const doc=document.documentElement
    const legacy=[...document.querySelectorAll('.outer_left,.outer .mCSB_scrollTools')]
    return {count:legacy.length,visible:legacy.filter(n=>n.getClientRects().length).map(n=>[n.className,n.getBoundingClientRect().y]),
     pageOverflow:doc.scrollWidth-doc.clientWidth,sheets:document.querySelectorAll('.ny-sheet-bar').length,
     overlap:[.18,.5,.83].some(f=>[18,innerWidth/2,innerWidth-5].some(x=>document.elementFromPoint(x,innerHeight*f)?.closest('.outer_left,.mCSB_scrollTools')))}
   })
   assert.deepEqual(m,{count:3,visible:[],pageOverflow:0,sheets:1,overlap:false})
  }
  await expand.tap()
  await major.waitFor()
  await pause()
  await p.evaluate(()=>scrollTo(0,335))
  await pause()
  assert.equal(await p.evaluate(()=>Math.round(scrollY)),335)
  await check()
  await p.screenshot({path:'drawer-filters.png',animations:'disabled'})
  await major.tap()
  assert.equal(await major.getAttribute('class'),'pick selected')
  await tray.tap()
  await p.waitForFunction(()=>document.getElementById('selected').getBoundingClientRect().top<innerHeight*.36)
  await p.locator('#selected .move').first().tap()
  assert.equal(await p.evaluate(()=>up),1)
  await check()
  await p.screenshot({path:'drawer-selected.png',animations:'disabled'})
  await tray.tap()
  await p.waitForFunction(()=>document.getElementById('selected').inert)
  await expand.tap()
  await major.waitFor({state:'hidden'})
  // Delayed updates may replace both tracks, change inline sizes and
  // regenerate the handle. A control inside another component must survive.
  await p.evaluate(html=>{
   const wrap=document.querySelector('.outer_right_wrapper')
   for(const el of wrap.querySelectorAll('.mCSB_scrollTools'))el.remove()
   wrap.insertAdjacentHTML('beforeend',html)
   for(const el of wrap.querySelectorAll('.mCSB_scrollTools'))el.style.display='block'
   const old=document.querySelector('.outer_left')
   old.outerHTML=old.outerHTML
   document.querySelector('.w_680').style.width='900px'
   document.querySelector('.offerings').insertAdjacentHTML('afterend','<div class="independent"><div class="mCSB_scrollTools" style="width:20px;height:8px"></div></div>')
  },tracks)
  await check()
  assert(await p.locator('.independent .mCSB_scrollTools').isVisible())
  await p.evaluate(()=>document.querySelector('.independent').remove())
  await p.evaluate(()=>scrollTo(0,0))
  await pause()
  await p.screenshot({path:'drawer-collapsed.png',animations:'disabled'})
  for(const width of [360,390,583,740,768,1040,1440,583]){
   await p.setViewportSize({width,height:950})
   await pause()
   await expand.tap()
   await major.waitFor()
   await p.evaluate(()=>scrollTo(0,335))
   await check()
   assert.equal(await p.locator('#selected').isVisible(),width>1040)
   if(width<740){
    const scrolled=await p.locator('.offerings').evaluate(n=>{n.scrollLeft=114;return n.scrollLeft})
    assert.equal(scrolled,114)
   }
   await expand.tap()
   await major.waitFor({state:'hidden'})
   await check()
  }
  assert.deepEqual(errors,[])
  console.log('PASS old grip, scrollbar refresh, scrolling, filter taps, drawer, table scrolling, desktop and mobile')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
