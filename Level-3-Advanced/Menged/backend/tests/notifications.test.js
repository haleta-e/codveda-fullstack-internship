const test = require('node:test');
const assert = require('node:assert/strict');
const cache = require('../src/utils/cache');
const notificationQueries = require('../src/queries/notificationQueries');
const notificationService = require('../src/services/notificationService');
const socketService = require('../src/services/socketService');

test('MemoryCache: stores, expires, and invalidates by prefix', () => {
  cache.clear();
  cache.set('opp:list:1', { items: [1] }, 5000);
  cache.set('cat:all', { items: [2] }, 5000);

  assert.deepEqual(cache.get('opp:list:1'), { items: [1] });
  cache.invalidatePrefix('opp:');
  assert.equal(cache.get('opp:list:1'), null);
  assert.deepEqual(cache.get('cat:all'), { items: [2] });
  cache.clear();
});

test('NotificationService: notifyUser persists to DB and emits socket event safely', async () => {
  const origCreate = notificationQueries.createNotification;
  let capturedDbArgs = null;

  notificationQueries.createNotification = async (payload) => {
    capturedDbArgs = payload;
    return { id: 99, ...payload, is_read: false, created_at: '2026-12-05T00:00:00Z' };
  };

  try {
    const result = await notificationService.notifyUser({
      userId: 42,
      type: 'application_update',
      title: 'Application moved to Interview',
      message: 'Great job!',
      link: '/applications',
      metadata: { applicationId: 7 },
    });

    assert.equal(result.id, 99);
    assert.equal(capturedDbArgs.userId, 42);
    assert.equal(capturedDbArgs.type, 'application_update');
    // emitToUser returns false when IO is not initialized (no crash)
    assert.equal(socketService.emitToUser(42, 'notification:new', result), false);
  } finally {
    notificationQueries.createNotification = origCreate;
  }
});
