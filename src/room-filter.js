// The picker uses selectable table headers with the university's own
// Ctrl-click and drag handling. Reflow those same nodes, never clone them.
export function tagRoomFilter(table){
  const name=table.rows[0]?.cells[0]?.textContent.replace(/\s/g,'')||''
  const kind=/周次/.test(name)?'week':/星期/.test(name)?'day':/节次/.test(name)?'period':'other'
  table.dataset.nyRoomPicker=kind
  table.closest('form,.form-horizontal')?.setAttribute('data-ny-room-query','')
  const group=table.closest('.form-group')||table.parentElement
  group.dataset.nyRoomGroup=''
  const column=group.closest('[class*="col-"]')||group
  column.dataset.nyRoomColumn=kind
  const band=column.parentElement
  if(band&&!band.matches('form,body'))band.dataset.nyRoomBand=''
  const bands=[]
  let bandIndex=1
  function setBand(cell,i){
    if(cell.style.getPropertyValue('--ny-band')!==String(i))cell.style.setProperty('--ny-band',String(i))
  }
  for(const row of table.rows){
    for(const cell of row.cells){
      if(cell.matches('.selectTH')){
        if(bands.length)setBand(cell,bands.shift())
        continue
      }
      const label=cell.textContent.trim().replace(/\s/g,'')
      if(/清空|重置/.test(label))cell.dataset.nyRoomLabel='clear'
      else if(/上午|下午|晚上|晚间/.test(label)){
        cell.dataset.nyRoomLabel='section'
        setBand(cell,++bandIndex)
        bands.push(...Array(cell.colSpan).fill(bandIndex))
        const span=String(cell.colSpan)
        if(cell.style.getPropertyValue('--ny-periods')!==span)cell.style.setProperty('--ny-periods',span)
      }else if(label===name)cell.dataset.nyRoomLabel='title'
    }
  }
}
