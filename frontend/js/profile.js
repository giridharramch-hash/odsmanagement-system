'use strict';
const {$,api,showDefinition}=ODS;
(async()=>{const id=new URLSearchParams(location.search).get('id')||'';
  if(!/^[a-f0-9]{48}$/.test(id)){$('profile-message').textContent='Invalid QR code identifier.';return;}
  try{const {student:s}=await api('/api/student/profile/'+id);showDefinition($('profile-details'),{'Registration number':s.registrationNumber,'Name':s.name,'Course':s.course,'Department':s.department,'Academic year':s.academicYear});$('profile-receipt').hidden=false;$('profile-message').textContent='Student record found.';}
  catch(e){$('profile-message').textContent=e.message;}
})();
