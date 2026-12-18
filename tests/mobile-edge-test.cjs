const { chromium }=require(process.env.PW_PATH||'playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {markup,rail}=require('./mobile-edge-fixture.cjs')
const source=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)})
 try{
 const p=await browser.newPage({viewport:{width:583,height:1305},hasTouch:true,deviceScaleFactor:1,isMobile:true})
 p.setDefaultTimeout(2300)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:markup}))
 await p.goto('http://fixture.invalid/zzxkyzb_cxZzxkYzbIndex.html')
 await p.addScriptTag({content:source})
 const menu=p.locator('.mobile-nav')
 const expand=p.getByRole('button',{name:/更多筛选/})
 const sheet=p.locator('.ny-sheet-handle')
 const reset=p.locator('#reset')
 await expand.waitFor()
 const stable=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
 const metrics=()=>p.evaluate(()=>{
  const W=document.documentElement.clientWidth
  const bar=document.querySelector('.ny-sheet-bar')
  const edge=[]
  for(const dx of [2,9,22,34,44]){
    for(const y of [20,58,140,250,innerHeight*.55,bar.getBoundingClientRect().top-20]){
      const el=document.elementFromPoint(W-dx,y)
      if(el?.closest('#shell-frame,.side-shadow,#extra-shell'))edge.push((el.id||el.className)+':'+dx)
    }
  }
  const hit=(button)=>{
    if(!button||!button.getClientRects().length)return null
    const r=button.getBoundingClientRect()
    const x=r.right-5,y=r.y+r.height/2
    const root=button.getRootNode()
    const target=root.elementFromPoint(x,y)
    const top=document.elementFromPoint(x,y)
    return (root.host?top===root.host:true)&&button.contains(target)
  }
  return {width:W,scroll:document.documentElement.scrollWidth,menu:hit(document.querySelector('#njupt-miuix').shadowRoot.querySelector('.mobile-nav')),expand:hit(document.querySelector('.ny-filter-title')?.shadowRoot.querySelector('button')),reset:hit(document.querySelector('#reset')),edge:[...new Set(edge)],bars:document.querySelectorAll('.ny-sheet-bar').length}
 })
 await stable()
 console.log('Initial right-edge check',await metrics())
 const assertClean=async()=>{
   const m=await metrics()
   assert.deepEqual(m.edge,[],JSON.stringify(m))
   assert(m.scroll<=m.width+1&&m.bars===1&&m.menu!==false&&m.expand===true&&m.reset===true,JSON.stringify(m))
 }
 await assertClean()
 await menu.tap()
 assert(await p.locator('.direct-rail').isVisible())
 await menu.tap()
 await expand.tap()
 await stable()
 await assertClean()
 await reset.tap()
 assert.equal(await p.evaluate(()=>resets),1)
 await p.waitForTimeout(450)
 await p.screenshot({path:'edge-mobile.png'})
 await p.evaluate(()=>{
   document.getElementById('shell-frame').classList.add('old-transform')
   const el=document.createElement('div')
   el.className='side-shadow'
   el.innerHTML='<span class="right_toggle">选课信息</span>'
   document.body.append(el)
   const help=document.createElement('button')
   help.className='unrelated'
   help.textContent='?'
   document.body.append(help)
 })
 await stable()
 await assertClean()
 assert(await p.locator('.unrelated').isVisible())
 await sheet.tap()
 await p.waitForFunction(()=>document.getElementById('selected').getBoundingClientRect().top<innerHeight*.36)
 await p.locator('#selected .move').first().tap()
 assert.equal(await p.evaluate(()=>up),1)
 await p.screenshot({path:'edge-open.png',animations:'disabled'})
 await sheet.tap()
 await p.waitForFunction(()=>document.querySelector('#selected').inert)
 await p.evaluate(()=>{
   document.querySelector('.unrelated').remove()
   const blank=document.createElement('div')
   blank.className='side-shadow right-placeholder'
   blank.id='extra-shell'
   document.body.appendChild(blank)
 })
 await stable()
 await assertClean()
 await p.evaluate(()=>{const el=document.querySelector('#extra-shell');el.style.cssText='width:70px;right:0;height:40px';el.innerHTML='<button>说明</button>'})
 await p.locator('#extra-shell button').waitFor()
 await p.evaluate(()=>document.querySelector('#extra-shell').remove())
 await p.evaluate(html=>{document.querySelector('#shell-frame').outerHTML=html},rail)
 await p.locator('#selected[data-ny-selected]').waitFor({state:'attached'})
 await stable()
 await assertClean()
 for(const width of [360,390,583,740,768,1040]){
   await p.setViewportSize({width,height:930})
   await stable()
   await assertClean()
   await sheet.tap()
   await p.waitForFunction(()=>document.documentElement.hasAttribute('data-tray-open'))
   await p.keyboard.press('Escape')
   await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-tray-open'))
   console.log('PASS mobile width',width)
 }
 await p.setViewportSize({width:1536,height:960})
 await stable()
 assert(await p.locator('#selected').isVisible())
 const left=await p.locator('.left_div').boundingBox(),right=await p.locator('#selected').boundingBox()
 assert(left.x+left.width<=right.x+1 && right.x+right.width<=1536)
 await p.setViewportSize({width:583,height:1305})
 await stable()
 await assertClean()
 assert.deepEqual(errors,[])
 console.log('PASS drawer reopen, real click targets, legacy wrapper refresh, separate fixed handles, desktop transition')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
