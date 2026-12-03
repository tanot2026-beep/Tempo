#!/usr/bin/env python3
"""Make the Tauri page from the Electron/desktop page.
Differences: printing uses a hidden iframe (no window.open pop-up), and the browser right-click menu is hidden.
usage: make-ui.py electron/PlateReport.html tauri/ui/index.html"""
import sys
src,dst=sys.argv[1:3]
h=open(src,encoding='utf-8').read()
a=h.index("function wbPrint(list,sg,title){");b=h.index("async function wbPngAll")
new='''function wbPrint(list,sg,title){
  const old=document.getElementById('wbPrintFrame');if(old)old.remove();
  const fr=document.createElement('iframe');fr.id='wbPrintFrame';fr.style.cssText='position:fixed;left:-9999px;top:0;width:210mm;height:297mm;border:0';
  document.body.appendChild(fr);
  fr.srcdoc=wbDoc(list,sg,title)+`<script>addEventListener("load",function(){${wbFit(sg.fill)}setTimeout(function(){print();},300);});<\\/script></body></html>`;
  return true;
}
'''
h=h[:a]+new+h[b:]
i=h.rindex('</body></html>')
h=h[:i]+'<script>addEventListener("contextmenu",function(e){if(!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))e.preventDefault();});</script>'+h[i:]
open(dst,'w',encoding='utf-8').write(h);print('ok')
