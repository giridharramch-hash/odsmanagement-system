'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const net=require('node:net');
test('real Node process restart preserves registered student and QR identity',{timeout:30000},async t=>{
  const dir=mkdtempSync(path.join(tmpdir(),'ods-process-restart-'));
  let child; t.after(async()=>{if(child&&child.exitCode===null){child.kill('SIGTERM');await once(child,'exit');}rmSync(dir,{recursive:true,force:true});});
  const temp=net.createServer().listen(0,'127.0.0.1');await once(temp,'listening');const port=temp.address().port;await new Promise(r=>temp.close(r));
  const origin='http://127.0.0.1:'+port,env={...process.env,DATABASE_PATH:path.join(dir,'records.sqlite'),HOST:'127.0.0.1',PORT:String(port),APP_ORIGIN:origin,NODE_ENV:'test',ADMIN_USERNAME:'restart-admin',ADMIN_PASSWORD:'RestartDemoAdmin!123'};
  const cwd=path.resolve(__dirname,'..');
  const init=spawn(process.execPath,['scripts/initAdmin.js'],{cwd,env,stdio:'ignore'});assert.equal((await once(init,'exit'))[0],0);
  async function launch(){child=spawn(process.execPath,['server.js'],{cwd,env,stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{if(String(b).includes('ODS portal listening'))resolve();});child.once('exit',code=>reject(new Error('Server exited '+code)));});}
  async function stop(){const exiting=once(child,'exit');child.kill('SIGTERM');assert.equal((await exiting)[0],0);child=null;}
  const call=(route,body,cookie)=>fetch(origin+route,{method:body?'POST':'GET',headers:{'X-ODS-Request':'1','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});
  await launch();let res=await call('/api/admin/login',{username:'restart-admin',password:env.ADMIN_PASSWORD});assert.equal(res.status,200);const admin=res.headers.get('set-cookie').split(';')[0];assert.equal((await call('/api/admin/students',{registrationNumber:'251FA09001',name:'Restart Demo',course:'B.Tech',department:'ECE',academicYear:'2nd Year',priorOdsHours:0,password:'RestartDemoStudent!123'},admin)).status,201);
  res=await call('/api/student/login',{registrationNumber:'251FA09001',password:'RestartDemoStudent!123'});assert.equal(res.status,200);const student=res.headers.get('set-cookie').split(';')[0],before=(await res.json()).student;
  await stop();await launch();res=await call('/api/student/me',null,student);assert.equal(res.status,200);assert.equal((await res.json()).student.qrId,before.qrId);await stop();
});
