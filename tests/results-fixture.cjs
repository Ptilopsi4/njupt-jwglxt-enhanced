const sample=[
 ['计算机模型设计实训（课程设计）',2,'优秀','4.50','必修'],
 ['离散数学',3,'85','3.50','必修'],
 ['通信原理',3,'60','1.00','必修'],
 ['应用物理',2,'59','0.00','必修'],
 ['信息设计',1,'100','5.00','选修'],
 ['大学英语',4,'良好','3.50','必修'],
 ['数据结构',3,'未出分','','必修'],
 ['体育训练',1,'不及格','','必修'],
 ['艺术概论',2,'91','4.10','选修','是']
]
const head=(title)=>'<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{margin:0;font:15px system-ui}*{box-sizing:border-box}table{width:100%}form{display:flex;gap:12px;align-items:center;flex-wrap:wrap}a{color:#1769e2} .ui-jqgrid-bdiv{overflow:auto}</style><body>'
const years='<form class="form-horizontal"><label>学年 <select id="xnm"><option value="">全部</option><option selected value="2025">2025–2026</option></select></label><label>学期 <select id="xqm"><option value="">全部</option><option selected value="3">1</option></select></label><button type="button" id="search_go" class="btn btn-primary">查询</button></form>'
function page(roster=false){
 const fields=['查看','课程名称','学年','学期','学分','成绩','绩点','课程性质','课程代码','是否成绩作废']
 const rows=sample.map(([course,credit,score,point,type,voided],i)=>['<a href="#" class="clj" onclick="window.did='+i+';return false">查看</a>',course,'2025–2026','1',credit,score,point,type,'CS00'+i,voided||'否'])
 const remove=(_,i)=>!roster||![5,6,9].includes(i)
 const table='<div class="ui-jqgrid"><div class="ui-jqgrid-view"><div class="ui-jqgrid-hdiv"><table class="ui-jqgrid-htable"><thead><tr class="ui-jqgrid-labels">'+fields.filter(remove).map(f=>'<th>'+f+'</th>').join('')+'</tr></thead></table></div><div class="ui-jqgrid-bdiv"><table class="ui-jqgrid-btable" id="tabGrid"><tbody></tbody></table></div></div><div class="ui-jqgrid-pager"><select class="ui-pg-selbox"><option>2</option><option>50</option><option>100</option></select></div></div>'
 const html=rows.map(row=>'<tr class="jqgrow">'+row.filter(remove).map(v=>'<td>'+v+'</td>').join('')+'</tr>')
 return head(roster?'选课名单查询':'学生成绩查询')+years+table+'<script>window.requests=0;const data='+JSON.stringify(html)+';tabGrid.p={rowNum:2,records:0};search_go.onclick=()=>{window.requests++;const list=xnm.value?data.slice(0,2):data;setTimeout(()=>{tabGrid.p.records=list.length;tabGrid.tBodies[0].innerHTML=list.slice(0,tabGrid.p.rowNum).join("")},40)}</script></body></html>'
}
function course(){
 const rows=['线性代数','数字电路与逻辑设计','交互设计导论','网络安全基础','计算机模型设计实训（课程设计）','通信工程导论','知识产权与创新','社会学概论','美术鉴赏','法语入门'].map((c,i)=>
  '<div class="panel panel-info"><div class="panel-heading kc_head" style="height:30px"><h3 class="panel-title" style="height:30px">'+
  ([2,6].includes(i)?'<span style="margin-right:-40px;width:120px"><font>【有预修课】</font></span>':'')+
  '<span class="kcmc">(CS'+(1020+i)+')<a onclick="window.detail='+i+';return false" href="#">'+c+'</a><i class="l-kc-xf"> - '+(i%3+1)+'.0 学分</i></span><span>教学班个数：'+(i%3+1)+'</span><span>状态：'+(i===3?'已选':'未选')+'</span></h3></div><div class="panel-body table-responsive" style="display:none"><table class="table"><tr><th>教学班</th><th>教师</th><th>操作</th></tr><tr><td>01</td><td>林老师</td><td><button onclick="window.enroll++">选课</button></td></tr></table></div></div>')
 return head('自主选课')+'<div class="innerContainer"><div class="tjxk_list">'+rows.slice(0,4).join('')+'</div><div><a id="more" href="#" onclick="window.addBatch();return false;">点此查看更多</a></div></div><script>const rows='+JSON.stringify(rows)+';window.batches=0;window.enroll=0;window.addBatch=()=>{const i=4+3*window.batches++;setTimeout(()=>{document.querySelector(".tjxk_list").insertAdjacentHTML("beforeend",rows.slice(i,i+3).join(""));if(i+3>=rows.length)more.remove()},120)}</script></body></html>'
}
module.exports={page,course}
