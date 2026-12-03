const test = require('node:test');
const assert = require('node:assert/strict');
const rateLimit = require('../middleware/rateLimit');
function response() { return { headers:{}, statusCode:200, setHeader(k,v){this.headers[k]=v;}, status(c){this.statusCode=c;return this;}, json(body){this.body=body;return this;} }; }
test('blocks requests after the configured limit', () => {
 const limit=rateLimit({windowMs:60000,max:2}); const req={ip:'192.0.2.1'}; let nextCount=0; const next=()=>nextCount++;
 limit(req,response(),next); limit(req,response(),next); const blocked=response(); limit(req,blocked,next);
 assert.equal(nextCount,2); assert.equal(blocked.statusCode,429); assert.equal(blocked.headers['RateLimit-Remaining'],'0');
});
test('uses independent counters per IP', () => {
 const limit=rateLimit({windowMs:60000,max:1}); let nextCount=0;
 limit({ip:'192.0.2.1'},response(),()=>nextCount++); limit({ip:'192.0.2.2'},response(),()=>nextCount++);
 assert.equal(nextCount,2);
});
