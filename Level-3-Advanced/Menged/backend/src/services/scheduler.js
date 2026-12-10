const cron = require('node-cron');
const collectorService = require('./collectorService');
const notificationService = require('./notificationService');
const opportunityQueries = require('../queries/opportunityQueries');
const adminQueries = require('../queries/adminQueries');
const cache = require('../utils/cache');

let scheduledTask = null;
let archiveTask = null;

/**
 * Automatically archives any published opportunities whose deadline has passed,
 * clears public caches, and records an audit entry in admin_activity_logs.
 */
const runAutoArchiveExpired = async () => {
  try {
    const archived = await opportunityQueries.archiveExpiredOpportunities();
    if (archived.length > 0) {
      cache.invalidatePrefix('opp:');
      const titles = archived
        .slice(0, 5)
        .map((o) => o.title)
        .join(', ');
      await adminQueries.logAdminActivity({
        adminId: null,
        action: 'auto_archive_expired',
        targetType: 'opportunity',
        details: `Automatically archived ${archived.length} expired opportunity(ies): ${titles}${
          archived.length > 5 ? '...' : ''
        }`,
      });
      console.log(`[Scheduler] Auto-archived ${archived.length} expired opportunity(ies).`);
    }
    return archived;
  } catch (err) {
    console.error('[Scheduler] Auto-archive error:', err.message);
    return [];
  }
};

/**
 * Starts background automation:
 *  - Daily midnight auto-archive of past-deadline opportunities (always active)
 *  - Startup auto-archive check
 *  - Automated feed collection + deadline reminders (when ENABLE_AUTO_COLLECTOR=true)
 */
const startCollectionScheduler = () => {
  // Run once on startup and every day at 00:05 server time
  runAutoArchiveExpired();
  archiveTask = cron.schedule('5 0 * * *', runAutoArchiveExpired);

  if (process.env.ENABLE_AUTO_COLLECTOR !== 'true') {
    return null;
  }

  const expression = process.env.AUTO_COLLECTOR_CRON || '0 */12 * * *';
  if (!cron.validate(expression)) {
    console.warn(`Invalid AUTO_COLLECTOR_CRON expression "${expression}". Scheduler not started.`);
    return null;
  }

  scheduledTask = cron.schedule(expression, async () => {
    try {
      await runAutoArchiveExpired();
      console.log('[Scheduler] Running automated opportunity collection sync...');
      const results = await collectorService.syncAllActiveSources();
      console.log('[Scheduler] Sync complete:', JSON.stringify(results));
      const deadlineAlerts = await notificationService.runDeadlineReminders();
      console.log(`[Scheduler] Deadline alerts sent: ${deadlineAlerts.length}`);
    } catch (err) {
      console.error('[Scheduler] Automated collection error:', err.message);
    }
  });

  console.log(`[Scheduler] Automated collection enabled (${expression}).`);
  return scheduledTask;
};

const stopCollectionScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
  if (archiveTask) {
    archiveTask.stop();
    archiveTask = null;
  }
};

module.exports = {
  runAutoArchiveExpired,
  startCollectionScheduler,
  stopCollectionScheduler,
};
