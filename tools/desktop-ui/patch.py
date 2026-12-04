#!/usr/bin/env python3
"""Apply the desktop UI layer to the offline PlateReport.html.
usage: patch.py <in PlateReport.html> <out PlateReport.html>   (idempotence: run on the ORIGINAL file)"""
import sys,os
src,dst=sys.argv[1:3];here=os.path.dirname(os.path.abspath(__file__))
h=open(src,encoding='utf-8').read()
def rep(old,new):
    global h
    assert h.count(old)==1,('anchor not found exactly once',old[:60],h.count(old))
    h=h.replace(old,new)
MARK='<svg class="of-mark" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#CF3326"/><rect x="172" y="122" width="196" height="258" rx="26" fill="#fff"/><rect x="222" y="98" width="96" height="50" rx="16" fill="#FBE5E2"/><path d="M214 232 252 270 326 190" fill="none" stroke="#D93A2B" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><circle cx="178" cy="346" r="54" fill="#fff" stroke="#CF3326" stroke-width="12"/><circle cx="178" cy="346" r="22" fill="#CF3326"/></svg>'
rep('Phase 95 · 3 Dec 2026 · offline</div></div>','Created by Tanot</div></div>')
rep('<title>Plate Report (offline)</title>','<title>AMR Plate Report</title>')
rep('<h1>PM / CM work orders</h1>',MARK+'<h1>AMR Plate Report</h1>')
rep('id="wbPrint">PDF</button>','id="wbPrint">Save as PDF</button>')
rep('id="wbZip" hidden>PDF per CM (ZIP)</button>','id="wbZip" hidden>CM ZIP</button>')
rep("${k==='ok'?'✓ ':k==='wait'?'⏸ ':k==='bad'?'✕ ':''}",'')
# empty state (inline nameplate drop zone)
EMPTY=('`<div class="wb-empty"><div class="wb-plate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/></svg>'
 '<h2>Drop Work Order files here</h2><p>Export the Work Order report from CMMS as Excel (.xlsx), then drop it here or choose it from your computer.</p>'
 '<button type="button" class="btn btn-primary" data-add="1">Choose Excel file</button><p class="wb-hint">CM photos: drop the photos or their folder too. Files named with the CM number are matched automatically.</p><small><span>Open with</span> <kbd>Ctrl</kbd> + <kbd>O</kbd></small></div></div>`')
rep("<option>Closed</option></datalist>`:'';","<option>Closed</option></datalist>`:"+EMPTY+";")
# no auto-popup when switching tab; Attach Excel opens the native file dialog directly
rep("if(t.dataset.t){WB.view=t.dataset.t;paint();if(!rows().length)pop();return;}","if(t.dataset.t){WB.view=t.dataset.t;paint();return;}")
rep("if(t.id==='wbAdd'){pop();return;}","if(t.id==='wbAdd'||t.dataset.add){pop();return;}")
a=h.index("const pop=()=>{const p=cmModal({title:'Attach Excel '+WB.view");b=h.index("await addFiles(fs);};};",a)+len("await addFiles(fs);};};")
h=h[:a]+"WB.add=addFiles;const pop=()=>{const i=document.createElement('input');i.type='file';i.accept='.xls,.xlsx';i.multiple=true;i.onchange=()=>{const fs=[...i.files];if(fs.length)WB.add(fs);};i.click();};"+h[b:]
# Save as PDF goes straight to the Save dialog (file name is chosen there)
rep("else wbAskName(wbDefName(L),n=>{if(wbPrint(L,sgOf(),n)){L.forEach(d=>{d.done=1;});paint();}});","else{if(wbPrint(L,sgOf(),wbDefName(L))){L.forEach(d=>{d.done=1;});paint();}}")
css=open(os.path.join(here,'desktop-ui.css'),encoding='utf-8').read();js=open(os.path.join(here,'desktop-ui.js'),encoding='utf-8').read()
i=h.index('</style></head><body>');h=h[:i]+'</style><style id="desktop-ui">'+css+h[i:]  # first one = the app page (the 2nd is inside the print template)
i=h.rindex('</script></body></html>')+len('</script>');h=h[:i]+'<script id="desktop-ui-js">'+js.replace('</script','<\\/script')+'</script>'+h[i:]
open(dst,'w',encoding='utf-8').write(h);print('ok',len(h)//1024,'KB')
