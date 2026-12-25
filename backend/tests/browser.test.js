'use strict';
// Opt-in real Chromium UI test: npm run test:browser.
// Uses a temporary real SQLite file and synthetic students only.
const test=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync,existsSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {once}=require('node:events');
const bcrypt=require('bcrypt');
const sharp=require('sharp');
const {chromium}=require('playwright');
const temp=mkdtempSync(path.join(tmpdir(),'vignan-browser-'));
process.env.DATABASE_PATH=path.join(temp,'browser.sqlite');
process.env.NODE_ENV='test';
const {connectDB,closeDB}=require('../config/db');
const Admin=require('../models/Admin');
const {createApp}=require('../server');
test('browser: enrollment, login, ODS submission, shared QR, admin and responsive layouts',{timeout:90000},async t=>{
  t.after(()=>{closeDB();rmSync(temp,{recursive:true,force:true});});
  connectDB();Admin.create('demo-admin',await bcrypt.hash('BrowserAdmin!123',12));
  const server=createApp().listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;process.env.APP_ORIGIN=base;
  const executablePath=process.env.CHROMIUM_PATH||undefined;
  const browser=await chromium.launch({headless:true,executablePath});t.after(()=>browser.close());
  const admin=await browser.newPage({viewport:{width:1440,height:900}}),student=await browser.newPage({viewport:{width:1440,height:900}}),visitor=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];for(const p of [admin,student,visitor])p.on('pageerror',e=>errors.push(e.message));
  async function visible(p,selector){await p.locator(selector).waitFor({state:'visible'});}
  async function overflow(p,w,h){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(100);const dimensions=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:window.innerWidth}));assert.ok(dimensions.scroll<=dimensions.view+2,'Horizontal overflow at '+w+': '+JSON.stringify(dimensions));}
  await admin.goto(base+'/admin-login.html');await admin.locator('#username').fill('demo-admin');await admin.locator('#password').fill('BrowserAdmin!123');await admin.getByRole('button',{name:'Sign In'}).click();await visible(admin,'#stats-grid');
  await admin.locator('[data-view="enroll"]').click();await visible(admin,'#enrollment-form');
  for(const [id,v] of Object.entries({'enroll-registration':'251FA01001','enroll-name':'Browser Demo','enroll-course':'B.Tech','enroll-department':'CSE','enroll-hours':'0','enroll-password':'BrowserStudent!123'}))await admin.locator('#'+id).fill(v);
  await admin.locator('#enroll-year').selectOption('3rd Year');await admin.locator('#enrollment-form button[type="submit"]').click();await admin.getByText('Student 251FA01001 registered successfully.').waitFor();
  await student.goto(base);await overflow(student,390,844);await overflow(student,768,1024);await overflow(student,1440,900);
  await student.locator('#login-registration').fill('251FA01001');await student.locator('#login-password').fill('BrowserStudent!123');await student.getByRole('button',{name:'Sign in',exact:true}).click();await student.getByText('Welcome, Browser Demo.').waitFor();
  await overflow(student,390,844);await overflow(student,768,1024);await student.locator('#apply-link').click();await student.waitForURL('**/student-details.html');await student.waitForFunction(()=>document.querySelector('#first-name').value==='Browser Demo');
  await student.locator('#attendance').fill('80');await student.getByRole('button',{name:'Next'}).click();await student.getByText('Attendance must be above 80%.').waitFor();
  await student.locator('#attendance').fill('86');await student.getByRole('button',{name:'Next'}).click();await student.waitForURL('**/ods-application.html');await student.getByText('41 of 41 OD hours available.',{exact:false}).waitFor();
  await overflow(student,390,844);await overflow(student,768,1024);await overflow(student,1440,900);
  const image=await sharp({create:{width:100,height:100,channels:3,background:'white'}}).png().toBuffer();
  await student.locator('#certificate').setInputFiles({name:'certificate.png',mimeType:'image/png',buffer:image});await visible(student,'#file-preview');
  await student.locator('#reason').fill('Technical event');await student.locator('#ods-required').fill('4');await student.locator('#from-date').fill('2027-01-01');await student.locator('#to-date').fill('2027-01-01');
  await student.getByRole('button',{name:'Submit ODS Application'}).click();await student.waitForURL('**/success.html');await student.getByText('4 hours',{exact:true}).waitFor();await student.waitForFunction(()=>document.querySelector('#student-qr').naturalWidth>0);
  await overflow(student,390,844);await overflow(student,768,1024);await overflow(student,1440,900);
  const href=await student.locator('#qr-link').getAttribute('href');assert.match(href,/student-profile\.html\?id=/);
  await visitor.goto(base+href);await visitor.getByText('This student has not enabled profile sharing.').waitFor();
  await student.locator('#share-profile').check();await student.getByText('Sharing enabled.',{exact:true}).waitFor();
  await visitor.reload();await visitor.getByText('Browser Demo',{exact:true}).waitFor();await overflow(visitor,390,844);
  await student.locator('#new-application').click();await student.getByText('Welcome, Browser Demo.').waitFor();assert.equal(await student.locator('#remaining-hours').textContent(),'37 h');
  await admin.locator('[data-view="all"]').click();await admin.getByText('Browser Demo',{exact:true}).waitFor();await admin.getByRole('button',{name:'Approve',exact:true}).click();await visible(admin,'#decision-form');await admin.locator('#confirm-decision').click();await admin.getByText('Application updated successfully.').waitFor();
  await overflow(admin,390,844);await overflow(admin,768,1024);await overflow(admin,1440,900);
  await student.reload();await student.waitForFunction(()=>document.querySelector('#used-hours').textContent==='4 h');
  await student.locator('#student-logout').click();await student.waitForURL(base+'/');await visible(student,'#student-login');
  assert.deepEqual(errors,[]);
});
