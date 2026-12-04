/* Desktop behaviour for PlateReport.html: drop files anywhere, keyboard shortcuts, selection summary. */
Object.assign(I18N_TH,{
 'Drop Work Order files here':'ลากไฟล์ Work Order มาวางที่นี่',
 'Export the Work Order report from CMMS as Excel (.xlsx), then drop it here or choose it from your computer.':'ส่งออกรายงาน Work Order จาก CMMS เป็น Excel (.xlsx) แล้วลากมาวาง หรือเลือกไฟล์จากเครื่อง',
 'Sign and export':'เซ็นชื่อและส่งออก','selected':'รายการที่เลือก','Save as PDF':'บันทึกเป็น PDF',
 'Copy text':'คัดลอกข้อความ','Text copied':'คัดลอกข้อความแล้ว','Select a work order first':'เลือกใบงานก่อน','Drop to add work orders':'วางเพื่อเพิ่มใบงาน','Use an Excel file (.xlsx)':'ใช้ไฟล์ Excel (.xlsx)','Open with':'เปิดด้วย'});
(function(){
  const init=()=>{
  const host=document.getElementById('wbHost');if(!host||!host.querySelector('.wb-go'))return;
  const go=host.querySelector('.wb-go'),act=go.querySelector('.wb-act'),list=host.querySelector('#wbList');
  const h=document.createElement('div');h.className='wb-go-h';h.textContent='Sign and export';go.insertBefore(h,go.firstChild);
  const info=document.createElement('div');info.id='selInfo';act.insertBefore(info,act.firstChild);
  const upd=()=>{const c=[...list.querySelectorAll('input[data-on]')],n=c.filter(x=>x.checked).length;
    info.innerHTML='<b>'+n+' / '+c.length+'</b> <span>selected</span>';
    ['#wbPrint','#wbZip','#wbCopy'].forEach(s=>{const b=host.querySelector(s);if(b)b.disabled=!n;});};

  /* Copy text: the selected work orders as plain tab-separated text (paste into Word / Excel / anywhere). */
  const cpy=document.createElement('button');cpy.type='button';cpy.className='btn btn-soft';cpy.id='wbCopy';cpy.textContent='Copy text';
  act.appendChild(cpy);
  const clean=x=>x.replace(/ /g,' ').replace(/\s+/g,' ').replace(/(\S)(\d - )/g,'$1  $2').trim();
  const woText=L=>{const box=document.createElement('div'),sg={sig:{},today:woToday(),useWoDate:true},out=[];
    box.innerHTML=L.map(d=>wbSheetHtml(d,sg)).join('');
    box.querySelectorAll('section.sh').forEach((sec,i)=>{if(i)out.push('','');
      sec.querySelectorAll('.hd h1,.hd .no,.hd .st,.sec,tr').forEach(el=>{
        if(el.tagName==='TR'){const c=[...el.children].map(td=>clean(td.textContent));if(c.some(x=>x))out.push(c.join('\t').replace(/\t+$/,''));}
        else if(el.classList.contains('sec')){out.push('',clean(el.textContent));}
        else{const t=clean(el.innerHTML.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]*>/g,''));if(t)out.push(t);}});});
    return out.join('\n').replace(/^\n+/,'');};
  cpy.addEventListener('click',async()=>{const W=window.__wb;if(!W)return;
    const L=W.list.filter(d=>d.type===W.view&&d.on!==false);if(!L.length){toast('Select a work order first',false);return;}
    const t=woText(L);let ok=false;
    try{await navigator.clipboard.writeText(t);ok=true;}catch(e){}
    if(!ok){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:-9999px';document.body.appendChild(a);a.select();try{ok=document.execCommand('copy');}catch(e){}a.remove();}
    toast(ok?'Text copied':'Could not copy',ok);});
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
