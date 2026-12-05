const notificationQueries = require('../queries/notificationQueries');
const { emitToUser } = require('./socketService');

/**
 * Persists a notification in PostgreSQL and pushes it in real time via Socket.io.
 */
const notifyUser = async ({ userId, type, title, message, link = null, metadata = {} }) => {
  if (!userId) return null;
  const notification = await notificationQueries.createNotification({
    userId,
    type,
    title,
    message,
    link,
    metadata,
  });
  emitToUser(userId, 'notification:new', notification);
  return notification;
};

/**
 * Persists and emits a notification to all active administrator accounts.
 */
const notifyAdmins = async ({ type, title, message, link = '/admin', metadata = {} }) => {
  const adminIds = await notificationQueries.findActiveAdminIds();
  const created = [];
  for (const adminId of adminIds) {
    const item = await notifyUser({
      userId: adminId,
      type,
      title,
      message,
      link,
      metadata,
    });
    if (item) created.push(item);
  }
  return created;
};

/**
 * Notifies relevant students when a new opportunity is published.
 */
const notifyNewOpportunity = async (opportunity) => {
  if (!opportunity || !opportunity.id) return [];
  const studentIds = await notificationQueries.findRelevantStudentIds(opportunity);
  const created = [];
  for (const studentId of studentIds) {
    const item = await notifyUser({
      userId: studentId,
      type: 'new_opportunity',
      title: `New ${opportunity.type || 'Opportunity'}: ${opportunity.title}`,
      message: `${opportunity.organization} published a new opening${opportunity.location ? ` in ${opportunity.location}` : ''}.`,
      link: `/opportunities/${opportunity.id}`,
      metadata: { opportunityId: opportunity.id, type: opportunity.type },
    });
    if (item) created.push(item);
  }
  return created;
};

/**
 * Checks for saved/applied opportunities with deadlines 1, 3, or 7 days away
 * and sends deduplicated live + persisted deadline alerts.
 */
const runDeadlineReminders = async () => {
  const targets = await notificationQueries.findUpcomingDeadlineTargets();
  const sent = [];
  for (const t of targets) {
    const dayLabel = t.days_left === 1 ? 'tomorrow' : `in ${t.days_left} days`;
    const item = await notifyUser({
      userId: t.user_id,
      type: 'deadline_alert',
      title: `Deadline ${dayLabel}: ${t.title}`,
      message: `Your saved/tracked opportunity at ${t.organization} closes ${dayLabel} (${new Date(t.deadline).toISOString().slice(0, 10)}).`,
      link: `/opportunities/${t.opportunity_id}`,
      metadata: { opportunityId: t.opportunity_id, daysLeft: t.days_left },
    });
    if (item) sent.push(item);
  }
  return sent;
};

module.exports = {
  notifyUser,
  notifyAdmins,
  notifyNewOpportunity,
  runDeadlineReminders,
};
