'use strict';
const {$,api,go,prettyDate,showDefinition}=ODS;
let page=1,pages=1,current=null,mode=null,activeQuery='',request=0,busy=false;
const dialog=$('detail-dialog');
function notify(message,kind='info'){$('notification').textContent=message;$('notification').className='notice '+kind;$('notification').hidden=false;}
function error(e){if(e.status===401||e.status===403)go('admin-login.html');else notify(e.message,'warning');}
async function stats(){try{const data=await api('/api/admin/dashboard');Object.entries(data.counts).forEach(([key,n])=>$('count-'+key).textContent=n);$('admin-user').textContent=data.username;$('admin-main').hidden=false;}catch(e){error(e);throw e;}}
function query(){const params=new URLSearchParams();for(const [key,id] of Object.entries({search:'filter-search',year:'filter-year',status:'filter-status',from:'filter-from',to:'filter-to'})){const v=$(id).value.trim();if(v)params.set(key,v);}return params.toString();}
function td(row,value){const cell=document.createElement('td');cell.textContent=String(value??'—');row.append(cell);return cell;}
function action(cell,label,callback){const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.addEventListener('click',callback);cell.append(btn);}
function renderRows(records){
  const tbody=$('application-table');tbody.replaceChildren();$('empty-state').hidden=records.length!==0;
  for(const r of records){
    const row=document.createElement('tr');
    for(const value of [r.applicationId,r.registrationNumber,r.firstName,r.academicYear,r.attendancePercentage+'%',r.odsUsed+' h',r.odsRequired+' h',prettyDate(r.fromDate),prettyDate(r.toDate),prettyDate(r.submittedAt)])td(row,value);
    const status=td(row,r.applicationStatus);status.textContent='';const chip=document.createElement('span');chip.className='status-tag '+r.applicationStatus;chip.textContent=r.applicationStatus;status.append(chip);
    const cell=td(row,'');action(cell,'View Details',()=>openDetail(r._id));action(cell,'Certificate',()=>openDetail(r._id,true));if(r.applicationStatus==='PENDING'){action(cell,'Approve',()=>openDetail(r._id,false,'APPROVED'));action(cell,'Reject',()=>openDetail(r._id,false,'REJECTED'));}tbody.append(row);
  }
}
async function load(pageNo=1,newFilter=false){
  if(newFilter)activeQuery=query();
  const token=++request;
  $('empty-state').hidden=false;$('empty-state').textContent='Loading applications…';
  try{const params=new URLSearchParams(activeQuery);params.set('page',pageNo);params.set('limit',20);const data=await api('/api/admin/applications?'+params);
    if(token!==request)return;
    page=data.page;pages=data.pages;renderRows(data.records);$('empty-state').textContent='No applications found.';$('page-info').textContent=data.total+' record(s) · Page '+page+' of '+pages;$('prev-page').disabled=page<=1;$('next-page').disabled=page>=pages;
  }catch(e){if(token===request){$('empty-state').textContent='Unable to load applications.';error(e);}}
}
$('filter-form').addEventListener('submit',e=>{e.preventDefault();load(1,true);});
$('filter-form').addEventListener('reset',()=>setTimeout(()=>load(1,true),0));
$('prev-page').addEventListener('click',()=>{if(page>1)load(page-1);});
$('next-page').addEventListener('click',()=>{if(page<pages)load(page+1);});
function exportCSV(){location.href='/api/admin/export?'+activeQuery;}
$('export-button').addEventListener('click',exportCSV);
const nav=document.querySelectorAll('[data-view]');
nav.forEach(btn=>btn.addEventListener('click',()=>{
  const v=btn.dataset.view;
  if(v==='export'){exportCSV();return;}
  $('enrollment-card').hidden=v!=='enroll';$('applications-card').hidden=v==='enroll';
  nav.forEach(b=>b.classList.toggle('active',b===btn));$('filter-status').value=['PENDING','APPROVED','REJECTED'].includes(v)?v:'';
  $('view-title').textContent=btn.textContent;$('stats-grid').hidden=v!=='dashboard';$('table-title').textContent=v==='dashboard'?'Recent applications':btn.textContent;
  closeSidebar();if(v==='enroll')return;load(1,true);if(v==='search')$('filter-search').focus();
}));
function closeSidebar(){$('sidebar').classList.remove('open');$('menu-toggle').setAttribute('aria-expanded','false');}
$('menu-toggle').addEventListener('click',()=>{$('menu-toggle').setAttribute('aria-expanded',String($('sidebar').classList.toggle('open')));});
$('logout').addEventListener('click',async()=>{try{await api('/api/admin/logout',{method:'POST',body:'{}'});go('admin-login.html');}catch(e){error(e);}});
async function openDetail(id,certificateOnly=false,decision=null){
  try{const {record:r}=await api('/api/admin/applications/'+id);current=r;mode=null;$('decision-form').hidden=true;
    $('detail-status').textContent=r.applicationStatus;
    showDefinition($('detail-receipt'),{'Application ID':r.applicationId,'Registration number':r.registrationNumber,'Student name':r.firstName,'Academic year':r.academicYear,'Attendance':r.attendancePercentage+'%','ODS used':r.odsUsed+' hours','ODS required':r.odsRequired+' hours','From date':prettyDate(r.fromDate),'To date':prettyDate(r.toDate),'Reason':r.reason,'Submitted':prettyDate(r.submittedAt),'Reviewed at':prettyDate(r.reviewedAt),'Reviewed by':r.reviewedBy,'Rejection reason':r.rejectionReason||'—'});
    $('admin-certificate').src='/api/admin/applications/'+id+'/certificate';$('certificate-message').textContent='Loading protected certificate…';
    $('approve').disabled=r.applicationStatus!=='PENDING';$('reject').disabled=r.applicationStatus!=='PENDING';
    if(!dialog.open)dialog.showModal();
    if(certificateOnly)$('admin-certificate').scrollIntoView({block:'center'});
    if(decision&&r.applicationStatus==='PENDING')decide(decision);
  }catch(e){error(e);}
}
$('admin-certificate').addEventListener('load',()=>$('certificate-message').textContent='Protected certificate · Administrator access only');
$('admin-certificate').addEventListener('error',()=>$('certificate-message').textContent='Certificate unavailable.');
$('close-detail').addEventListener('click',()=>{if(!busy)dialog.close();});
dialog.addEventListener('close',()=>{$('admin-certificate').removeAttribute('src');});
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
function decide(status){mode=status;$('decision-form').hidden=false;const reject=status==='REJECTED';$('decision-label').hidden=!reject;$('decision-reason').hidden=!reject;$('decision-reason').required=reject;$('decision-reason').value='';$('decision-prompt').textContent=reject?'Confirm rejection with the reason.':'Confirm that this ODS application should be approved.';if(reject)$('decision-reason').focus();else $('confirm-decision').focus();}
$('approve').addEventListener('click',()=>decide('APPROVED'));
$('reject').addEventListener('click',()=>decide('REJECTED'));
$('cancel-decision').addEventListener('click',()=>{if(!busy){mode=null;$('decision-form').hidden=true;}});
$('decision-form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!mode||!current)return;busy=true;$('confirm-decision').disabled=true;
  try{await api('/api/admin/applications/'+current._id+(mode==='APPROVED'?'/approve':'/reject'),{method:'PATCH',body:JSON.stringify({reason:$('decision-reason').value})});dialog.close();notify('Application updated successfully.');await stats();await load(page);}
  catch(e){$('decision-prompt').textContent=e.message;if(e.status===401||e.status===403)error(e);}
  finally{busy=false;$('confirm-decision').disabled=false;}
});
stats().then(()=>load(1,true)).catch(()=>{});

$('enrollment-form').addEventListener('submit',async e=>{
  e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;$('enroll-error').textContent='';
  const fields={registrationNumber:$('enroll-registration').value,name:$('enroll-name').value,course:$('enroll-course').value,department:$('enroll-department').value,academicYear:$('enroll-year').value,priorOdsHours:$('enroll-hours').value,password:$('enroll-password').value};
  try{const {student}=await api('/api/admin/students',{method:'POST',body:JSON.stringify(fields)});e.target.reset();notify('Student '+student.registrationNumber+' registered successfully.');}
  catch(e){$('enroll-error').textContent=e.message;if(e.status===401)error(e);}finally{btn.disabled=false;}
});
