const { createHash } = require('node:crypto');
function fail(message, status = 400) { const e = new Error(message); e.status = status; throw e; }
function text(v, label, max) {
  if (typeof v !== 'string' || !v.trim() || v.trim().length > max) fail(label + ' is required and must be at most ' + max + ' characters.');
  const clean = v.trim().normalize('NFC');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(clean)) fail('Invalid characters in ' + label + '.');
  return clean;
}
function integer(v,label,min) {
  if (typeof v !== 'string' || !/^\d+$/.test(v) || !Number.isSafeInteger(+v) || +v < min) fail(label + ' must be a whole number of at least ' + min + '.');
  return +v;
}
function date(v,label) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail('Enter a valid ' + label + '.');
  const d = new Date(v + 'T00:00:00.000Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== v) fail('Enter a valid ' + label + '.');
  return d;
}
function registration(v) {
  const r = text(v,'Registration number',25).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{3,23}[A-Z0-9]$/.test(r) || !/\d/.test(r)) fail('Enter a valid registration number.');
  return r;
}
const years = ['2nd Year','3rd Year','4th Year'];
const statuses = ['PENDING','APPROVED','REJECTED'];
function student(body) {
  const registrationNumber = registration(body.registrationNumber);
  if (!years.includes(body.academicYear)) fail('Select a valid academic year.');
  const firstName = text(body.firstName,'First name',80);
  if (!/\p{L}/u.test(firstName)||!/^[\p{L}\p{M}\s.'’-]+$/u.test(firstName)) fail('Enter a valid first name.');
  const odsUsed = integer(body.odsUsed,'ODS used',0);
  if(odsUsed>41)fail('ODS used cannot exceed 41 hours.');
  const a = body.attendancePercentage;
  if (typeof a !== 'string' || !/^\d+(?:\.\d+)?$/.test(a) || +a <= 80 || +a > 100) fail('Attendance must be above 80% and no more than 100%.');
  const fromDate=date(body.fromDate,'from date'), toDate=date(body.toDate,'to date');
  if (toDate < fromDate) fail('To Date cannot be earlier than From Date.');
  const odsRequired=integer(body.odsRequired,'ODS required',1);
  if(odsRequired>41)fail('Request cannot exceed 41 hours.');
  return {registrationNumber,academicYear:body.academicYear,firstName,odsUsed,attendancePercentage:+a,reason:text(body.reason,'Reason',1500),odsRequired,fromDate,toDate};
}
function hash(data, buffer) {
  return createHash('sha256').update(JSON.stringify(data)).update(buffer).digest('hex');
}
function filters(q) {
  const clauses=[],params=[];
  if(q.search){const s=text(q.search,'Search',80); clauses.push("(instr(lower(registrationNumber),lower(?))>0 OR instr(lower(firstName),lower(?))>0)"); params.push(s,s);}
  if(q.year){if(!years.includes(q.year))fail('Invalid academic year.');clauses.push('academicYear=?');params.push(q.year);}
  if(q.status){if(!statuses.includes(q.status))fail('Invalid status.');clauses.push('applicationStatus=?');params.push(q.status);}
  const from=q.from?date(q.from,'filter start date'):null,to=q.to?date(q.to,'filter end date'):null;
  if(from&&to&&from>to)fail('Invalid filter date range.');
  if(from){clauses.push('submittedAt>=?');params.push(from.toISOString());}
  if(to){to.setUTCDate(to.getUTCDate()+1);clauses.push('submittedAt<?');params.push(to.toISOString());}
  return {where:clauses.length?'WHERE '+clauses.join(' AND '):'',params};
}
function password(v){if(typeof v!=='string'||v.length<12||Buffer.byteLength(v)>72)fail('Password must be at least 12 characters and at most 72 UTF-8 bytes.');return v;}
function enrollment(body){
  const registrationNumber=registration(body.registrationNumber);
  const name=text(body.name,'Student name',80);
  if(!/\p{L}/u.test(name)||!/^[\p{L}\p{M}\s.'’-]+$/u.test(name))fail('Enter a valid student name.');
  if(!years.includes(body.academicYear))fail('Select a valid academic year.');
  const priorOdsHours=integer(String(body.priorOdsHours??0),'Previously used OD hours',0);
  if(priorOdsHours>41)fail('Previous OD hours cannot exceed 41.');
  return {registrationNumber,name,course:text(body.course,'Course',100),department:text(body.department,'Department',100),academicYear:body.academicYear,priorOdsHours,password:password(body.password)};
}
module.exports={fail,text,registration,date,student,hash,filters,years,statuses,password,enrollment};
