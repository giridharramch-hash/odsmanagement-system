const test=require('node:test');
const assert=require('node:assert/strict');
const {student,enrollment,filters,date,hash}=require('../utils/validation');
const input={registrationNumber:'241FA01001',academicYear:'3rd Year',firstName:'Demo Student',odsUsed:'0',attendancePercentage:'85.5',reason:'College event',odsRequired:'2',fromDate:'2027-01-01',toDate:'2027-01-02'};
test('one period is one OD hour, capped at 41',()=>{assert.equal(student(input).odsRequired,2);assert.equal(student({...input,odsRequired:'41'}).odsRequired,41);assert.throws(()=>student({...input,odsRequired:'42'}));});
test('attendance, identity, count and date validation',()=>{for(const bad of [{attendancePercentage:'80'},{attendancePercentage:'101'},{academicYear:'1st Year'},{registrationNumber:'abc'},{firstName:'123'},{fromDate:'2027-02-30'},{toDate:'2026-12-31'},{odsRequired:'0'},{odsUsed:'-1'}]) assert.throws(()=>student({...input,...bad}));});
test('fingerprint identical normalized requests',()=>assert.equal(hash(student(input),Buffer.from('abc')),hash(student(input),Buffer.from('abc'))));
test('filters use bound SQL parameters',()=>{const f=filters({search:"%' OR 1=1"});assert.ok(!f.where.includes('OR 1=1'));assert.equal(f.params[0],"%' OR 1=1");assert.throws(()=>filters({status:'OTHER'}));assert.throws(()=>filters({from:'2027-02-03',to:'2027-02-01'}));});
test('enrollment validates required student info and password',()=>{const s={registrationNumber:'241FA01001',name:'Demo Student',course:'B.Tech',department:'CSE',academicYear:'3rd Year',priorOdsHours:2,password:'LongDemoPassword!'};assert.equal(enrollment(s).priorOdsHours,2);for(const bad of [{password:'short'},{course:''},{department:''},{priorOdsHours:42}])assert.throws(()=>enrollment({...s,...bad}));});
