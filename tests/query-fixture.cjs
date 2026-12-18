const {page}=require('./results-fixture.cjs')
const head=title=>'<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{font:15px system-ui;margin:0}*{box-sizing:border-box}.modal{background:#14254169;z-index:1100}.modal-content,.modal-body{background:white;border-radius:20px}.modal-footer{padding:14px;text-align:right}table{width:100%}a{color:#2675e3}.form-group{height:34px}.col-md-4{float:left;width:33%}.table-bordered th{min-width:80px;white-space:nowrap}label{display:inline-block}.modal-title{font-size:17px;margin:0}</style></head><body>'
const shell=(title,content,id='viewModal')=>'<div class="bootbox modal sl_mod my-modal in" role="dialog" id="'+id+'"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><button class="close" data-dismiss="modal" onclick="this.closest(&quot;.modal&quot;).remove()">×</button><h4 class="modal-title">'+title+'</h4></div><div class="modal-body"><div class="bootbox-body">'+content+'</div></div><div class="modal-footer"><button type="button" data-dismiss="modal" onclick="this.closest(&quot;.modal&quot;).remove()">关闭</button></div></div></div></div>'
const action='<div class="row sl_add_btn"><div class="btn-toolbar pull-right"><button id="shcExcel" onclick="window.xls=1">输出 EXCEL</button><button id="shcPDF">输出 PDF</button><button>表格</button><button>列表</button></div></div>'
const title='<tr><td colspan="9"><div class="timetable_title"><h6 class="pull-left">2026–2027 学年第 1 学期</h6>示例班级课表</div></td></tr>'
const other='<tr><td colspan="9"><div class="timetable_title"><span class="red">其它课程：</span><span>专业实习 林老师（共3周）/1–3周/无；　毕业设计（论文） 赵老师（共14周）/4-17周/无；　自主学习 李老师（共18周）/1-18周/无；　实践训练 钱老师（共4周）/5-8周/无；</span></div></td></tr>'
const grid=rows=>'<div id="ylkbTable" class="tab-content"><div id="table1" class="tab-pane active"><table class="table timetable1" id="kbgrid_table_0">'+title+rows+'</table></div></div>'
const subjects=[
  [1,0,'离散数学','教二 306','林老师'],[1,3,'数字电路','教三 201','周老师'],
  [3,1,'通信原理','教一 115','陈老师'],[3,4,'计算机网络','教二 204','秦老师'],
  [6,2,'数字电路','教三 201','周老师'],[8,0,'Web 开发基础','教四 205','李老师、吴老师']
]
const days='<tr><th>时间段</th><th>节次</th>'+[...'一二三四五六日'].map(s=>'<th>星期'+s+'</th>').join('')+'</tr>'
const lesson=([n,d,name,room,teacher])=>'<td rowspan="2"><div class="timetable_con"><p class="title">'+name+'</p><p><span title="节/周"><i></i></span>('+n+'-'+(n+1)+'节)1-16周</p><p><span title="上课地点"></span>'+room+'</p><p><span title="教师"></span>'+teacher+'</p></div></td>'
let rows=''
for(let n=1;n<=12;n++){
 rows+='<tr>'+({1:'<td rowspan="5">上午</td>',6:'<td rowspan="4">下午</td>',10:'<td rowspan="3">晚上</td>'}[n]||'')+'<td>'+n+'</td>'
 for(let d=0;d<7;d++){
  const item=subjects.find(([t,day])=>day===d&&t===n)
  if(item)rows+=lesson(item)
  else if(!subjects.some(([t,day])=>day===d&&t===n-1))rows+='<td></td>'
 }
 rows+='</tr>'
}
const preview=shell('课表预览',action+grid(days+rows+other))
const empty=head('个人课表查询')+'<form class="form-horizontal"><label>学年　<select><option>2026–2027</option></select></label>　<label>学期　<select><option>2</option></select></label>　<button type="button" class="btn-primary">查询</button></form>'+action.replace(/<button id="shcExcel".*?<\/button>/,'')+grid(other)+'</body></html>'
const names=['课程号','时间','场地','教师','教师职称','教学班','教学班组成','课程性质','课程归属','学分','学时','课程类别','考核方式']
const settings=shell('设置','<form class="form-horizontal"><div class="row"><div class="col-md-12"><table class="table"><thead><tr><th></th><th>字段名称</th><th>是否显示</th></tr></thead><tbody>'+names.map((name,i)=>
 '<tr class="sort-item"><td>'+(i+1)+'</td><td>'+name+'</td><td><div class="btn-group">'+[true,false].map(on=>'<label class="btn '+(on===[1,2,3,9].includes(i)?'active btn-primary':'')+'"><input type="radio" name="f'+i+'" value="'+Number(on)+'">'+(on?'是':'否')+'</label>').join('')+'</div></td></tr>').join('')+'<tr><td colspan="3"></td></tr></tbody></table></div></div></form>','xszdConfigModal')
