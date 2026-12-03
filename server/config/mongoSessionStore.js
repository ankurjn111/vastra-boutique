const session = require('express-session');
const Store = session.Store;

class MongoSessionStore extends Store {
  constructor({ collection, ttlSeconds = 10 * 60 } = {}) {
    super();
    if (!collection) throw new TypeError('A MongoDB sessions collection is required.');
    this.collection = collection;
    this.ttlSeconds = ttlSeconds;
  }

  async ensureIndexes() {
    await this.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'session_ttl' });
  }

  get(sid, callback) {
    this.collection.findOne({ _id: sid, expiresAt: { $gt: new Date() } })
      .then((document) => {
        if (!document) return callback(null, null);
        try { callback(null, JSON.parse(document.session)); }
        catch (error) { callback(error); }
      })
      .catch(callback);
  }

  set(sid, sessionData, callback = () => {}) {
    const expiresAt = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + this.ttlSeconds * 1000);
    this.collection.updateOne(
      { _id: sid },
      { $set: { session: JSON.stringify(sessionData), expiresAt } },
      { upsert: true }
    ).then(() => callback(null)).catch(callback);
  }

  touch(sid, sessionData, callback = () => {}) {
    const expiresAt = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + this.ttlSeconds * 1000);
    this.collection.updateOne({ _id: sid }, { $set: { expiresAt } })
      .then(() => callback(null)).catch(callback);
  }

  destroy(sid, callback = () => {}) {
    this.collection.deleteOne({ _id: sid })
      .then(() => callback(null)).catch(callback);
  }

  clear(callback = () => {}) {
    this.collection.deleteMany({})
      .then(() => callback(null)).catch(callback);
  }
}

module.exports = MongoSessionStore;
