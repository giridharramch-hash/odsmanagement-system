const { randomBytes } = require('node:crypto');
module.exports = () => 'ODS-' + randomBytes(12).toString('hex').toUpperCase();
