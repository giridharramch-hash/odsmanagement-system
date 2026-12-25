'use strict';
const {db}=require('../config/db');
const {randomBytes,createHash}=require('node:crypto');
const TTL=8*60*60*1000;
const hash=token=>createHash('sha256').update(token).digest('hex');
function create(role,accountId){const token=randomBytes(32).toString('hex'),now=Date.now();db().prepare('DELETE FROM sessions WHERE expiresAt<=?').run(now);db().prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(hash(token),role,accountId,now+TTL);return token;}
function find(token,role){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;return db().prepare('SELECT accountId FROM sessions WHERE tokenHash=? AND role=? AND expiresAt>?').get(hash(token),role,Date.now());}
function revoke(token){if(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token))db().prepare('DELETE FROM sessions WHERE tokenHash=?').run(hash(token));}
module.exports={create,find,revoke,TTL};
