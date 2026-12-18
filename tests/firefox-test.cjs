const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process')
const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const groups=['报名申请','信息维护','选课选教材','信息查询','教学评价']
const nav='<ul class="navbar-nav">'+groups.map((name,i)=>'<li class="dropdown"><a class="dropdown-toggle">'+name+'</a><ul class="dropdown-menu">'+Array.from({length:i<2?6:5},(_,j)=>'<li><a href="#" data-order="'+i+'-'+j+'">'+name+' '+(j+1)+'</a></li>').join('')+'</ul></li>').join('')+'</ul>'
const fixture='<!doctype html><html lang="zh"><meta charset="utf-8"><style>.dropdown-menu{display:none}</style><script>window.GM_getValue=(k,d)=>k==="skin"?false:d;window.GM_setValue=()=>{};window.onerror=(msg)=>fetch("/result?err="+encodeURIComponent(msg))</script><script src="/script.js"></script><body><nav></nav><script>window.onload=()=>{document.querySelector("nav").innerHTML='+JSON.stringify(nav)+';let count=0;document.querySelector("nav").addEventListener("click",e=>{count++;e.preventDefault()});setTimeout(()=>{let root=document.getElementById("njupt-miuix")?.shadowRoot;const main=root?.querySelector("main"),aside=root?.querySelector("aside"),y=aside?.getBoundingClientRect().y;if(main){main.scrollTop=480}const fixed=main?.scrollTop>0&&y===aside?.getBoundingClientRect().y&&window.scrollY===0;const links=root?.querySelectorAll(".link");links?.forEach(n=>n.click());fetch("/result?data="+encodeURIComponent(JSON.stringify({fixed,desk:document.documentElement.dataset.nyhome,links:links?.length,count,title:root?.querySelector("h1")?.textContent,hidden:getComputedStyle(document.querySelector("nav")).display,visible:!!root?.querySelector("h1")?.getClientRects().length})))},800)}</script></body></html>'
let browser
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/result?')){
  let q=new URL(req.url,'http://localhost').searchParams
  console.log('Firefox test',q.get('err')||q.get('data'))
  let t=JSON.parse(q.get('data')||'{}')
  process.exitCode=t.fixed&&t.desk==='desk'&&t.links===27&&t.count===27&&t.visible&&t.hidden==='none'?0:1
  res.end('ok')
  setTimeout(done,50)
 }else if(req.url==='/script.js'){res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(script)}
 else if(req.url.startsWith('/xtgl/')){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture)}
 else {res.statusCode=404;res.end()}
})
const timer=setTimeout(()=>{process.exitCode=1;console.error('Firefox timeout');done()},17000)
function done(){clearTimeout(timer);server.closeAllConnections();server.close();if(browser)browser.kill()}
server.listen(0,'127.0.0.1',()=>{
 const profile=fs.mkdtempSync(path.resolve('fx-test-'))
 browser=spawn('/usr/bin/firefox',['--headless','--width','1100','--height','620','--no-remote','--profile',profile,'http://127.0.0.1:'+server.address().port+'/xtgl/index_initMenu.html'],{stdio:'inherit'})
 browser.once('exit',()=>{if(server.listening){process.exitCode=1;done()}})
})
