'use strict';
const {$,api,go}=ODS;
$('admin-login').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=e.currentTarget.querySelector('button'),err=$('login-error');
  err.textContent='';btn.disabled=true;btn.textContent='Signing in…';
  try{await api('/api/admin/login',{method:'POST',body:JSON.stringify({username:$('username').value,password:$('password').value})});go('admin-dashboard.html');}
  catch(e){err.textContent=e.message;}finally{btn.disabled=false;btn.textContent='Sign In';}
});
