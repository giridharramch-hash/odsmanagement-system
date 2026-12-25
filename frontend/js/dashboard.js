'use strict';
const {$,api,go,save,draft,clear,showDefinition,prettyDate}=ODS;
async function initDashboard(){
  try{
    const {student:s,applications}=await api('/api/student/me');
    $('welcome-subtitle').textContent='Welcome, '+s.name+'.';
    showDefinition($('student-profile'),{'Registration number':s.registrationNumber,'Student name':s.name,'Course':s.course,'Department':s.department,'Academic year':s.academicYear});
    $('used-hours').textContent=s.allowance.used+' h';$('pending-hours').textContent=s.allowance.pending+' h';$('remaining-hours').textContent=s.allowance.remaining+' h';
    if(draft().registration!==s.registrationNumber)clear();
    save({registration:s.registrationNumber,year:s.academicYear,'first-name':s.name,'ods-used':String(s.allowance.used)});
    if(!s.allowance.remaining){$('apply-link').removeAttribute('href');$('apply-link').textContent='ODS limit reached';$('apply-link').setAttribute('aria-disabled','true');}
    const list=$('application-history');list.replaceChildren();
    $('latest-receipt').hidden=!applications.length;
    if(!applications.length){list.textContent='No applications yet.';}
    for(const a of applications){const item=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('span');item.className='history-item';title.textContent=a.odsRequired+' hours · '+a.applicationStatus;desc.textContent=prettyDate(a.submittedAt)+' · '+a.applicationId;item.append(title,desc);list.append(item);}
  }catch(e){if(e.status===401)go('/');else $('dashboard-error').textContent=e.message;}
}
$('track-form').addEventListener('submit',async e=>{
  e.preventDefault();const out=$('track-result'),id=$('track-reference').value.trim().toUpperCase();
  if(!/^ODS-[A-F0-9]{24}$/.test(id)){out.textContent='Enter a valid application reference.';return;}
  const btn=e.currentTarget.querySelector('button');btn.disabled=true;out.textContent='Checking…';
  try{const {application:a,rejectionReason}=await api('/api/applications/track/'+id);out.textContent=a.applicationStatus+' · '+a.odsRequired+' hours'+(rejectionReason?' · '+rejectionReason:'');}
  catch(e){out.textContent=e.message;}finally{btn.disabled=false;}
});
initDashboard();
