'use strict';
const {$,api,go,clear,registrationValid,setError,RECEIPT}=ODS;
$('student-login').addEventListener('submit',async e=>{
  e.preventDefault();
  const reg=$('login-registration').value.trim(),pass=$('login-password').value;
  const a=setError('login-registration',registrationValid(reg)?'':'Enter a valid registration number.');
  const b=setError('login-password',pass?'':'Enter your password.');
  if(!a||!b)return;
  const btn=e.currentTarget.querySelector('button');btn.disabled=true;$('login-error').textContent='';btn.textContent='Signing in…';
  try{await api('/api/student/login',{method:'POST',body:JSON.stringify({registrationNumber:reg,password:pass})});clear();sessionStorage.removeItem(RECEIPT);go('dashboard.html');}
  catch(e){$('login-error').textContent=e.message;}finally{btn.disabled=false;btn.textContent='Sign in';}
});
