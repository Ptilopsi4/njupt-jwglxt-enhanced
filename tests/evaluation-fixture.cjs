const choices=(name,labels,selected=-1,disabled=[])=>labels.map((option,i)=>
  '<div class="radio-inline input-xspj input-xspj-'+i+'"><label><input class="radio-pjf" name="'+name+'" type="radio" value="code-'+(9-i)+'"'+
  (i===selected?' checked':'')+(disabled.includes(i)?' disabled':'')+'>'+option+'</label></div>').join('')
const question=(i,title,prompt,labels,selected=-1,disabled=[])=>'<blockquote><p>'+title+'</p></blockquote>'+
  '<table class="table table-bordered table-xspj"><tbody><tr class="tr-xspj"><td style="width:400px"><span class="red">*</span> '+prompt+
  '</td><td><div class="form-group"></div>'+choices('rating'+i,labels,selected,disabled)+'</td></tr></tbody></table>'
const scale=['很好','较好','一般','较差','很差']
const form=question(0,'教学内容','课程内容是否清晰，重点和难点是否讲解充分？',scale)+
  question(1,'教学方法','教师能否结合案例解释抽象的知识点？',['完全符合','比较符合','基本符合','不太符合','不符合'],1)+
  question(2,'课堂互动','你在课堂上有多少机会提问或表达观点？',['经常','偶尔','很少'])+
  question(3,'学习反馈','对作业的反馈是否及时并有帮助？',['及时且有帮助','有反馈','偶尔反馈','未反馈'],0)+
  question(4,'课程资源','课程资料是否便于课后复习？',['是','否'])+
  '<blockquote><p>其他意见</p></blockquote><table class="table table-xspj"><tbody><tr class="tr-xspj"><td>课程有哪些可以改进的地方？</td><td><div class="input-xspj"><div class="form-group"><p>可选填</p><textarea class="form-control input-zgpj" maxlength="500"></textarea></div></div></td></tr></tbody></table>'
const list=[['未评','林老师','数字逻辑设计','示例教学班 01','48'],['已保存','沈老师','大学英语','示例教学班 02','32'],['已提交','周老师','数据结构与算法','示例教学班 03','48']]
const rows=list.map((row,i)=>'<tr class="jqgrow '+(i===0?'ui-state-highlight':'')+'"><td style="display:none">hidden</td>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')
const nav=id=>'<td class="ui-pg-button" id="'+id+'_pager"><span></span></td>'
const pager='<div id="pager" class="ui-jqgrid-pager"><div class="ui-pager-control"><table class="ui-pg-table"><tbody><tr><td></td><td id="pager_center"><table class="ui-pg-table"><tr>'+
  nav('first')+nav('prev')+'<td class="ui-pg-button"><span class="ui-separator"></span></td><td><input class="ui-pg-input" value="1"> / 1</td>'+nav('next')+nav('last')+
  '<td><select class="ui-pg-selbox"><option>15</option><option>30</option></select></td></tr></table></td><td></td></tr></tbody></table></div></div>'
const markup='<!DOCTYPE html><html lang="zh"><head><title>学生评价</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<style>body{font:15px system-ui;margin:0}*{box-sizing:border-box}table{width:100%}.row{margin-inline:-10px}.red{color:#de4e5b}.col-md-3{width:25%}.col-md-9{width:75%}.radio-inline{display:inline-block;margin-left:10px}.input-xspj label{white-space:nowrap}.panel-title{margin:0}.table-xspj{margin:0 0 18px}.panel-heading{padding:12px}.ui-jqgrid-sortable{cursor:pointer}blockquote{margin:0}.panel-pjdx blockquote p{border-left:5px solid #0770cc}p{margin:6px 0}.btn-group button{border:0}.ui-jqgrid-bdiv{overflow:auto}#ajaxForm1 .col-sm-4{text-align:right}</style></head><body>'+
 '<div class="innerContainer"><div class="row"><div class="col-md-3"><div class="panel"><div class="panel-heading"><h3 id="kctitle" class="panel-title">可评价教学班　已保存 <a id="bc">1</a>　已提交 <a id="tj">1</a>　未评 <a id="wp">1</a></h3><h3 class="panel-title" id="pjzttts">选择教学班，查看对应的评价表。</h3></div>'+
 '<div class="panel-body jxb-body"><div class="ui-jqgrid" id="gbox_tempGrid"><div class="ui-jqgrid-view"><div class="ui-jqgrid-hdiv"><table class="ui-jqgrid-htable"><thead><tr class="ui-jqgrid-labels"><th style="display:none">id</th>'+['状态','教师','课程','教学班','学时'].map(label=>'<th style="width:140px"><div class="ui-jqgrid-sortable">'+label+'</div></th>').join('')+'</tr></thead></table></div>'+
 '<div class="ui-jqgrid-bdiv"><div><table class="ui-jqgrid-btable" id="tempGrid" style="width:720px"><tbody>'+rows+'</tbody></table></div></div></div>'+pager+'</div></div></div></div>'+
 '<div class="col-md-9"><div class="panel"><div class="panel-heading"><h3 class="panel-title">教学评价</h3></div><div id="panel_content" class="panel-body"><form id="ajaxForm1"><div class="row"><div class="col-sm-8">请结合本学期的实际学习体验进行评价。</div><div class="col-sm-4"><span id="jsxm">林老师</span></div></div>'+
 '<div class="panel-body xspj-body"><div class="panel panel-pjdx"><div class="panel-heading"><h4 class="panel-title">数字逻辑设计　<i>示例教学班 01</i></h4></div><div class="panel-body" id="qs">'+form+'</div>'+
 '<div class="panel-footer" id="pyDiv"><p>综合评价</p><div class="input-xspj"><textarea class="form-control"></textarea></div></div></div>'+
 '<div class="row"><div class="btn-toolbar"><div class="btn-group"><button type="button" id="btn_xspj_bc">保存</button><button type="button" id="btn_xspj_tj">提交</button></div></div></div></div></form></div></div></div></div></div>'+
 '<script>window.sorts=[];document.querySelector(".ui-jqgrid-labels").onclick=e=>sorts.push(e.target.textContent);window.changes=[];window.actions=[];const form=document.getElementById("ajaxForm1");form.addEventListener("change",e=>{if(e.target.type==="radio")changes.push([e.target.name,e.target.value])});form.addEventListener("click",e=>{if(e.target.tagName==="BUTTON")actions.push(e.target.id)});form.addEventListener("submit",e=>{e.preventDefault();actions.push("unexpected")});tempGrid.onclick=e=>{if(e.target.closest("tr"))window.clicks=(window.clicks||0)+1}</script></body></html>'
module.exports={markup,question,choices}
