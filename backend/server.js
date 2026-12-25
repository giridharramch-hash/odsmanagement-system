'use strict';
require('dotenv').config({path:require('node:path').join(__dirname,'.env')});
const express=require('express');
const path=require('node:path');
const helmet=require('helmet');
const cookieParser=require('cookie-parser');
const {rateLimit}=require('express-rate-limit');
const {connectDB,closeDB}=require('./config/db');
const {session}=require('./middleware/authMiddleware');
const errorMiddleware=require('./middleware/errorMiddleware');
function createApp(){
  process.env.APP_ORIGIN ||= 'http://localhost:3000';
  connectDB();
  const app=express();
  app.disable('x-powered-by');
  if(process.env.TRUST_PROXY==='1')app.set('trust proxy',1);
  app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],imgSrc:["'self'",'data:','blob:'],scriptSrc:["'self'"],styleSrc:["'self'"],connectSrc:["'self'"],upgradeInsecureRequests:process.env.APP_ORIGIN.startsWith('https:')?[]:null}},strictTransportSecurity:process.env.APP_ORIGIN.startsWith('https:')?undefined:false,referrerPolicy:{policy:'no-referrer'}}));
  app.use(express.json({limit:'32kb'}));
  app.use(cookieParser());
  app.use('/api',rateLimit({windowMs:60*1000,limit:180,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many requests. Try again shortly.'}}));
  app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
  app.use('/api/student',require('./routes/studentRoutes'));
  app.use('/api/applications',require('./routes/applicationRoutes'));
  app.use('/api/admin',require('./routes/adminRoutes'));
  app.get('/api/health',(req,res)=>{connectDB().prepare('SELECT 1').get();res.json({status:'ok'});});
  app.use('/api',(req,res)=>res.status(404).json({message:'API endpoint not found.'}));
  const frontend=path.resolve(__dirname,'../frontend');
  // Protect direct page navigation, not merely API calls.
  for(const name of ['dashboard.html','student-details.html','ods-application.html','success.html']){
    app.get('/'+name,(req,res,next)=>{try{if(!session(req,'student'))return res.redirect('/');res.set('Cache-Control','no-store');res.sendFile(path.join(frontend,name));}catch(e){next(e);}});
  }
  app.get('/admin-dashboard.html',(req,res,next)=>{try{if(!session(req,'admin'))return res.redirect('/admin-login.html');res.set('Cache-Control','no-store');res.sendFile(path.join(frontend,'admin-dashboard.html'));}catch(e){next(e);}});
  app.get(['/','/index.html'],(req,res,next)=>{try{if(session(req,'student'))return res.redirect('/dashboard.html');res.sendFile(path.join(frontend,'index.html'));}catch(e){next(e);}});
  app.use(express.static(frontend,{index:false,dotfiles:'deny'}));app.use(errorMiddleware);
  return app;
}
function start(){
  const port=Number(process.env.PORT||3000);
  process.env.APP_ORIGIN ||= 'http://localhost:'+port;
  if(process.env.APP_ORIGIN!==new URL(process.env.APP_ORIGIN).origin)throw new Error('APP_ORIGIN must be the exact website origin without a trailing slash.');
  if(process.env.NODE_ENV==='production'&&!process.env.APP_ORIGIN.startsWith('https://'))throw new Error('Production requires HTTPS.');
  const server=createApp().listen(port,process.env.HOST||'127.0.0.1',()=>console.log('ODS portal listening on '+process.env.APP_ORIGIN));
  const stop=()=>server.close(()=>{closeDB();process.exit(0);});process.once('SIGINT',stop);process.once('SIGTERM',stop);
  return server;
}
if(require.main===module){try{start();}catch(e){console.error('Startup failed:',e.message);process.exit(1);}}
module.exports={createApp,start};
