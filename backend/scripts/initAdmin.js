'use strict';
require('dotenv').config({path:require('path').resolve(__dirname,'../.env')});
const bcrypt=require('bcrypt');
const {connectDB,closeDB}=require('../config/db');
const Admin=require('../models/Admin');
const {password}=require('../utils/validation');
async function run(){
  const username=(process.env.ADMIN_USERNAME||'').trim().toLowerCase(),secret=process.env.ADMIN_PASSWORD;
  if(!/^[a-z0-9_.-]{3,80}$/.test(username))throw new Error('Set ADMIN_USERNAME in .env.');
  password(secret);
  if(secret.startsWith('REPLACE_'))throw new Error('Set a unique ADMIN_PASSWORD in .env.');
  connectDB();if(Admin.findByUsername(username))throw new Error('Administrator already exists. No changes made.');
  Admin.create(username,await bcrypt.hash(secret,12));console.log('Administrator created. Remove ADMIN_PASSWORD from .env now.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(closeDB);
