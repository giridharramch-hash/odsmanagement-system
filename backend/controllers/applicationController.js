'use strict';
const Application=require('../models/Application');
const {student,hash,fail}=require('../utils/validation');
const {normalizeCertificate}=require('../middleware/uploadMiddleware');
function receipt(a){return {applicationId:a.applicationId,registrationNumber:a.registrationNumber,academicYear:a.academicYear,odsRequired:a.odsRequired,submittedAt:a.submittedAt,applicationStatus:a.applicationStatus};}
async function submit(req,res){
  // Account identity and used allowance are derived from the authenticated database record.
  const s=req.student;
  if(req.body.registrationNumber&&req.body.registrationNumber.toUpperCase()!==s.registrationNumber)fail('You can only submit your own application.',403);
  const details=student({...req.body,registrationNumber:s.registrationNumber,academicYear:s.academicYear,firstName:s.name,odsUsed:'0'});
  const cert=await normalizeCertificate(req.file);
  const requestHash=hash({...details,studentId:s.id},req.file.buffer);
  const {record,duplicate}=Application.createForStudent(s,details,requestHash,cert);
  res.status(duplicate?200:201).json({message:duplicate?'This application was already received.':'Your ODS application has been submitted successfully.',application:receipt(record)});
}
function track(req,res){const id=req.params.applicationId.toUpperCase();if(!/^ODS-[A-F0-9]{24}$/.test(id))fail('Invalid reference ID.');
  const a=Application.track(id,req.student.id);if(!a)fail('Application not found in your account.',404);
  res.json({application:receipt(a),rejectionReason:a.applicationStatus==='REJECTED'?a.rejectionReason:undefined});
}
module.exports={submit,track};
