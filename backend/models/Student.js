'use strict';
const {db}=require('../config/db');
const {randomBytes}=require('node:crypto');
const publicFields='id, registrationNumber, name, course, department, academicYear, qrId, shareProfile, priorOdsHours, createdAt';
function findByRegistration(reg){return db().prepare('SELECT * FROM students WHERE registrationNumber=?').get(reg);}
function findById(id){return db().prepare('SELECT '+publicFields+' FROM students WHERE id=?').get(id);}
function findByQr(qr){return db().prepare('SELECT '+publicFields+' FROM students WHERE qrId=?').get(qr);}
function create(s,passwordHash){
  const row=db().prepare('INSERT INTO students(registrationNumber,name,course,department,academicYear,passwordHash,qrId,priorOdsHours,createdAt) VALUES (?,?,?,?,?,?,?,?,?)').run(s.registrationNumber,s.name,s.course,s.department,s.academicYear,passwordHash,randomBytes(24).toString('hex'),s.priorOdsHours,new Date().toISOString());
  return findById(row.lastInsertRowid);
}
function setSharing(id,share){db().prepare('UPDATE students SET shareProfile=? WHERE id=?').run(share?1:0,id);return findById(id);}
function allowance(id){
  const s=findById(id); if(!s)return null;
  const r=db().prepare("SELECT COALESCE(SUM(CASE WHEN applicationStatus='APPROVED' THEN odsRequired ELSE 0 END),0) AS approved, COALESCE(SUM(CASE WHEN applicationStatus='PENDING' THEN odsRequired ELSE 0 END),0) AS pending FROM applications WHERE studentId=?").get(id);
  return {limit:41,used:s.priorOdsHours+r.approved,pending:r.pending,remaining:Math.max(0,41-s.priorOdsHours-r.approved-r.pending)};
}
function profile(s){return {registrationNumber:s.registrationNumber,name:s.name,course:s.course,department:s.department,academicYear:s.academicYear};}
function privateProfile(s){return {...profile(s),sharingEnabled:!!s.shareProfile,qrId:s.qrId,allowance:allowance(s.id)};}
module.exports={findByRegistration,findById,findByQr,create,setSharing,allowance,profile,privateProfile};
