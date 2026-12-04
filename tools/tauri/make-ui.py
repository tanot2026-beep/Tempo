#!/usr/bin/env python3
"""Make the Tauri page from the Electron/desktop page.
Differences: 'Save as PDF' calls the Rust command save_pdf (real-text PDF via WebView2, no print dialog), and the browser right-click menu is hidden.
usage: make-ui.py electron/PlateReport.html tauri/ui/index.html"""
import sys
src,dst=sys.argv[1:3]
h=open(src,encoding='utf-8').read()
a=h.index("function wbPrint(list,sg,title){");b=h.index("async function wbPngAll")
new='''function wbPrint(list,sg,title){
  const html=wbDoc(list,sg,title)+`<script>addEventListener("load",function(){${wbFit(sg.fill)}});<\\/script></body></html>`;
  return window.__TAURI__.core.invoke('save_pdf',{html:html,title:title||'Report'}).then(p=>{if(p)toast('PDF saved');return !!p;}).catch(e=>{toast(String(e),false);return false;});
}
'''
h=h[:a]+new+h[b:]
old="else{if(wbPrint(L,sgOf(),wbDefName(L))){L.forEach(d=>{d.done=1;});paint();}}"
assert h.count(old)==1
h=h.replace(old,"else{wbPrint(L,sgOf(),wbDefName(L)).then(ok=>{if(ok){L.forEach(d=>{d.done=1;});paint();}});}")
a=h.index("function wbDl(b,fn){");b=h.index("\n",a)
h=h[:a]+"function wbDl(b,fn){const r=new FileReader();r.onload=()=>{window.__TAURI__.core.invoke('save_file',{name:fn,data:String(r.result).split(',')[1]||''}).then(p=>{if(p)toast('Saved');}).catch(e=>toast(String(e),false));};r.readAsDataURL(b);}"+h[b:]
i=h.rindex('</body></html>')
h=h[:i]+'<script>Object.assign(I18N_TH,{"PDF saved":"บันทึก PDF แล้ว","Saved":"บันทึกแล้ว"});addEventListener("contextmenu",function(e){if(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))e.preventDefault();});</script>'+h[i:]
open(dst,'w',encoding='utf-8').write(h);print('ok')
