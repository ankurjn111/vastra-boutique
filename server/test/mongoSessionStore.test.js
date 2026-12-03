const test = require('node:test');
const assert = require('node:assert/strict');
const MongoSessionStore = require('../config/mongoSessionStore');
function collection() {
 const records=new Map();
 return { records, async createIndex(){return 'session_ttl';},
 async findOne(q){const doc=records.get(q._id);return doc&&doc.expiresAt>new Date()?doc:null;},
 async updateOne(q,u){records.set(q._id,{...(records.get(q._id)||{}),...u.$set});},
 async deleteOne(q){records.delete(q._id);}, async deleteMany(){records.clear();} };
}
const call=(store,method,...args)=>new Promise((resolve,reject)=>store[method](...args,(error,value)=>error?reject(error):resolve(value)));
test('stores and reads serialized session data',async()=>{
 const store=new MongoSessionStore({collection:collection()}); const data={passport:{user:'user-1'},cookie:{expires:new Date(Date.now()+60000)}};
 await call(store,'set','sid-1',data); const loaded=await call(store,'get','sid-1'); assert.deepEqual(loaded,{...data,cookie:{...data.cookie,expires:data.cookie.expires.toISOString()}});
});
test('destroys session data',async()=>{
 const store=new MongoSessionStore({collection:collection()}); await call(store,'set','sid-2',{value:2}); await call(store,'destroy','sid-2'); assert.equal(await call(store,'get','sid-2'),null);
});
