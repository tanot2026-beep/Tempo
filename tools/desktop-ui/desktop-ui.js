/* Desktop behaviour for PlateReport.html: drop files anywhere, keyboard shortcuts, selection summary. */
Object.assign(I18N_TH,{
 'Drop Work Order files here':'ลากไฟล์ Work Order มาวางที่นี่',
 'Export the Work Order report from CMMS as Excel (.xlsx), then drop it here or choose it from your computer.':'ส่งออกรายงาน Work Order จาก CMMS เป็น Excel (.xlsx) แล้วลากมาวาง หรือเลือกไฟล์จากเครื่อง',
 'Sign and export':'เซ็นชื่อและส่งออก','selected':'รายการที่เลือก','Save as PDF':'บันทึกเป็น PDF',
 'Saved':'บันทึกแล้ว','Drop to add work orders':'วางเพื่อเพิ่มใบงาน','Drop Excel files or photos':'วางไฟล์ Excel หรือรูปถ่าย','Photos attached':'แนบรูปแล้ว','Photos are waiting. Attach the CM Excel to match them':'รับรูปไว้แล้ว แนบ Excel ของ CM เพื่อจับคู่','No photos matched. File names need the CM number':'จับคู่รูปไม่ได้ ชื่อไฟล์หรือชื่อโฟลเดอร์ต้องมีเลข CM','Some photos did not match a CM number':'มีบางรูปที่จับคู่กับเลข CM ไม่ได้','Use an Excel file (.xlsx) or photos':'ใช้ไฟล์ Excel (.xlsx) หรือรูปถ่าย','CM photos: drop the photos or their folder too. Files named with the CM number are matched automatically.':'ใบงาน CM: ลากรูปหรือโฟลเดอร์รูปมาวางด้วยได้ ไฟล์ที่ชื่อมีเลข CM จะจับคู่ให้เอง','Use an Excel file (.xlsx)':'ใช้ไฟล์ Excel (.xlsx)','Open with':'เปิดด้วย'});

/* CM ZIP: html\<date>_<CM no>.html + Photos\<date>_<CM no>_<equipment>_<before|after>.jpg + make-pdf.bat (writes the PDFs to CM\) */
const WB_BAT_CM=String.raw`@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "B="
for %%P in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do if not defined B if exist %%P set "B=%%~P"
if not defined B (echo Edge or Chrome not found. & pause & exit /b 1)
if not exist "%~dp0CM" mkdir "%~dp0CM"
for %%F in ("%~dp0html\*.html") do (
  echo %%~nF
  "%B%" --headless --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 --user-data-dir="%TEMP%\wbpdf" --print-to-pdf="%~dp0CM\%%~nF.pdf" "file:///%~dp0html\%%~nxF"
)
echo.
echo Done. PDF files are in the CM folder.
pause`.replace(/\n/g,'\r\n');
function wbDateIso(d){const p=n=>String(n).padStart(2,'0'),s=wbSplitDT(d.actualFinish||d.actualStart||d.planStart||d.reqDate)[0]||'';
  let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
  if(m){let y=+m[3];if(y<100)y+=2000;if(y>2400)y-=543;return y+'-'+p(m[2])+'-'+p(m[1]);}
  m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+p(m[2])+'-'+p(m[3]);
  return wbSafe(s)||'no-date';}
