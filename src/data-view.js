import {h,ref} from 'vue'

export function createDataView(){
  const sortIndex=ref(-1)
  const reverse=ref(false)
  const collator=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'})
  return (report,filtered)=>{
    const fields=report.cols
    const index=sortIndex.value
    const sorted=[...filtered]
    if(index>=0&&index<fields.length)sorted.sort((a,b)=>{
      const x=a.values[index].value, y=b.values[index].value
      if(!x||!y)return x? -1:y?1:0
      const delta=Number.isFinite(+x)&&Number.isFinite(+y)?Number(x)-Number(y):collator.compare(x,y)
      return reverse.value?-delta:delta
    })
    return h('div',{class:'modern-results'},[
      h('div',{class:'data-title'},[h('b','查询结果'),h('small','本页 '+sorted.length+' 条')]),
      h('div',{class:'data-scroll'},h('table',{class:'new-data'},[
        h('thead',h('tr',fields.map((col,i)=>h('th',{scope:'col','aria-sort':index===i?reverse.value?'descending':'ascending':'none'},
          h('button',{type:'button',onClick:()=>{reverse.value=index===i?!reverse.value:false;sortIndex.value=i}},[col.name,h('span',index===i?reverse.value?'↓':'↑':'↕')]))))),
        h('tbody',sorted.map(({node,values})=>h('tr',{
          onClick:()=>node.isConnected&&node.click(),
          onDblclick:()=>node.isConnected&&node.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})),
          class:node.matches('.ui-state-highlight,[aria-selected=true]')?'selected':''
        },values.map(({value,col})=>h('td',{class:col===report.score?'grade':col===report.title?'emphasis':''},[
          col===report.score?h('b',value||'—'):value||'—'
        ])))))
      ])),
      !sorted.length?h('p','没有匹配的记录'):null
    ])
  }
}
