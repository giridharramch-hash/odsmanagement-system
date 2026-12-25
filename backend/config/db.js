'use strict';
const { DatabaseSync }=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
let database;
function connectDB(){
  if(database)return database;
  const filename=process.env.DATABASE_PATH||path.resolve(__dirname,'../database/ods.sqlite');
  if(filename!==':memory:')fs.mkdirSync(path.dirname(path.resolve(filename)),{recursive:true,mode:0o700});
  const db=new DatabaseSync(filename);
  try{
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
    db.exec(fs.readFileSync(path.resolve(__dirname,'../database/schema.sql'),'utf8'));
    if(filename!==':memory:'&&process.platform!=='win32')fs.chmodSync(filename,0o600);
    database=db;return db;
  }catch(e){db.close();throw e;}
}
function closeDB(){if(database){database.close();database=undefined;}}
module.exports={connectDB,closeDB,db:connectDB};