function wbDataBytes(u){const b=atob(u.split(',')[1]||''),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
async function wbExport(L,sg,name,btn,zip){
  btn.disabled=true;
  try{
    const te=new TextEncoder(),tail='<script>addEventListener("load",function(){'+wbFit(sg.fill)+'});<\/script></body></html>',used={},files=[];
    const uniq=n=>{used[n]=(used[n]||0)+1;return used[n]>1?n+'_'+used[n]:n;};
    L.forEach(d=>{
      const date=wbDateIso(d),no=(wbSafe(d.woNo)||'CM'),asc=(date+'_'+no).replace(/[^\x20-\x7E]/g,'');
      const base=uniq(asc);
      files.push({name:'html/'+base+'.html',data:te.encode(wbDoc([d],sg,base)+tail)});
      const eq=wbSafe(d.equipmentName||d.equipmentNo||'').slice(0,40);
      ['before','after'].forEach(k=>{const u=d.photos&&d.photos[k];if(!u)return;
        files.push({name:'Photos/'+uniq([date,no,eq,k].filter(Boolean).join('_'))+(/^data:image\/png/.test(u)?'.png':'.jpg'),data:wbDataBytes(u)});});
    });
    files.push({name:'make-pdf.bat',data:te.encode(WB_BAT_CM)});
    wbDl(plZip(files),(L.length===1?wbSafe(L[0].woNo):wbDefName(L))+'.zip');
    toast('Downloaded');btn.disabled=false;return true;
  }catch(e){toast('Could not create the ZIP. Please try again',false);console.error(e);}
  btn.disabled=false;return false;
}

/* Match photos to CM work orders by the CM number in the file name or folder name, e.g.
   2026-11-25_CM25-001234_Air handling unit_before.jpg  or  CM25-001234/IMG_001.jpg   items: [{file, path}] */
let wbPending=[];
async function wbAttachPhotos(items){
  const W=window.__wb,cms=W?W.list.filter(d=>d.type==='CM'):[];
  if(!cms.length){wbPending=wbPending.concat(items);toast('Photos are waiting. Attach the CM Excel to match them',false);return 0;}
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const res=cms.map(d=>({d,re:new RegExp('(^|[^a-z0-9])'+esc(String(d.woNo).toLowerCase())+'([^a-z0-9]|$)'),len:String(d.woNo).length}));
  let ok=0,bad=0;
  for(const it of items){
    const path=it.path.toLowerCase().replace(/\\/g,'/'),base=path.split('/').pop().replace(/\.[^.]+$/,'');
    const hit=res.filter(r=>r.re.test(path)).sort((a,b)=>b.len-a.len)[0];
    if(!hit){bad++;continue;}
    let k=(base.match(/(before|ก่อน|after|หลัง)[\s_\-()\d]*$/)||[])[1];
    if(!k){const hb=/before|ก่อน/.test(base),ha=/after|หลัง/.test(base);if(hb!==ha)k=hb?'before':'after';}
    k=k?(/^(before|ก่อน)$/.test(k)?'before':'after'):(!hit.d.photos.before?'before':!hit.d.photos.after?'after':'');
    if(!k){bad++;continue;}
    const u=await wbPhoto(it.file);if(!u){bad++;continue;}
    hit.d.photos[k]=u;hit.d.done=0;ok++;
  }
  if(ok){W.view='CM';W.paint();}
  toast(!ok?'No photos matched. File names need the CM number':bad?'Some photos did not match a CM number':'Photos attached',!!ok&&!bad);
  return ok;
}
async function wbReadEntry(en,out){
  if(en.isFile){await new Promise(r=>en.file(f=>{out.push({file:f,path:(en.fullPath||'/'+f.name).replace(/^\//,'')});r();},r));}
  else if(en.isDirectory){const rd=en.createReader();let b;do{b=await new Promise((res,rej)=>rd.readEntries(res,rej));for(const c of b)await wbReadEntry(c,out);}while(b.length);}
}
(function(){
  const init=()=>{
  const host=document.getElementById('wbHost');if(!host||!host.querySelector('.wb-go'))return;
  const go=host.querySelector('.wb-go'),act=go.querySelector('.wb-act'),list=host.querySelector('#wbList');
  const h=document.createElement('div');h.className='wb-go-h';h.textContent='Sign and export';go.insertBefore(h,go.firstChild);
  const info=document.createElement('div');info.id='selInfo';act.insertBefore(info,act.firstChild);
  const W0=window.__wb,add0=W0.add;W0.add=async fs=>{await add0(fs);if(wbPending.length&&W0.list.some(d=>d.type==='CM')){const p=wbPending;wbPending=[];await wbAttachPhotos(p);}};
  const upd=()=>{const c=[...list.querySelectorAll('input[data-on]')],n=c.filter(x=>x.checked).length;
    info.innerHTML='<b>'+n+' / '+c.length+'</b> <span>selected</span>';
    ['#wbPrint','#wbZip'].forEach(s=>{const b=host.querySelector(s);if(b)b.disabled=!n;});};


  new MutationObserver(upd).observe(list,{childList:true,subtree:true});
  host.addEventListener('change',upd);upd();

  const veil=document.createElement('div');veil.id='dropVeil';veil.innerHTML='<span>Drop Excel files or photos</span>';document.body.appendChild(veil);
  let depth=0;const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();depth++;document.body.classList.add('dragging');});
  addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});
  addEventListener('dragleave',e=>{if(!hasFiles(e))return;if(--depth<=0){depth=0;document.body.classList.remove('dragging');}});
  addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();depth=0;document.body.classList.remove('dragging');
    const ents=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),plain=[...e.dataTransfer.files];
    (async()=>{const all=[];
      if(ents.length){for(const en of ents)await wbReadEntry(en,all);}else plain.forEach(f=>all.push({file:f,path:f.name}));
      const xl=all.filter(x=>/\.xlsx?$/i.test(x.file.name)&&!x.file.name.startsWith('~$')).map(x=>x.file),im=all.filter(x=>/\.(jpe?g|png|webp|bmp)$/i.test(x.file.name));
      if(!xl.length&&!im.length){toast('Use an Excel file (.xlsx) or photos',false);return;}
      if(xl.length)await window.__wb.add(xl);
      if(im.length)await wbAttachPhotos(im);});});

  addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('.cmm-ov'))return;
    const k=e.key.toLowerCase(),hit=s=>{const b=host.querySelector(s);if(b&&!b.disabled){e.preventDefault();b.click();}};
    if(k==='o')hit('#wbAdd,[data-add]');else if(k==='p'||k==='s')hit('#wbPrint');
    else if(k==='1')hit('.wb-tabs [data-t=PM]');else if(k==='2')hit('.wb-tabs [data-t=CM]');});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
