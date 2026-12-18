exports.testEnrollment=async function(p,check,assert,errors){
  const choices=(name,values)=>'<dl class="filter-row" style="height:70px"><dt>'+name+'：</dt><dd style="height:24px;max-width:350px;overflow:hidden">'+values.map(text=>'<a href="#" class="choice">'+text+'</a>').join('')+'</dd></dl>'
  const filters='<div class="search-row"><input placeholder="课程号 / 课程名 / 教师姓名"><button type="button" class="btn btn-primary" id="lookup">查询</button><button type="button" id="reset">重置条件</button></div><div id="filters" style="border:1px solid #7fc3fc">'+
    choices('上课星期',['星期一','星期二','星期三','星期四','星期五','星期六','星期日'])+
    choices('上课节次',Array.from({length:12},(_,i)=>String(i+1)))+
    choices('有无余量',['有','无'])+choices('是否重修',['是','否'])+
    choices('开课学院',['通信与信息工程学院','计算机学院','自动化学院','外国语学院','更多'])+
    choices('年级',['2026','2025','2024','2023'])+
    choices('专业',['通信工程','电子信息工程','软件工程'])+
    choices('课程类别',['必修课','选修课','通识课'])+
    choices('课程性质',['必修','限选','任选'])+choices('教学模式',['中文教学','双语教学'])+'</div>'
  const list='<div class="panel" style="padding:18px;margin-top:18px"><strong>可选课程</strong><table class="table"><thead><tr><th>课程名称</th><th>教学班</th><th>教师</th><th>学分</th><th>操作</th></tr></thead><tbody>'+['概率论与数理统计','数据库系统','离散数学','电子技术基础'].map((name,i)=>'<tr><td>'+name+'</td><td>教学班 0'+(i+1)+'</td><td>陆老师</td><td>3</td><td><button type="button" class="btn-primary">选择</button></td></tr>').join('')+'</tbody></table></div>'
  const section=(code,title,credit,count)=>'<div class="course-group" style="min-height:275px"><div class="caption">('+code+') <strong>'+title+'</strong>　'+credit+' 学分</div><table class="right_table_head"><tr><th>志愿</th><th>选上否</th><th>教学班</th><th>教师/职称</th><th>上课时间</th><th>操作</th></tr></table><div class="right_table_body" style="height:130px;overflow:hidden"><table style="width:600px"><tbody>'+Array.from({length:count},(_,i)=>'<tr data-id="'+code+i+'"><td><em>'+(i+1)+'</em></td><td><span>'+(i?'待选':'已选上')+'</span></td><td><div style="max-width:55px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">2026-2027-2 / '+code+' / 0'+(i+1)+'</div></td><td>'+(i?'陈老师':'李老师')+' · 讲师</td><td>'+(i?'周四 6–7 节':'周三 3–4 节')+'</td><td><button type="button" class="up">上移</button><button type="button" class="down">下移</button></td></tr>').join('')+'</tbody></table></div></div>'
  const old='<div id="school-rail" style="position:fixed;right:0;top:0;width:38px;height:100vh;background:#f90;z-index:9999"><span>选<br>课<br>信<br>息</span><span>已选</span><b>3</b></div>'
  const selected='<div class="right_div" style="right:-540px;width:530px"><div id="chosen">'+section('CS2401','数据结构',3,2)+section('EN2214','大学英语',2,1)+section('PR3013','工程实践',1.5,1)+'</div></div>'
  await p.setViewportSize({width:1920,height:1080})
  await check('自主选课','course','<div class="left_div">'+filters+list+'</div>'+old+selected)
  await p.evaluate(()=>{
    window.counts={rank:0,choice:0,query:0,reset:0}
    const chosen=document.querySelector('#chosen')
    const reorder=e=>{
      const button=e.target.closest('.up,.down')
      if(!button)return
      const tr=button.closest('tr'),parent=tr.parentElement
      if(button.classList.contains('up')&&tr.previousElementSibling)parent.insertBefore(tr,tr.previousElementSibling)
      else if(button.classList.contains('down')&&tr.nextElementSibling)parent.insertBefore(tr.nextElementSibling,tr)
      else return
      counts.rank++
      ;[...parent.rows].forEach((row,i)=>row.querySelector('em').textContent=String(i+1))
    }
    chosen.addEventListener('click',reorder)
    window.originalPreference=chosen.querySelector('tbody tr[data-id]')
    document.querySelector('#filters').addEventListener('click',e=>{
      if(!e.target.matches('.choice'))return
      e.preventDefault()
      counts.choice++
      e.target.classList.toggle('selected')
    })
    document.querySelector('#lookup').onclick=()=>{counts.query++}
    document.querySelector('#reset').onclick=()=>{
      counts.reset++
      for(const el of document.querySelectorAll('.choice.selected'))el.classList.remove('selected')
    }
  })
  const filter=p.locator('#filters')
  assert(!await p.locator('#school-rail').isVisible())
  await p.getByText('课程筛选',{exact:true}).waitFor()
  assert(!await filter.getByText('软件工程',{exact:true}).isVisible())
  await filter.getByText('星期二',{exact:true}).click()
  await filter.getByText('6',{exact:true}).click()
  await filter.getByText('有',{exact:true}).click()
  await p.getByRole('button',{name:/更多筛选/}).click()
  await filter.getByText('软件工程',{exact:true}).click()
  await p.locator('#lookup').click()
  await p.locator('.selected-criteria span').nth(3).waitFor()
  assert.deepEqual(await p.evaluate(()=>counts),{rank:0,choice:4,query:1,reset:0})
  const prefs=p.locator('[data-ny-preference]')
  assert.equal(await prefs.count(),4)
  const first=p.locator('tr[data-id=CS24010]')
  const second=p.locator('tr[data-id=CS24011]')
  await second.locator('.up').click()
  assert.equal(await prefs.first().getAttribute('data-id'),'CS24011')
  assert.equal(await second.locator('em').innerText(),'1')
  await second.locator('.down').click()
  assert.equal(await prefs.first().getAttribute('data-id'),'CS24010')
  assert(await p.evaluate(()=>originalPreference===document.querySelector('tr[data-id=CS24010]')))
  assert.equal(await p.evaluate(()=>counts.rank),2)
  await p.mouse.move(1,1)
  await p.screenshot({path:'enrollment-wide.png'})
  await p.locator('#reset').click()
  await p.locator('.selected-criteria').waitFor({state:'detached'})
  assert.equal(await p.evaluate(()=>counts.reset),1)
  await p.evaluate(html=>{
    document.getElementById('school-rail').remove()
    document.body.insertAdjacentHTML('beforeend',html)
    const area=document.querySelector('#chosen')
    area.innerHTML=area.innerHTML
  },old)
  await p.locator('#school-rail').waitFor({state:'hidden'})
  await first.locator('.down').click()
  assert.equal(await p.evaluate(()=>counts.rank),3)
  await p.setViewportSize({width:390,height:844})
  await p.waitForFunction(()=>document.querySelector('.right_div')?.inert,null,{timeout:2200})
  await p.getByRole('button',{name:/收起更多筛选/}).click()
  assert(!await p.locator('.right_div').isVisible())
  await p.screenshot({path:'enrollment-mobile.png'})
  await p.locator('.ny-sheet-handle').click()
  await p.waitForFunction(()=>document.querySelector('.right_div')?.getBoundingClientRect().y<320,null,{timeout:2200})
  await p.screenshot({path:'preferences-mobile.png',animations:'disabled'})
  const metrics=await p.evaluate(()=>{
    const el=document.querySelector('[data-ny-selected]'),row=el.querySelector('[data-ny-preference]'),filters=document.querySelector('#filters')
    return {oversize:[...el.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth-5).slice(0,6).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right]),w:innerWidth,doc:document.documentElement.scrollWidth,filter:filters.scrollWidth,fc:filters.clientWidth,sel:el.scrollWidth,sc:el.clientWidth,r:row.scrollWidth,rc:row.clientWidth}
  })
  console.log('mobile widths',metrics)
  assert(metrics.doc<=metrics.w+1&&metrics.sel<=metrics.sc+1&&metrics.filter<=metrics.fc+1&&metrics.r<=metrics.rc+1)
  await first.locator('.up').click()
  assert.equal(await p.evaluate(()=>counts.rank),4)
  await p.keyboard.press('Escape')
  assert.deepEqual(errors,[])
  await p.setViewportSize({width:1920,height:1080})
  const shell='<div class="filter-query" style="height:126px;border:1px solid #86b3e8;background:linear-gradient(white,#dbecff);padding:36px 55px"><div class="form-horizontal"><div class="input-group"><input type="text" placeholder="可输入课程号/课程名称/教学班名称/教师姓名/教师工号查询！"><span class="input-group-btn"><button id="run-query" type="button">查询</button><button id="clear-all" type="button">重置条件</button></span></div></div></div>'
  const summary='<dl class="picked"><dt>已选条件：</dt><dd style="width:80px"><ul><li style="border:1px solid orange;color:orange"><span>上课节次:4</span><a class="del" href="#">×</a></li><li><span>上课节次:7</span><a class="del" href="#">×</a></li></ul></dd></dl>'
  const base=choices('上课星期',['星期一','星期二','星期三','星期四','星期五','星期六','星期日'])+choices('上课节次',Array.from({length:12},(_,i)=>''+(i+1)))+choices('有无余量',['有','无'])+choices('是否重修',['是','否'])
  const extraRows=choices('开课学院',['计算机学院','通信与信息工程学院','更多'])+choices('年级',['2026','2025','2024'])+choices('专业',['软件工程','通信工程'])+choices('课程类别',['通识选修课','通识必修课'])+choices('教学模式',['中文教学','双语教学'])
  const form='<div id="filter-shell">'+shell+summary+base+'<div id="lazy-fields" style="height:0;display:none;overflow:hidden"></div><div style="border-top:1px solid blue" id="old-bar"><a href="#" id="old-expand"><span>展开</span></a></div></div>'
  const long='<div class="course-result" style="min-height:340px"><div class="course-heading" style="padding:45px"><font>(DEMO0001C)</font> <b>现代设计原理（双语）</b> <em>1.0 学分</em><span>教学班个数：1</span> <span>状态：未选</span></div><table class="table table-bordered tab-bor-col-1 tab-td-padding-5"><tr><th>教学班</th><th>上课教师</th><th>上课时间</th><th>教学地点</th><th>开课学院</th><th>已选/容量</th><th>操作</th></tr><tr><td>2026-2027-2-DEMO0001C-00000001-1</td><td>陈老师</td><td>星期六 3–5 节</td><td>教四 204</td><td>经济学院</td><td>32/50</td><td><button type="button" class="btn-primary">选课</button></td></tr></table></div>'
  const crowded=selected.replaceAll('<td><em>','<td><em style="position:absolute;left:10px;top:30px;float:left">').replaceAll('max-width:55px;','position:absolute;left:0;max-width:55px;').replaceAll('<td>周','<td>周').replaceAll('李老师 · 讲师','<span style="float:left;position:absolute;left:0">李老师 · 讲师</span>')
  await check('自主选课','course','<div class="left_div">'+form+long+'</div>'+old+crowded)
  await p.evaluate(extra=>{
    window.nativeExpands=0
    document.addEventListener('click',e=>{
      const close=e.target.closest('.del')
      if(close){e.preventDefault();close.closest('li').remove();return}
      const toggle=e.target.closest('#old-expand')
      if(toggle){
        e.preventDefault()
        window.nativeExpands++
        const next=toggle.textContent.trim()==='展开'
        toggle.innerHTML='<span>'+(next?'收起':'展开')+'</span>'
        const lazy=document.getElementById('lazy-fields')
        if(!next){lazy.style.display='none';return}
        setTimeout(()=>{
          lazy.innerHTML=extra
          lazy.style.display='block'
          lazy.style.height='auto'
          const old=document.querySelector('#filter-shell')
          old.querySelector('.ny-filter-title')?.remove()
          old.outerHTML=old.outerHTML
        },90)
      }
      if(e.target.matches('a.choice')){e.preventDefault();e.target.classList.toggle('on')}
    })
  },extraRows)
  await p.locator('.ny-filter-title').waitFor()
  assert(!await p.locator('#old-bar').isVisible())
  await p.getByRole('button',{name:/更多筛选/}).click()
  await p.locator('#lazy-fields').getByText('软件工程').waitFor()
  await p.getByRole('button',{name:/收起更多筛选/}).waitFor()
  assert.equal(await p.evaluate(()=>nativeExpands),1)
  await p.locator('#lazy-fields').getByText('软件工程').click()
  await p.locator('.picked .del').first().click()
  assert.equal(await p.locator('.picked li').count(),1)
  assert.equal(await p.locator('.ny-filter-title').count(),1)
  await p.waitForFunction(()=>document.querySelector('.course-heading').hasAttribute('data-ny-offering-title'),null,{timeout:1700})
  const report=await p.evaluate(()=>{
    const measure=s=>document.querySelector(s).getBoundingClientRect()
    const card=measure('[data-ny-preference]')
    const teacher=measure('[data-ny-pref-field=teacher] span')
    const classValue=measure('[data-ny-pref-field=class] div')
    return {box:measure('.filter-query').height,adv:measure('#lazy-fields').height,chip:document.querySelectorAll('[data-ny-chosen-chip]').length,
      teacher:teacher.left>=card.left&&teacher.top>=card.top&&teacher.bottom<=card.bottom,
      classValue:classValue.left>=card.left&&classValue.top>=card.top&&classValue.bottom<=card.bottom,
      overlaps:teacher.top<classValue.bottom-1}
  })
  console.log('dynamic filter and card measurements',report)
  await p.screenshot({path:'enrollment-dynamic.png',fullPage:true})
  assert(report.box<86&&report.adv>140&&report.teacher&&report.classValue&&!report.overlaps&&report.chip===1)
  await p.getByRole('button',{name:/收起更多筛选/}).click()
  await p.locator('#lazy-fields').getByText('软件工程').waitFor({state:'hidden'})
  await p.getByRole('button',{name:/更多筛选/}).click()
  await p.locator('#lazy-fields').getByText('软件工程').waitFor()
  assert.equal(await p.evaluate(()=>nativeExpands),3)
  assert.deepEqual(errors,[])
  console.log('PASS delayed native expansion, replaced form, single activation, chip removal, card alignment')
  console.log('PASS dynamic filters, reset, native delegated ranking events, replaced list, legacy rail removal, mobile fit')
}
