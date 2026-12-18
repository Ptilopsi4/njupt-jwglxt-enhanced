const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process')
const samples={...require('./query-fixture.cjs'),evaluation:require('./evaluation-fixture.cjs').markup}
const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
function test(){
  const report=t=>fetch('/result?data='+encodeURIComponent(JSON.stringify(t)))
  window.addEventListener('load',async()=>{
    try{
      const doc=name=>document.getElementById(name).contentDocument
      const delay=t=>new Promise(done=>setTimeout(done,t))
      const out=name=>doc(name).querySelector('.ny-output')?.shadowRoot
      await delay(700)
      const profile=doc('profile')
      const room=doc('room')
      const metrics={
        grade:out('profile')?.querySelectorAll('.grade-row').length===3,
        clean:room.documentElement.scrollWidth<=room.documentElement.clientWidth+1,
        fit:[...room.querySelectorAll('th.selectTH')].every(n=>{
          const b=n.getBoundingClientRect(),parent=n.closest('[data-ny-room-column]').getBoundingClientRect()
          return b.x>=parent.x-1&&b.right<=parent.right+1&&b.width>20
        }),
        extra:out('empty')?.querySelectorAll('.other-courses tbody tr').length===4,
        classCalendar:out('klass')?.querySelectorAll('button.course').length===6
      }
      const select=i=>profile.querySelectorAll('a')[i].click()
      select(1)
      const klass=doc('klass')
      klass.querySelector('.ny-dismiss').click()
      klass.body.insertAdjacentHTML('beforeend',await (await fetch('/settings')).text())
      await delay(620)
      metrics.roster=profile.querySelectorAll('#ckXkTabGrid tr.jqgrow').length===3&&
        !profile.querySelector('#ckXkTabGrid [data-ny-shaded]')&&!profile.getElementById('njupt-miuix').shadowRoot.querySelector('.gpa-main,.grade-unavailable')&&profile.defaultView.fetched===2
      select(2)
      await delay(260)
      metrics.pdf=profile.querySelector('#pyfaFrame').offsetHeight===832
      const item=klass.querySelector('.ny-field-control')?.shadowRoot?.querySelector('[role=switch]')
      metrics.initial=item?.getAttribute('aria-checked')==='false'
      item.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
      await delay(220)
      metrics.change=item.getAttribute('aria-checked')==='true'&&klass.defaultView.switchChanges===1
      const evaluation=doc('evaluation')
      const courseGrid=evaluation.getElementById('gbox_tempGrid')
      const late=courseGrid.cloneNode(true)
      late.removeAttribute('data-ny-eval-grid')
      courseGrid.replaceWith(late)
      await delay(320)
      const bounds=late.closest('.panel').getBoundingClientRect()
      metrics.evaluationFit=[...late.querySelectorAll('tr.jqgrow,.ui-jqgrid-htable,.ui-jqgrid-pager')].every(n=>{
        const rect=n.getBoundingClientRect()
        return rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&n.scrollWidth<=n.clientWidth+2
      })
      const root=()=>evaluation.querySelector('.ny-eval-scale').shadowRoot
      const track=()=>root().querySelector('[role=slider]')
      const css=n=>evaluation.defaultView.getComputedStyle(n)
      const gradient=css(track()).backgroundImage
      const textColor=css(root().querySelector('.ticks button')).color
      metrics.blank=track().getAttribute('aria-valuetext')==='未选择'&&evaluation.defaultView.changes.length===0
      metrics.fixed=gradient.startsWith('linear-gradient(')&&css(root().querySelector('.m-slider__fill')).display==='none'
      metrics.spacing=css(evaluation.querySelector('blockquote p')).borderLeftWidth==='0px'
      track().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
      await delay(170)
      metrics.answer=evaluation.defaultView.changes.length===1&&evaluation.querySelector('input[name=rating0]').checked
      metrics.colors=css(track()).backgroundImage===gradient&&css(root().querySelector('.highlighted')).color===textColor
      evaluation.querySelector('[data-ny-original-rating] label').lastChild.textContent='替换选项'
      await delay(260)
      metrics.dynamic=track().getAttribute('aria-valuetext')==='替换选项'&&evaluation.defaultView.changes.length===1
      metrics.noScroll=evaluation.documentElement.scrollWidth<=evaluation.documentElement.clientWidth+1
      metrics.noSubmit=evaluation.defaultView.actions.length===0
      report(metrics)
    }catch(err){report({error:String(err)})}
  })
}
const runner='<!doctype html><html><body style="margin:0">'+['profile','room','empty','klass','evaluation'].map(id=>'<iframe id="'+id+'" width="390" height="880" src="/'+id+'"></iframe>').join('')+'<script>('+test.toString()+')()</script></body></html>'
let browser
function done(){clearTimeout(timer);server.closeAllConnections();server.close();browser?.kill()}
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/result?')){
  const data=JSON.parse(new URL(req.url,'http://localhost').searchParams.get('data'))
  console.log('Firefox',data)
  process.exitCode=Object.values(data).every(v=>v===true)?0:1
  res.end('ok')
  setTimeout(done,30)
 }else if(req.url==='/script.js'){res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(script)}
 else if(['/profile','/room','/empty','/klass','/evaluation','/settings'].includes(req.url)){
    res.setHeader('Content-Type','text/html; charset=utf-8')
    const sample=req.url==='/klass'?samples.klass.replace('</body>',samples.preview+'</body>'):samples[req.url.slice(1)]
    res.end(sample.replace('<body>','<body><script src="/script.js"></script>'))
 }
 else if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(runner)}
 else {res.statusCode=404;res.end()}
})
const timer=setTimeout(()=>{process.exitCode=1;console.error('Firefox timeout');done()},17000)
server.listen(0,'127.0.0.1',()=>{
 const profile=fs.mkdtempSync(path.resolve('fx-test-'))
 browser=spawn('/usr/bin/firefox',['--headless','--width','900','--height','1450','--no-remote','--profile',profile,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'inherit'})
 browser.once('exit',()=>{if(server.listening){process.exitCode=1;done()}})
})
