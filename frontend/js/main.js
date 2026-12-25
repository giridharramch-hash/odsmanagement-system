'use strict';
// All requests are same-origin: Express serves both the frontend and REST API.
window.ODS = (() => {
  const $ = id => document.getElementById(id);
  const KEY = 'vignan-ods-draft-v1';
  const RECEIPT = 'vignan-ods-receipt-v1';
  const fields=['registration','year','first-name','ods-used','attendance','reason','ods-required','from-date','to-date'];
  function draft() { try{return JSON.parse(sessionStorage.getItem(KEY)||'{}');}catch{return{};} }
  function save(values) { const d={...draft(),...values};sessionStorage.setItem(KEY,JSON.stringify(d));return d; }
  function clear() { sessionStorage.removeItem(KEY); }
  function gather() { const d={};fields.forEach(id=>{if($(id))d[id]=$(id).value;});return d; }
  function restore(){const d=draft();fields.forEach(id=>{if($(id)&&d[id]!==undefined)$(id).value=d[id];});return d;}
  function setError(id,message=''){
    if($(id+'-error'))$(id+'-error').textContent=message;
    if($(id))$(id).setAttribute('aria-invalid',String(!!message));
    return !message;
  }
  function registrationValid(v){return typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9-]{3,23}[A-Za-z0-9]$/.test(v.trim())&&/\d/.test(v);}
  function yearValid(v){return ['2nd Year','3rd Year','4th Year'].includes(v);}
  function verifyValid(d){return typeof d['first-name']==='string'&&/\p{L}/u.test(d['first-name'])&&/^[\p{L}\p{M}\s.'’-]+$/u.test(d['first-name'])&&/^\d+$/.test(d['ods-used'])&&Number.isSafeInteger(+d['ods-used'])&&+d.attendance>80&&+d.attendance<=100;}
  function go(path){location.href=path;}
  async function api(url,options={}){
    const headers=new Headers(options.headers||{});
    headers.set('X-ODS-Request','1');
    if(options.body && !(options.body instanceof FormData))headers.set('Content-Type','application/json');
    let res;try{res=await fetch(url,{...options,headers,credentials:'same-origin',cache:'no-store'});}catch{throw new Error('Cannot reach the server. Make sure the local application is running.');}
    let data;
    try{data=await res.json();}catch{throw new Error('Server returned an unexpected response. Start the Express server first.');}
    if(!res.ok){const err=new Error(data.message||'Request failed.');err.status=res.status;throw err;}
    return data;
  }
  function prettyDate(v){if(!v)return '—'; const date=new Date(v);return Number.isFinite(+date)?date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—';}
  function showDefinition(container, data){container.replaceChildren();Object.entries(data).forEach(([label,value])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value??'—');row.append(dt,dd);container.append(row);});}
  document.querySelectorAll('input:not([type="file"]),select,textarea').forEach(el=>el.addEventListener('input',()=>setError(el.id,'')));
  return {$,draft,save,clear,gather,restore,setError,registrationValid,yearValid,verifyValid,go,api,prettyDate,showDefinition,RECEIPT};
})();

if(document.getElementById('student-logout'))document.getElementById('student-logout').addEventListener('click',async()=>{
  try{await ODS.api('/api/student/logout',{method:'POST',body:'{}'});ODS.clear();sessionStorage.removeItem(ODS.RECEIPT);ODS.go('/');}
  catch(e){if(e.status===401){ODS.clear();sessionStorage.removeItem(ODS.RECEIPT);ODS.go('/');}else{const b=document.getElementById('student-logout');b.textContent='Retry sign out';b.title=e.message;}}
});
