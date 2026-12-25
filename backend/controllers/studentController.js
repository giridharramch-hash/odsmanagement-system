'use strict';
const bcrypt=require('bcrypt');
const QRCode=require('qrcode');
const Student=require('../models/Student');
const Application=require('../models/Application');
const {registration,enrollment,fail}=require('../utils/validation');
const {establish,terminate,session}=require('../middleware/authMiddleware');
const dummy='$2b$12$C6UzMDM.H6dfI/f/IKcEe.5DaKZtYuFby3Qj3viQ9De9R7vMifnBe';
async function register(req,res){
  const s=enrollment(req.body);
  if(Student.findByRegistration(s.registrationNumber))fail('Registration number already exists.',409);
  let student;
  try{student=Student.create(s,await bcrypt.hash(s.password,12));}catch(e){if(String(e.message).includes('UNIQUE constraint failed: students.registrationNumber'))fail('Registration number already exists.',409);throw e;}
  res.status(201).json({student:Student.profile(student)});
}
async function login(req,res){
  const reg=registration(req.body.registrationNumber),password=req.body.password;
  if(typeof password!=='string'||!password||Buffer.byteLength(password)>72)fail('Invalid registration number or password.',401);
  const student=Student.findByRegistration(reg),ok=await bcrypt.compare(password,student?.passwordHash||dummy);
  if(!student||!ok)fail('Invalid registration number or password.',401);
  establish(req,res,'student',student.id);
  res.json({student:Student.privateProfile(student)});
}
function logout(req,res){terminate(req,res,'student');res.json({message:'Signed out.'});}
function me(req,res){res.json({student:Student.privateProfile(req.student),applications:Application.listStudent(req.student.id)});}
function qrURL(s){return new URL('/student-profile.html?id='+s.qrId,process.env.APP_ORIGIN).href;}
async function qr(req,res){const url=qrURL(req.student);const png=await QRCode.toBuffer(url,{type:'png',width:320,margin:3,errorCorrectionLevel:'M'});res.type('png').send(png);}
function sharing(req,res){if(typeof req.body.enabled!=='boolean')fail('Choose whether to share your profile.');const student=Student.setSharing(req.student.id,req.body.enabled);res.json({student:Student.privateProfile(student)});}
function profile(req,res){
  const id=req.params.id;
  if(!/^[a-f0-9]{48}$/.test(id))fail('Invalid QR code identifier.',400);
  const s=Student.findByQr(id);if(!s)fail('Student profile not found.',404);
  const viewer=session(req,'student'),admin=session(req,'admin');
  if(!s.shareProfile&&viewer?.id!==s.id&&!admin)fail('This student has not enabled profile sharing.',403);
  res.json({student:Student.profile(s)});
}
module.exports={register,login,logout,me,qr,sharing,profile};
