// PDF downloads of each lab: its own manual pages and a report form. The files are made by website-source/make_pdfs.py.
function dl(){
 const b=$('#dl');if(!b)return;b.hidden=!NOW;if(!NOW)return;
 const f=k=>`files/Protozoology_Lab${String(NOW).padStart(2,'0')}_${k}.pdf`,a=(k,t)=>`<a class="vb" href="${f(k)}" download>${t}</a>`;
 b.innerHTML=`<b>${L('نزّل ملفات هذا اللاب','Download the files of this lab')}</b>${a('Manual',L('مانيوال اللاب (PDF)','Lab manual (PDF)'))}${a('Report',L('الريبورت (PDF)','Lab report (PDF)'))}<p><small>${L('عبّوها وانتوا بتحلوا اللاب.','Fill them in while you do the lab.')}</small></p>`;
}