const klass=head('班级课表查询')+'<div class="ui-jqgrid"><div class="ui-jqgrid-view"><table class="ui-jqgrid-htable"><tr><th>班级</th><th>年级</th><th>专业</th></tr></table><table class="ui-jqgrid-btable"><tbody><tr class="jqgrow"><td><a href="#">预览课表</a></td><td>2025</td><td>信息工程</td></tr></tbody></table></div></div><script>window.switchChanges=0;document.addEventListener("change",e=>{if(e.target.matches("input[type=radio]")){switchChanges++;for(const label of e.target.closest(".btn-group").children){const selected=label.contains(e.target);label.classList.toggle("active",selected);label.classList.toggle("btn-primary",selected)}}})</script></body></html>'
const grade=page().replace('学生成绩查询','信息查询')
const detail=shell('查看成绩详情','<div class="table-responsive"><table id="subtab" class="table"><thead><tr><td>成绩分项</td><td>成绩分项比例</td><td>成绩</td></tr></thead><tbody><tr><td>平时成绩</td><td>30%</td><td>90</td></tr><tr><td>期末成绩</td><td>70%</td><td>59</td></tr></tbody></table><span>成绩以学校公布为准</span></div>')
const col=body=>'<div class="col-md-4 col-sm-6"><div class="form-group">'+body+'</div></div>'
const field=(name,option)=>col('<label class="col-sm-3 control-label">'+name+'</label><div class="col-sm-9"><select class="form-control"><option>'+option+'</option></select></div>')
const numbers=(n,start=1)=>Array.from({length:n},(_,i)=>'<th class="selectTH ui-selectee">'+(start+i)+'</th>').join('')
const filter=(name,first,second='')=>col('<table class="table table-bordered text-center" style="width:520px;float:right"><thead><tr><th rowspan="'+(second?2:1)+'">'+name+'</th>'+first+'<th rowspan="'+(second?2:1)+'"><a href="#">清空</a></th></tr>'+(second?'<tr>'+second+'</tr>':'')+'</thead></table>')
const room=head('查询空闲教室')+'<form id="searchForm" class="form-horizontal"><div class="row">'+field('学年学期','2026–2027–1')+field('校区','仙林')+field('楼号','全部')+'<div id="azcjy_div">'+filter('周次',numbers(10),numbers(10,11))+filter('星期',numbers(7))+filter('节次','<th colspan="5">上午</th><th colspan="4">下午</th><th colspan="3">晚上</th>',numbers(12))+'</div></div></form><div style="text-align:right"><button class="btn-primary">查询</button></div><script>window.hits=0;document.addEventListener("click",e=>{if(e.target.matches(".selectTH")){hits++;e.target.classList.toggle("ui-selected")}else if(e.target.matches("th a")){e.preventDefault();e.target.closest("table").querySelectorAll(".ui-selected").forEach(n=>n.classList.remove("ui-selected"))}})</script></body></html>'

const termGrid=(grade)=>{
 const fields=grade?['学年','学期','课程代码','课程名称','学分','成绩','绩点','课程性质']:['学年','学期','课程名称','开课学院','学分','教师']
 const rows=[['2025–2026','1','离散数学','理学院','2','林老师'],['2025–2026','1','通信技术','信息学院','3','王老师'],['2025–2026','1','工程设计','工程学院','1','许老师']].map(([year,term,name,dept,credit,teacher],i)=>grade?[year,term,'TE'+i,name,credit,['合格','85','59'][i],['2.50','3.50','0'][i],'必修']:[year,term,name,dept,credit,teacher])
 const id=grade?'ckCjTabGrid':'ckXkTabGrid'
 return '<div class="ui-jqgrid"><div class="ui-jqgrid-view"><div class="ui-jqgrid-hdiv"><table class="ui-jqgrid-htable"><tr class="ui-jqgrid-labels">'+fields.map(f=>'<th>'+f+'</th>').join('')+'</tr></table></div><div class="ui-jqgrid-bdiv"><table class="ui-jqgrid-btable" id="'+id+'"><tbody>'+rows.map((r,i)=>'<tr class="jqgrow"'+(i?' style="display:none"':'')+'>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div><div class="ui-jqgrid-pager"><select class="ui-pg-selbox" onchange="window.fetched++;for(const row of this.closest(&quot;.ui-jqgrid&quot;).querySelectorAll(&quot;.jqgrow&quot;))row.style.display=&quot;&quot;"><option>1</option><option>500</option></select></div></div>'
}
const profile=head('查询个人信息')+'<style>.tab-pane:not(.active){display:none}.ui-jqgrid-bdiv{overflow:auto}.nav-tabs{display:flex;list-style:none;gap:24px;padding:16px}</style><ul class="nav-tabs"><li><a href="#content_xsxxgl_xscjxx">成绩信息</a></li><li><a href="#content_xsxxgl_xsxkxx">选课信息</a></li><li><a href="#content_xsxxgl_pyfaxx">培养方案</a></li></ul><div class="tab-content"><div class="tab-pane active" id="content_xsxxgl_xscjxx">'+termGrid(true)+'</div><div class="tab-pane" id="content_xsxxgl_xsxkxx">'+termGrid(false)+'</div><div class="tab-pane" id="content_xsxxgl_pyfaxx"><iframe id="pyfaFrame" width="100%" height="600" srcdoc="<p>培养方案</p>"></iframe></div></div><script>window.fetched=0;for(const a of document.querySelectorAll(".nav-tabs a"))a.onclick=e=>{e.preventDefault();document.querySelector(".tab-pane.active").classList.remove("active");document.querySelector(a.hash).classList.add("active")}</script></body></html>'
module.exports={klass,preview,settings,empty,room,grade,detail,profile}
