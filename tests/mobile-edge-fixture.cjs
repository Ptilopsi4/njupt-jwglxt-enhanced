const rows=(label,items)=>'<dl class="filter-row"><dt>'+label+'：</dt><dd>'+items.map(t=>'<a class="pick" href="#">'+t+'</a>').join('')+'</dd></dl>'
const filters=rows('上课星期',[...'一二三四五六日'].map(n=>'星期'+n))+
  rows('上课节次',Array.from({length:12},(_,i)=>String(i+1)))+rows('有无余量',['有','无'])+rows('是否重修',['是','否'])+
  rows('开课学院',['通信与信息工程学院','计算机学院','信息学院','自动化学院','外国语学院','更多'])+
  rows('年级',['2030','2029','2028','2027','2026','2025','2024','2023','2022','2021'])+
  rows('学院',['现代邮政学院','理学院','电子科学与工程学院','通信与信息工程学院','自动化学院','计算机学院'])+
  rows('专业',['计算机科学与技术','软件工程','电子信息工程'])+rows('课程类别',['通识选修课','专业选修课'])+
  rows('课程性质',['必修','限选','任选'])+rows('教学模式',['中文教学','双语教学'])
const course=(name,id)=>'<div class="course-group"><div class="caption">('+id+') <strong>'+name+'</strong>　3 学分</div>'+
  '<table class="right_table_head"><tr><th>志愿</th><th>选上否</th><th>教学班</th><th>教师/职称</th><th>上课时间</th><th>操作</th></tr></table>'+
  '<div class="right_table_body"><table><tbody><tr><td>1</td><td>已选上</td><td>'+id+'-01</td><td>陈老师</td><td>周三 3–4 节</td><td><button type="button" class="move">上移</button></td></tr></tbody></table></div></div>'
const panel='<div class="right_div" id="selected">'+['数据结构','程序设计','通信原理','大学英语'].map((n,i)=>course(n,'AB'+(300+i))).join('')+'</div>'
const grip='<div class="right_side_btn">选课信息　已选 4</div>'
const rail='<div class="old-fixed" id="shell-frame">'+grip+panel+'</div>'
const markup='<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>自主选课</title>'+
  '<style>body{font:15px system-ui; margin:0; min-height:1800px} *{box-sizing:border-box}.filter-row{margin:0;padding:16px}.filter-row dd{padding:0;margin:0}'+
  '.old-fixed{background:#f0f0f0;box-shadow:-2px 0 5px #0003;position:fixed;right:-430px;width:470px;top:0;bottom:0;z-index:994;border-left:1px solid #ddd;overflow:visible}'+
  '.old-fixed:after{position:absolute;content:"";top:0;left:0;bottom:0;width:35px;background:#f0f0f0}'+
  '.right_side_btn{position:absolute;left:0;width:40px;height:100%;background:orange;color:white}'+
  '.side-shadow{position:fixed;inset:0 -320px 0 auto;width:358px;box-shadow:-3px 0 5px #0003;background:#eee;z-index:1001}'+
  '.old-transform{transform:translate3d(0,0,0);height:100dvh;overflow:hidden}.unrelated{position:fixed;right:0;top:48%;z-index:995;width:18px;height:28px;background:#ccf}'+
  '</style></head><body><main class="left_div"><div id="filters"><div class="search-row"><input placeholder="课程号 / 课程名 / 教学班名称 / 教师姓名"><button id="search" type="button">查询</button><button type="button" id="reset">重置条件</button></div>'+filters+'</div></main>'+rail+
  '<script>window.up=0; window.resets=0; document.getElementById("reset").onclick=()=>window.resets++;document.body.addEventListener("click",e=>{if(e.target.matches(".move"))window.up++; if(e.target.matches(".pick")){e.preventDefault();e.target.classList.toggle("selected")}})</script></body></html>'

// Recreate the separate handle and the two custom scrollbar tracks on the
// school page. The horizontal one is positioned against the viewport after
// display:contents removes its former containing block.
const tracks='<div class="mCSB_scrollTools mCSB_scrollTools_vertical"></div>'+
 '<div class="mCSB_scrollTools mCSB_scrollTools_horizontal"><div class="mCSB_dragger"></div></div>'
const schoolRail='<div class="outer" id="shell-frame">'+
 '<div class="outer_left"><span>选<br>课<br>信<br>息</span><span>已<br>选</span><i>⬅</i><b>4</b></div>'+
 '<div class="outer_right"><div class="outer_right_wrapper mCustomScrollbar _mCS_1">'+
 '<div class="mCustomScrollBox mCS-light mCSB_vertical_horizontal mCSB_outside">'+
 '<div class="mCSB_container"><div class="w_680">'+panel+'</div></div></div>'+tracks+'</div></div></div>'
const schoolStyles='<style>'+
 '.outer{position:fixed;right:0;top:0;width:40px;height:100vh;background:#eee}'+
 '.outer_left{position:relative;width:40px;height:320px;background:#fd9b00;color:white;text-align:center;padding-top:36px;float:left}'+
 '.outer_left span,.outer_left b,.outer_left i{display:block}'+
 '.outer_right{position:absolute;left:50px;top:0;width:0;height:100%}'+
 '.outer_right_wrapper,.mCustomScrollBox,.mCSB_container{position:relative}.mCustomScrollBox{overflow:hidden}.w_680{width:740px}'+
 '.mCSB_scrollTools{position:absolute;z-index:900;background:#7779}.mCSB_scrollTools_horizontal{height:4px;left:0;right:0;top:calc(100vh + 10px)}'+
 '.mCSB_dragger{width:70%;background:#777;height:100%}.mCSB_scrollTools_vertical{right:0;top:0;bottom:0;width:4px}'+
 '.left_div{padding-bottom:280px}.offerings{margin-top:28px;max-width:100%;overflow-x:auto}.offerings table{min-width:1040px}'+
 '</style>'
const offering='<div class="table-responsive offerings"><table class="table"><thead><tr>'+
 ['课程名称','教学班','上课时间','学分','教师','上课地点','操作'].map(x=>'<th>'+x+'</th>').join('')+
 '</tr></thead><tbody><tr><td>离散数学</td><td>01</td><td>周一 1–2 节</td><td>3</td><td>林老师</td><td>教室 101</td><td><button type="button">详情</button></td></tr></tbody></table></div>'
const schoolMarkup=markup.replace('</head>',schoolStyles+'</head>').replace(rail,schoolRail)
 .replace('</main>',offering+'</main>')
 .replace('电子信息工程</a>','电子信息工程</a><a class="pick" href="#">信息安全</a><a class="pick" href="#">通信工程</a><a class="pick" href="#">智能科学与技术</a>')
module.exports={markup,rail,grip,panel,schoolMarkup,tracks}
