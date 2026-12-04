/* Desktop behaviour for PlateReport.html: drop files anywhere, keyboard shortcuts, selection summary. */
Object.assign(I18N_TH,{
 'Drop Work Order files here':'ลากไฟล์ Work Order มาวางที่นี่',
 'Export the Work Order report from CMMS as Excel (.xlsx), then drop it here or choose it from your computer.':'ส่งออกรายงาน Work Order จาก CMMS เป็น Excel (.xlsx) แล้วลากมาวาง หรือเลือกไฟล์จากเครื่อง',
 'Sign and export':'เซ็นชื่อและส่งออก','selected':'รายการที่เลือก','Save as PDF':'บันทึกเป็น PDF',
 'Drop to add work orders':'วางเพื่อเพิ่มใบงาน','Use an Excel file (.xlsx)':'ใช้ไฟล์ Excel (.xlsx)','Open with':'เปิดด้วย'});
(function(){
  const init=()=>{
  const host=document.getElementById('wbHost');if(!host||!host.querySelector('.wb-go'))return;
  const go=host.querySelector('.wb-go'),act=go.querySelector('.wb-act'),list=host.querySelector('#wbList');
  const h=document.createElement('div');h.className='wb-go-h';h.textContent='Sign and export';go.insertBefore(h,go.firstChild);
  const info=document.createElement('div');info.id='selInfo';act.insertBefore(info,act.firstChild);
  const upd=()=>{const c=[...list.querySelectorAll('input[data-on]')],n=c.filter(x=>x.checked).length;
    info.innerHTML='<b>'+n+' / '+c.length+'</b> <span>selected</span>';
    ['#wbPrint','#wbZip'].forEach(s=>{const b=host.querySelector(s);if(b)b.disabled=!n;});};

  new MutationObserver(upd).observe(list,{childList:true,subtree:true});
  host.addEventListener('change',upd);upd();

  const veil=document.createElement('div');veil.id='dropVeil';veil.innerHTML='<span>Drop to add work orders</span>';document.body.appendChild(veil);
  let depth=0;const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();depth++;document.body.classList.add('dragging');});
  addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});
  addEventListener('dragleave',e=>{if(!hasFiles(e))return;if(--depth<=0){depth=0;document.body.classList.remove('dragging');}});
  addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();depth=0;document.body.classList.remove('dragging');
    const fs=[...e.dataTransfer.files].filter(f=>/\.xlsx?$/i.test(f.name));
    if(!fs.length){toast('Use an Excel file (.xlsx)',false);return;}
    if(window.__wb&&window.__wb.add)window.__wb.add(fs);});

  addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('.cmm-ov'))return;
    const k=e.key.toLowerCase(),hit=s=>{const b=host.querySelector(s);if(b&&!b.disabled){e.preventDefault();b.click();}};
    if(k==='o')hit('#wbAdd,[data-add]');else if(k==='p'||k==='s')hit('#wbPrint');
    else if(k==='1')hit('.wb-tabs [data-t=PM]');else if(k==='2')hit('.wb-tabs [data-t=CM]');});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
