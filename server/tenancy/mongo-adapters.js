import { check, identifier } from './policy.js';

export function trustedMongo(connection) {
  check(connection?.readyState === 1 && connection.db && typeof connection.getClient === 'function',
    500, 'Connected trusted Mongo connection required.');
  const database = connection.db, client = connection.getClient();
  const names = ['courses', 'assets', 'courseVideoAssignments', 'enrollments', 'orders', 'practiceAttempts'];
  const checkOptions = options => {
    if (options?.session) check(options.session.client === client, 400, 'Session belongs to another Mongo client.');
    return options;
  };
  const collections = Object.freeze(Object.fromEntries(names.map(name => {
    const native = database.collection(name);
    return [name, Object.freeze({
      find: (filter, options) => native.find(filter, checkOptions(options)),
      findOne: (filter, options) => native.findOne(filter, checkOptions(options)),
      countDocuments: (filter, options) => native.countDocuments(filter, checkOptions(options)),
      insertOne: (value, options) => native.insertOne(value, checkOptions(options)),
      updateOne: (filter, update, options) => native.updateOne(filter, update, checkOptions(options)),
      deleteOne: (filter, options) => native.deleteOne(filter, checkOptions(options)),
    })];
  })));
  return Object.freeze({
    collections,
    loadTenant: tenantId => database.collection('tenants').findOne({ _id: identifier(tenantId) }),
    loadMembership: ({ tenantId, userId }) => database.collection('tenantMemberships')
      .findOne({ tenantId: identifier(tenantId), userId: identifier(userId), status: 'active' }),
    loadGrant: ({ _id, userId }) => database.collection('platformGrants')
      .findOne({ _id: identifier(_id), userId: identifier(userId), status: 'active' }),
  });
}
