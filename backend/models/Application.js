'use strict';
const {db}=require('../config/db');
const {randomBytes}=require('node:crypto');
const {filters,fail}=require('../utils/validation');
const {allowance}=require('./Student');
const generateId=require('../utils/generateApplicationId');
const columns='_id, applicationId, studentId, registrationNumber, academicYear, firstName, odsUsed, attendancePercentage, reason, odsRequired, fromDate, toDate, applicationStatus, rejectionReason, submittedAt, reviewedAt, reviewedBy';
function findByHash(hash){return db().prepare('SELECT '+columns+' FROM applications WHERE requestHash=?').get(hash);}
function findById(id){return db().prepare('SELECT '+columns+' FROM applications WHERE _id=?').get(id);}
function track(id,studentId){return db().prepare('SELECT '+columns+' FROM applications WHERE applicationId=? AND studentId=?').get(id,studentId);}
function createForStudent(student, details, requestHash, cert){
  const d=db(); d.exec('BEGIN IMMEDIATE');
  try {
    const prev=findByHash(requestHash);
    if(prev){d.exec('COMMIT');return {record:prev,duplicate:true};}
    const a=allowance(student.id);
    if(details.odsRequired>a.remaining)fail('Only '+a.remaining+' ODS hours remain out of 41, including pending requests.',409);
    const id=randomBytes(12).toString('hex');
    d.prepare('INSERT INTO applications(_id,applicationId,requestHash,studentId,registrationNumber,academicYear,firstName,odsUsed,attendancePercentage,certificate,certificateFormat,reason,odsRequired,fromDate,toDate,submittedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id,generateId(),requestHash,student.id,student.registrationNumber,student.academicYear,student.name,a.used,details.attendancePercentage,cert.buffer,cert.format,details.reason,details.odsRequired,details.fromDate.toISOString(),details.toDate.toISOString(),new Date().toISOString());
    const record=findById(id);d.exec('COMMIT');return {record,duplicate:false};
  } catch(e){d.exec('ROLLBACK');throw e;}
}
function counts(){const out={TOTAL:0,PENDING:0,APPROVED:0,REJECTED:0};for(const r of db().prepare('SELECT applicationStatus AS status,COUNT(*) AS count FROM applications GROUP BY applicationStatus').all()){out[r.status]=r.count;out.TOTAL+=r.count;}return out;}
function list(q,page,limit){const {where,params}=filters(q);const total=db().prepare('SELECT COUNT(*) AS n FROM applications '+where).get(...params).n;const records=db().prepare('SELECT '+columns+' FROM applications '+where+' ORDER BY submittedAt DESC,_id DESC LIMIT ? OFFSET ?').all(...params,limit,(page-1)*limit);return {records,total,page,pages:Math.max(1,Math.ceil(total/limit))};}
function listStudent(id){return db().prepare('SELECT '+columns+' FROM applications WHERE studentId=? ORDER BY submittedAt DESC LIMIT 100').all(id);}
function certificate(id){return db().prepare('SELECT certificate,certificateFormat FROM applications WHERE _id=?').get(id);}
function review(id,status,reason,reviewer){const result=db().prepare("UPDATE applications SET applicationStatus=?,rejectionReason=?,reviewedAt=?,reviewedBy=? WHERE _id=? AND applicationStatus='PENDING'").run(status,reason,new Date().toISOString(),reviewer,id);return result.changes?findById(id):null;}
function exportRows(q){const {where,params}=filters(q);return db().prepare('SELECT '+columns+' FROM applications '+where+' ORDER BY submittedAt DESC').iterate(...params);}
module.exports={findByHash,findById,track,createForStudent,counts,list,listStudent,certificate,review,exportRows};
