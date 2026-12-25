'use strict';
const {$,draft,save,gather,restore,setError,go,api}=ODS;
let profile;
async function init(){
  try{
    const data=await api('/api/student/me');profile=data.student;
    restore();$('student-registration').textContent='Registration: '+profile.registrationNumber;$('student-year').textContent=profile.academicYear;
    $('first-name').value=profile.name;$('ods-used').value=profile.allowance.used;
    $('allowance-hint').textContent=profile.allowance.remaining+' of 41 OD hours available; '+profile.allowance.pending+' pending.';
    save({registration:profile.registrationNumber,year:profile.academicYear,'first-name':profile.name,'ods-used':String(profile.allowance.used)});
  }catch(e){if(e.status===401)go('/');else setError('attendance',e.message);}
}
$('verification-form').querySelector('[data-back]').addEventListener('click',()=>{save(gather());go('dashboard.html');});
$('verification-form').addEventListener('submit',e=>{
  e.preventDefault();if(!profile){setError('attendance','Student information not loaded. Please refresh.');return;}
  const a=$('attendance').valueAsNumber;
  if(!setError('attendance',!Number.isFinite(a)||a>100||a<0?'Enter a percentage from 0 to 100.':a<=80?'Attendance must be above 80%.':''))return;
  if(!profile.allowance.remaining){setError('ods-used','Your 41-hour ODS limit has been reached.');return;}
  save({...gather(),'first-name':profile.name,'ods-used':String(profile.allowance.used)});go('ods-application.html');
});
$('attendance').addEventListener('change',()=>{if($('attendance').value&&$('attendance').valueAsNumber<=80)setError('attendance','Attendance must be above 80%.');});
init();
