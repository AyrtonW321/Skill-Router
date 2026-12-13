// Where the registry lives: your own copy if you have one, else the one shipped with the plugin.
const fs = require('fs');
const os = require('os');
const path = require('path');

const own = path.join(os.homedir(), '.skill-router', 'registry.json');

module.exports = () => (fs.existsSync(own) ? own : path.join(__dirname, '..', 'registry.json'));
module.exports.own = own;
