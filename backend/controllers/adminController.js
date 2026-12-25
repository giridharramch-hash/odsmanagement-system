'use strict';
const bcrypt=require('bcrypt');
const Application=require('../models/Application');
const Admin=require('../models/Admin');
const {fail,text}=require('../utils/validation');
const {establish,terminate}=require('../middleware/authMiddleware');
async function login(req,res){
  const username=text(req.body.username,'Username',80).toLowerCase(),password=req.body.password;
  if(typeof password!=='string'||!password||Buffer.byteLength(password)>72)fail('Invalid username or password.',401);
  const admin=Admin.findByUsername(username);
  const ok=await bcrypt.compare(password,admin?.passwordHash||'$2b$12$C6UzMDM.H6dfI/f/IKcEe.5DaKZtYuFby3Qj3viQ9De9R7vMifnBe');
  if(!admin||!ok)fail('Invalid username or password.',401);
  establish(req,res,'admin',admin.id);res.json({username:admin.username});
}
function logout(req,res){terminate(req,res,'admin');res.json({message:'Signed out.'});}
function dashboard(req,res){res.json({counts:Application.counts(),username:req.admin.username});}
function validId(id){if(!/^[a-f0-9]{24}$/i.test(id))fail('Invalid record ID.');}
function list(req,res){
  const page=Number(req.query.page||1),limit=Number(req.query.limit||20);
  if(!Number.isSafeInteger(page)||page<1||page>10000||!Number.isSafeInteger(limit)||limit<1||limit>100)fail('Invalid pagination.');
  res.json(Application.list(req.query,page,limit));
}
function detail(req,res){validId(req.params.id);const record=Application.findById(req.params.id);if(!record)fail('Application not found.',404);res.json({record});}
function certificate(req,res){validId(req.params.id);const r=Application.certificate(req.params.id);if(!r)fail('Application not found.',404);res.set({'Content-Type':r.certificateFormat==='png'?'image/png':'image/jpeg','Cache-Control':'private, no-store','Content-Disposition':'inline'}).send(Buffer.from(r.certificate));}
function review(req,res,status){validId(req.params.id);const reason=status==='REJECTED'?text(req.body.reason,'Rejection reason',1000):'';const record=Application.review(req.params.id,status,reason,req.admin.username);if(!record)fail('Record not found or already reviewed.',409);res.json({record});}
const columns=['applicationId','registrationNumber','academicYear','firstName','odsUsed','attendancePercentage','odsRequired','fromDate','toDate','reason','applicationStatus','rejectionReason','submittedAt','reviewedAt','reviewedBy'];
function csv(v){let s=String(v??'');if(/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
async function exportRecords(req,res){
  const rows=Application.exportRows(req.query);
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="ods-applications.csv"','Cache-Control':'no-store'});
  res.write('\uFEFF'+columns.map(c=>c==='odsUsed'?'odsUsedHours':c==='odsRequired'?'odsRequestedHours':c).join(',')+'\r\n');
  for(const row of rows){if(res.destroyed)break;if(!res.write(columns.map(c=>csv(row[c])).join(',')+'\r\n'))await new Promise(resolve=>{res.once('drain',resolve);res.once('close',resolve);});}if(!res.destroyed)res.end();
}
module.exports={login,logout,dashboard,list,detail,certificate,approve:(req,res)=>review(req,res,'APPROVED'),reject:(req,res)=>review(req,res,'REJECTED'),exportRecords};
