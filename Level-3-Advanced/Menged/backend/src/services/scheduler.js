const cron = require('node-cron');
const collectorService = require('./collectorService');
const notificationService = require('./notificationService');

let scheduledTask = null;

/**
 * Starts the optional background collection scheduler when ENABLE_AUTO_COLLECTOR=true.
 * Prevents 24/7 manual admin effort by syncing configured feeds automatically.
 */
const startCollectionScheduler = () => {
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
};

module.exports = {
  startCollectionScheduler,
  stopCollectionScheduler,
};
