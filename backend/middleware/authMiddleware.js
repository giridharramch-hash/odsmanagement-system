'use strict';
const Sessions=require('../models/Session');
const Student=require('../models/Student');
const Admin=require('../models/Admin');
const cookieName=role=>'ods_'+role;
function cookieOptions(){return {httpOnly:true,secure:process.env.APP_ORIGIN?.startsWith('https:')||false,sameSite:'strict',path:'/'};}
function session(req,role){
  const row=Sessions.find(req.cookies[cookieName(role)],role);
  return row?(role==='student'?Student.findById(row.accountId):Admin.findById(row.accountId)):null;
}
function establish(req,res,role,id){Sessions.revoke(req.cookies[cookieName(role)]);res.cookie(cookieName(role),Sessions.create(role,id),{...cookieOptions(),maxAge:Sessions.TTL});}
function terminate(req,res,role){Sessions.revoke(req.cookies[cookieName(role)]);res.clearCookie(cookieName(role),cookieOptions());}
function requireRole(role){return (req,res,next)=>{try{const who=session(req,role);if(!who)return res.status(401).json({message:'Please sign in as '+role+'.'});req[role]=who;next();}catch(e){next(e);}};}
function mutationGuard(req,res,next){
  if(!['POST','PATCH','DELETE','PUT'].includes(req.method))return next();
  const origin=req.get('origin');
  if(req.get('x-ods-request')!=='1'||(origin&&origin!==process.env.APP_ORIGIN))return res.status(403).json({message:'Invalid request origin. Use the configured website address.'});
  next();
}
module.exports={session,establish,terminate,requireStudent:requireRole('student'),requireAdmin:requireRole('admin'),mutationGuard};
