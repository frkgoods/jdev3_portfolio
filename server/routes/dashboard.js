'use strict';

const express = require('express');
const { db, getSetting } = require('../db');
const { DEFAULT_PIPELINE_STAGES, mapSubmissionRow, mapClientRow, mapTestimonialRow } = require('../lib/mappers');

const router = express.Router();

router.get('/', (_req, res) => {
  const unreadBySource = db.prepare(`
    SELECT source, COUNT(*) AS count FROM submissions WHERE status = 'new' GROUP BY source
  `).all();
  const sourceCounts = { contact: 0, popup: 0, quote: 0, consultation: 0 };
  let totalUnread = 0;
  for (const r of unreadBySource) {
    sourceCounts[r.source] = r.count;
    totalUnread += r.count;
  }

  const totalSubmissions = db.prepare('SELECT COUNT(*) AS c FROM submissions').get().c;
  const upcomingConsultations = db.prepare(`
    SELECT * FROM submissions
    WHERE source = 'consultation' AND status NOT IN ('archived', 'spam')
    ORDER BY preferred_date ASC, created_at DESC
    LIMIT 6
  `).all().map(mapSubmissionRow);

  const stages = getSetting('pipeline_stages', DEFAULT_PIPELINE_STAGES);
  const stageRows = db.prepare(`
    SELECT stage, COUNT(*) AS count, SUM(CASE WHEN currency = 'INR' THEN estimated_value ELSE 0 END) AS total_inr,
           SUM(CASE WHEN currency = 'USD' THEN estimated_value ELSE 0 END) AS total_usd
    FROM clients GROUP BY stage
  `).all();
  const stageMap = new Map(stageRows.map((r) => [r.stage, r]));
  const pipeline = stages.map((st) => ({
    ...st,
    count: stageMap.get(st.key)?.count || 0,
    totalInr: stageMap.get(st.key)?.total_inr || 0,
    totalUsd: stageMap.get(st.key)?.total_usd || 0
  }));

  const closedKeys = new Set(['delivered', 'lost', 'on_hold']);
  let activeClients = 0;
  let openInr = 0;
  let openUsd = 0;
  for (const r of stageRows) {
    if (!closedKeys.has(r.stage)) {
      activeClients += r.count;
      openInr += r.total_inr || 0;
      openUsd += r.total_usd || 0;
    }
  }

  const publishedProjects = db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_published = 1').get().c;
  const totalProjects = db.prepare('SELECT COUNT(*) AS c FROM projects').get().c;
  const approvedReviews = db.prepare("SELECT COUNT(*) AS c FROM testimonials WHERE approval_status = 'approved'").get().c;
  const pendingReviewsCount = db.prepare("SELECT COUNT(*) AS c FROM testimonials WHERE approval_status = 'pending'").get().c;
  const publishedServices = db.prepare('SELECT COUNT(*) AS c FROM services WHERE is_published = 1').get().c;

  const latestUnread = db.prepare(`
    SELECT * FROM submissions WHERE status = 'new' ORDER BY created_at DESC LIMIT 5
  `).all().map(mapSubmissionRow);

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  const dueFollowups = db.prepare(`
    SELECT * FROM clients
    WHERE next_followup_at IS NOT NULL AND next_followup_at != ''
      AND stage NOT IN ('delivered', 'lost')
    ORDER BY next_followup_at ASC
    LIMIT 6
  `).all().map(mapClientRow);

  const pendingReviews = db.prepare(`
    SELECT * FROM testimonials WHERE approval_status = 'pending' ORDER BY created_at DESC LIMIT 5
  `).all().map((r) => mapTestimonialRow(r));

  const recentAudit = db.prepare(`
    SELECT id, user_name, action, entity_type, entity_id, summary, created_at
    FROM audit_logs ORDER BY created_at DESC LIMIT 8
  `).all();

  // Build actionable reminders list (consultations + overdue/soon follow-ups + pending reviews)
  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const reminders = [];

  for (const s of upcomingConsultations) {
    const rawDate = (s.payload && s.payload.isoDate) || s.preferredDate || '';
    let urgency = 'upcoming';
    if (rawDate === todayStr) urgency = 'today';
    else if (rawDate === tomorrowStr) urgency = 'tomorrow';
    else if (rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && rawDate < todayStr) urgency = 'overdue';
    reminders.push({
      id: `cons-${s.id}`,
      kind: 'consultation',
      urgency,
      title: `Consultation: ${s.name || s.email || s.phone}`,
      meta: `${s.preferredDate || 'TBD'}${s.preferredTime ? ` · ${s.preferredTime}` : ''}`,
      note: s.message ? s.message.slice(0, 75) : '',
      href: '#submissions',
      source: 'consultation',
      submissionId: s.id
    });
  }

  for (const c of dueFollowups) {
    if (!c.nextFollowupAt) continue;
    let urgency = 'upcoming';
    if (c.nextFollowupAt < todayStr) urgency = 'overdue';
    else if (c.nextFollowupAt === todayStr) urgency = 'today';
    else if (c.nextFollowupAt === tomorrowStr) urgency = 'tomorrow';
    if (urgency === 'upcoming') {
      const daysAway = Math.round((new Date(c.nextFollowupAt) - new Date(todayStr)) / 86400000);
      if (daysAway > 7) continue;
    }
    reminders.push({
      id: `cli-${c.id}`,
      kind: 'followup',
      urgency,
      title: `Follow-up: ${c.company || c.name}`,
      meta: `Due ${c.nextFollowupAt} · ${c.projectTitle || c.stage}`,
      note: '',
      href: '#clients'
    });
  }

  if (pendingReviewsCount > 0) {
    reminders.push({
      id: 'rev-pending',
      kind: 'review',
      urgency: 'upcoming',
      title: `${pendingReviewsCount} pending client review${pendingReviewsCount === 1 ? '' : 's'}`,
      meta: 'Waiting for approval',
      note: '',
      href: '#reviews'
    });
  }

  const urgencyRank = { overdue: 0, today: 1, tomorrow: 2, upcoming: 3 };
  reminders.sort((a, b) => (urgencyRank[a.urgency] ?? 9) - (urgencyRank[b.urgency] ?? 9));

  res.json({
    ok: true,
    data: {
      kpis: {
        totalUnread,
        totalSubmissions,
        sourceCounts,
        upcomingConsultationsCount: upcomingConsultations.length,
        activeClients,
        openInr,
        openUsd,
        publishedProjects,
        totalProjects,
        approvedReviews,
        pendingReviewsCount,
        publishedServices
      },
      pipeline,
      latestUnread,
      upcomingConsultations,
      dueFollowups,
      pendingReviews,
      recentAudit,
      reminders,
      remindersCount: reminders.length
    }
  });
});

module.exports = router;
