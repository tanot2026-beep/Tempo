/* Desktop behaviour for PlateReport.html: drop files anywhere, keyboard shortcuts, selection summary. */
Object.assign(I18N_TH,{
 'Drop Work Order files here':'ลากไฟล์ Work Order มาวางที่นี่',
 'Export the Work Order report from CMMS as Excel (.xlsx), then drop it here or choose it from your computer.':'ส่งออกรายงาน Work Order จาก CMMS เป็น Excel (.xlsx) แล้วลากมาวาง หรือเลือกไฟล์จากเครื่อง',
 'Sign and export':'เซ็นชื่อและส่งออก','selected':'รายการที่เลือก','Save as PDF':'บันทึกเป็น PDF',
 'Photos ZIP':'ZIP รูปถ่าย','No photos to export':'ยังไม่มีรูปให้ส่งออก','Saved':'บันทึกแล้ว','Drop to add work orders':'วางเพื่อเพิ่มใบงาน','Use an Excel file (.xlsx)':'ใช้ไฟล์ Excel (.xlsx)','Open with':'เปิดด้วย'});
(function(){
  const init=()=>{
  const host=document.getElementById('wbHost');if(!host||!host.querySelector('.wb-go'))return;
  const go=host.querySelector('.wb-go'),act=go.querySelector('.wb-act'),list=host.querySelector('#wbList');
  const h=document.createElement('div');h.className='wb-go-h';h.textContent='Sign and export';go.insertBefore(h,go.firstChild);
  const info=document.createElement('div');info.id='selInfo';act.insertBefore(info,act.firstChild);
  const upd=()=>{const c=[...list.querySelectorAll('input[data-on]')],n=c.filter(x=>x.checked).length;
    info.innerHTML='<b>'+n+' / '+c.length+'</b> <span>selected</span>';
    ['#wbPrint','#wbZip'].forEach(s=>{const b=host.querySelector(s);if(b)b.disabled=!n;});};


  /* Photos ZIP (CM): before/after photos named  <work date>_<CM no>_<equipment>_<before|after>.jpg */
  const pz=document.createElement('button');pz.type='button';pz.className='btn btn-soft';pz.id='wbPhotos';pz.textContent='Photos ZIP';pz.hidden=true;
  act.appendChild(pz);
  const p2=n=>String(n).padStart(2,'0');
  const isoDate=d=>{const s=wbSplitDT(d.actualFinish||d.actualStart||d.planStart||d.reqDate)[0]||'';
    let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
    if(m){let y=+m[3];if(y<100)y+=2000;if(y>2400)y-=543;return y+'-'+p2(m[2])+'-'+p2(m[1]);}
    m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+p2(m[2])+'-'+p2(m[3]);
    return wbSafe(s)||'no-date';};
  const cmSel=()=>{const W=window.__wb;return W?W.list.filter(d=>d.type==='CM'&&d.on!==false):[];};
  const hasPh=d=>d.photos&&(d.photos.before||d.photos.after);
  const syncPz=()=>{const z=host.querySelector('#wbZip');pz.hidden=!z||z.hidden;pz.disabled=!cmSel().some(hasPh);};
  const toBytes=u=>{const b=atob(u.split(',')[1]||'');const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;};
  pz.addEventListener('click',()=>{const files=[],used={};
    cmSel().forEach(d=>{['before','after'].forEach(k=>{const u=d.photos&&d.photos[k];if(!u)return;
      const ext=/^data:image\/png/.test(u)?'png':'jpg';
      const eq=wbSafe(d.equipmentName||d.equipmentNo||'').slice(0,40);
      let nm=[isoDate(d),wbSafe(d.woNo)||'CM',eq,k].filter(Boolean).join('_');
      used[nm]=(used[nm]||0)+1;if(used[nm]>1)nm+='_'+used[nm];
      files.push({name:nm+'.'+ext,data:toBytes(u)});});});
    if(!files.length){toast('No photos to export',false);return;}
    const L=cmSel(),d0=new Date();
    wbDl(plZip(files),(L.length===1?wbSafe(L[0].woNo)+'_photos':'CM_photos_'+d0.getFullYear()+p2(d0.getMonth()+1)+p2(d0.getDate()))+'.zip');
    toast('Downloaded');});
  new MutationObserver(()=>{upd();syncPz();}).observe(list,{childList:true,subtree:true});
  host.addEventListener('change',()=>{upd();syncPz();});upd();syncPz();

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
