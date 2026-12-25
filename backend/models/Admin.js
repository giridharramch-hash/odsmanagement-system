'use strict';
const {db}=require('../config/db');
function findByUsername(username){return db().prepare('SELECT * FROM admins WHERE username=?').get(username);}
function findById(id){return db().prepare('SELECT id,username FROM admins WHERE id=?').get(id);}
function create(username,passwordHash){return db().prepare('INSERT INTO admins(username,passwordHash,createdAt) VALUES (?,?,?)').run(username,passwordHash,new Date().toISOString());}
module.exports={findByUsername,findById,create};
