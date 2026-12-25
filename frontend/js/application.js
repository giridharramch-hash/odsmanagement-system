'use strict';
const {$,draft,save,clear,gather,restore,setError,registrationValid,yearValid,verifyValid,go,api,prettyDate,showDefinition,RECEIPT}=ODS;
if($('application-form')){
  let file=null, url=null, checking=false, busy=false, generation=0, profile=null;
  const d=restore();
  if(!registrationValid(d.registration)||!yearValid(d.year))go('dashboard.html');
  else if(!verifyValid(d))go('student-details.html');
  const from=$('from-date'),to=$('to-date'),input=$('certificate'),submit=$('submit-button');
  to.min=from.value;
  api('/api/student/me').then(({student:s})=>{profile=s; $('remaining-hint').textContent=s.allowance.remaining+' of 41 OD hours available. One period = one OD hour.'; $('ods-required').max=s.allowance.remaining; if(d.registration!==s.registrationNumber)go('dashboard.html');}).catch(e=>{if(e.status===401)go('/');else $('submit-error').textContent=e.message;});
  function preview(f){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);$('certificate-image').src=url;$('file-name').textContent=f.name;$('file-size').textContent=(f.size/1024).toFixed(1)+' KB';$('file-preview').hidden=false;}
  function clearFile(){file=null;if(url)URL.revokeObjectURL(url);url=null;$('file-preview').hidden=true;$('certificate-image').removeAttribute('src');}
  function fileToData(f){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f);});}
  function dataToFile(data,name){const [header,b64]=data.split(',');const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return new File([bytes],name,{type:header.slice(5,header.indexOf(';'))});}
  async function select(f){
    const token=++generation;
    clearFile();checking=false;submit.disabled=false;
    save({certificateData:null,certificateName:null});
    if(!f){setError('certificate','Upload a certificate.');return;}
    const ext=f.name.split('.').pop().toLowerCase();
    if(!['jpg','jpeg','png'].includes(ext)||!['image/jpeg','image/png'].includes(f.type)){setError('certificate','Use JPG, JPEG or PNG only.');return;}
    if(!f.size||f.size>500*1024){setError('certificate','Image must be nonempty and no larger than 500 KB.');return;}
    checking=true;submit.disabled=true;setError('certificate','');
    let imageUrl;
    try{
      const b=new Uint8Array(await f.slice(0,8).arrayBuffer());
      const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),jpg=b[0]===255&&b[1]===216&&b[2]===255;
      if((ext==='png'&&!png)||(ext!=='png'&&!jpg))throw new Error('Invalid image.');
      imageUrl=URL.createObjectURL(f);const im=new Image();im.src=imageUrl;await im.decode();
      const data=await fileToData(f);
      if(token!==generation)return;
      save({certificateData:data,certificateName:f.name});file=f;preview(file);
    }catch(e){if(token===generation)setError('certificate','Image could not be read or stored in this tab. Choose a valid image.');}
    finally{if(imageUrl)URL.revokeObjectURL(imageUrl);if(token===generation){checking=false;submit.disabled=false;}}
  }
  if(d.certificateData&&d.certificateName){try{select(dataToFile(d.certificateData,d.certificateName));}catch{save({certificateData:null,certificateName:null});}}
  input.addEventListener('change',()=>select(input.files[0]));
  $('remove-file').addEventListener('click',()=>{generation++;clearFile();input.value='';checking=false;submit.disabled=false;save({certificateData:null,certificateName:null});setError('certificate','');});
  function dates(){const a=setError('from-date',from.value?'':'Choose a from date.');const b=setError('to-date',!to.value?'Choose a to date.':from.value&&to.value<from.value?'To Date cannot be earlier than From Date.':'');return a&&b;}
  from.addEventListener('change',()=>{to.min=from.value;if(to.value)dates();});
  to.addEventListener('change',dates);
  $('application-form').querySelector('[data-back]').addEventListener('click',()=>{if(!busy&&!checking){save(gather());go('student-details.html');}});
  $('application-form').addEventListener('submit',async e=>{
    e.preventDefault();if(checking||busy)return;
    if(!profile){$('submit-error').textContent='Student information not loaded. Please refresh.';return;}
    const x=gather(),all=save(x),hours=$('ods-required').valueAsNumber;
    const a=setError('certificate',file?'':'Upload a valid certificate.');
    const b=setError('reason',x.reason.trim()?'':'Enter the reason for applying.');
    const c=setError('ods-required',Number.isSafeInteger(hours)&&hours>0&&hours<=profile.allowance.remaining?'':'Enter 1 to '+profile.allowance.remaining+' available OD hours.');
    const v=dates();
    if(!(a&&b&&c&&v))return;
    const data=new FormData();
    const fields={registrationNumber:profile.registrationNumber,academicYear:profile.academicYear,firstName:profile.name,odsUsed:String(profile.allowance.used),attendancePercentage:all.attendance,reason:x.reason,odsRequired:x['ods-required'],fromDate:from.value,toDate:to.value};
    Object.entries(fields).forEach(([key,value])=>data.append(key,value));data.append('certificate',file,file.name);
    busy=true;submit.disabled=true;submit.textContent='Submitting…';$('submit-error').textContent='';
    try{
      const response=await api('/api/applications',{method:'POST',body:data});
      sessionStorage.setItem(RECEIPT,JSON.stringify(response.application));clear();go('success.html');
    }catch(err){$('submit-error').textContent=err.message;}
    finally{busy=false;submit.disabled=false;submit.textContent='Submit ODS Application';}
  });
}
if($('complete')){
  (async()=>{
    try{
      const {student:s,applications}=await api('/api/student/me');
      let ref;try{ref=JSON.parse(sessionStorage.getItem(RECEIPT)||'null')?.applicationId;}catch{}
      const result=applications.find(a=>a.applicationId===ref)||applications[0];
      if(!result){go('dashboard.html');return;}
      showDefinition($('receipt-details'),{'Application reference ID':result.applicationId,'Registration number':result.registrationNumber,'Academic year':result.academicYear,'ODS requested':result.odsRequired+' hours','Submitted on':prettyDate(result.submittedAt),'Application status':result.applicationStatus});
      document.querySelector('.receipt-status').textContent=result.applicationStatus;
      if(result.applicationStatus!=='PENDING')document.querySelector('.completion > p').textContent='Your application has been received and reviewed.';
      $('qr-link').href='/student-profile.html?id='+s.qrId;
      $('share-profile').checked=s.sharingEnabled;
      $('share-status').textContent=s.sharingEnabled?'Sharing enabled.':'Private: only you or an administrator can open the profile.';
      $('share-profile').addEventListener('change',async e=>{
        const toggle=e.target;toggle.disabled=true;
        try{const {student}=await api('/api/student/sharing',{method:'PATCH',body:JSON.stringify({enabled:toggle.checked})});toggle.checked=student.sharingEnabled;$('share-status').textContent=toggle.checked?'Sharing enabled.':'Private: only you or an administrator can open the profile.';}
        catch(e){toggle.checked=!toggle.checked;$('share-status').textContent=e.message;}finally{toggle.disabled=false;}
      });
    }catch(e){if(e.status===401)go('/');else $('share-status').textContent=e.message;}
  })();
  $('new-application').addEventListener('click',()=>{sessionStorage.removeItem(RECEIPT);clear();go('dashboard.html');});
}
