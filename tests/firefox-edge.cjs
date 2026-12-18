const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process')
const {schoolMarkup:markup}=require('./mobile-edge-fixture.cjs')
const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const runner='<!doctype html><html><body style="margin:0"><iframe width="583" height="1305" style="border:none" src="/course"></iframe></body></html>'
function test(){
  const next=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const report=t=>fetch('/result?data='+encodeURIComponent(JSON.stringify(t)))
  window.addEventListener('load',async()=>{
    try{
      await next()
      const exp=document.querySelector('.ny-filter-title').shadowRoot.querySelector('button')
      const reset=document.querySelector('#reset')
      const handle=document.querySelector('.ny-sheet-handle')
      const hit=el=>{
        const box=el.getBoundingClientRect()
        const x=box.right-4,y=box.top+box.height/2,root=el.getRootNode()
        return el.contains(root.elementFromPoint(x,y))&&(!root.host||document.elementFromPoint(x,y)===root.host)
      }
      exp.click()
      await next()
      const metrics={width:innerWidth,right:[exp,reset].map(hit),edge:getComputedStyle(document.querySelector('#shell-frame')).display,scroll:document.documentElement.scrollWidth<=document.documentElement.clientWidth}
      const noRail=()=>[...document.querySelectorAll('.outer_left,.outer .mCSB_scrollTools')].every(n=>!n.getClientRects().length)
      window.scrollTo(0,335)
      await next()
      metrics.filters=scrollY>150&&noRail()&&[...document.querySelectorAll('[data-ny-filter-row=more]')].every(n=>n.getClientRects().length)
      const table=document.querySelector('.offerings')
      table.scrollLeft=100
      metrics.table=table.scrollLeft===100
      const rail=document.querySelector('.mCSB_scrollTools_horizontal')
      rail.outerHTML=rail.outerHTML
      await next()
      metrics.rebuilt=noRail()
      handle.click()
      await next()
      metrics.open=handle.getAttribute('aria-expanded')==='true'&&getComputedStyle(document.querySelector('#selected')).visibility==='visible'
      handle.click()
      await next()
      metrics.closed=noRail()&&document.getElementById('selected').getClientRects().length===0
      return report(metrics)
    }catch(err){return report({error:String(err)})}
  })
}
let browser
function done(){clearTimeout(timer);server.closeAllConnections();server.close();browser?.kill()}
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/result?')){
  const data=JSON.parse(new URL(req.url,'http://localhost').searchParams.get('data'))
  console.log('Firefox',data)
  process.exitCode=data.width===583&&data.edge==='contents'&&data.right.every(Boolean)&&data.scroll&&data.filters&&data.table&&data.rebuilt&&data.open&&data.closed?0:1
  res.end('ok')
  setTimeout(done,30)
 }else if(req.url==='/script.js'){res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(script)}
 else if(req.url==='/course'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(markup.replace('</head>','<script src="/script.js"></script><script>('+test.toString()+')()</script></head>'))}
 else if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(runner)}
 else {res.statusCode=404;res.end()}
})
const timer=setTimeout(()=>{process.exitCode=1;console.error('Firefox timeout');done()},17000)
server.listen(0,'127.0.0.1',()=>{
 const profile=fs.mkdtempSync(path.resolve('fx-test-'))
 browser=spawn('/usr/bin/firefox',['--headless','--width','900','--height','1450','--no-remote','--profile',profile,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'inherit'})
 browser.once('exit',()=>{if(server.listening){process.exitCode=1;done()}})
})
