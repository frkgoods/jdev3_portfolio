'use strict';

const nodemailer = require('nodemailer');
const { getSetting, setSetting, logAudit } = require('../db');

const DEFAULT_SMTP = {
  enabled: false,
  host: '',
  port: 587,
  secure: false,
  user: '',
  pass: '',
  fromName: 'Nitesh Yadav · W3share',
  fromEmail: '',
  toEmail: '',
  adminBaseUrl: 'http://127.0.0.1:3000/admin',
  events: {
    contact: true,
    popup: true,
    quote: true,
    consultation: true,
    review_pending: true,
    client_stage: true
  }
};

const DEFAULT_TEMPLATES = {
  contact: {
    label: 'New Contact Inquiry',
    eyebrow: 'CONTACT FORM',
    accent: '#0a3abd',
    subject: 'New Contact Inquiry from {{name}}',
    heading: 'New project inquiry',
    intro: 'Someone reached out through your portfolio contact form.',
    ctaLabel: 'Open Submissions Inbox',
    ctaPath: '#submissions'
  },
  popup: {
    label: 'Quick Inquiry Popup',
    eyebrow: 'QUICK INQUIRY',
    accent: '#0a3abd',
    subject: 'Quick Inquiry ({{need}}) from {{name}}',
    heading: 'New quick inquiry',
    intro: 'A visitor submitted the Discuss popup form on your portfolio.',
    ctaLabel: 'Open Submissions Inbox',
    ctaPath: '#submissions'
  },
  quote: {
    label: 'Quote Builder Request',
    eyebrow: 'QUOTE REQUEST',
    accent: '#0a3abd',
    subject: 'Quote Request ({{budget}}) — {{name}}',
    heading: 'New scope & quote request',
    intro: 'A prospect generated an estimate using the Quote Builder.',
    ctaLabel: 'Review Quote Request',
    ctaPath: '#submissions'
  },
  consultation: {
    label: 'Consultation Booking',
    eyebrow: 'BOOKED CALL',
    accent: '#d4a843',
    subject: 'Consultation Booked: {{date}} at {{time}}',
    heading: 'New consultation booked',
    intro: 'A visitor reserved a free consultation slot on your calendar.',
    ctaLabel: 'View Booking Details',
    ctaPath: '#submissions'
  },
  review_pending: {
    label: 'New Client Review (Pending)',
    eyebrow: 'CLIENT REVIEW',
    accent: '#d4a843',
    subject: 'New {{rating}}★ Review Awaiting Approval — {{name}}',
    heading: 'New review submitted',
    intro: 'A client used their invite code to submit a testimonial.',
    ctaLabel: 'Approve or Review',
    ctaPath: '#reviews'
  },
  client_stage: {
    label: 'Client Stage Updated',
    eyebrow: 'PIPELINE UPDATE',
    accent: '#0a3abd',
    subject: 'Client Stage: {{company}} → {{stage}}',
    heading: 'Pipeline stage updated',
    intro: 'A client moved to a new stage in your CRM pipeline.',
    ctaLabel: 'Open Client Pipeline',
    ctaPath: '#clients'
  },
  test: {
    label: 'Test Email',
    eyebrow: 'SMTP CHECK',
    accent: '#0a3abd',
    subject: 'W3share Admin — SMTP Test Successful',
    heading: 'Your email alerts are live',
    intro: 'This is a test email matching your dark editorial portfolio theme. All enabled site alerts will arrive in this format.',
    ctaLabel: 'Open Admin Panel',
    ctaPath: '#dashboard'
  }
};

function getSmtpConfig({ maskPassword = false } = {}) {
  const saved = getSetting('smtp_config', {});
  const cfg = {
    ...DEFAULT_SMTP,
    ...saved,
    events: { ...DEFAULT_SMTP.events, ...(saved?.events || {}) }
  };
  if (maskPassword) {
    return { ...cfg, hasPassword: Boolean(cfg.pass), pass: '' };
  }
  return cfg;
}

function saveSmtpConfig(input) {
  const prev = getSmtpConfig();
  const next = {
    enabled: Boolean(input.enabled),
    host: String(input.host || '').trim(),
    port: Math.max(1, Math.min(65535, Number(input.port) || 587)),
    secure: Boolean(input.secure),
    user: String(input.user || '').trim(),
    pass: input.pass ? String(input.pass) : prev.pass, // preserve existing password when left blank
    fromName: String(input.fromName || DEFAULT_SMTP.fromName).trim(),
    fromEmail: String(input.fromEmail || '').trim(),
    toEmail: String(input.toEmail || '').trim(),
    adminBaseUrl: String(input.adminBaseUrl || DEFAULT_SMTP.adminBaseUrl).trim().replace(/\/+$/, ''),
    events: { ...DEFAULT_SMTP.events, ...(input.events || {}) }
  };
  setSetting('smtp_config', next);
  return { ...next, hasPassword: Boolean(next.pass), pass: '' };
}

function getEmailTemplates() {
  const saved = getSetting('smtp_templates', {});
  const merged = {};
  for (const [k, def] of Object.entries(DEFAULT_TEMPLATES)) {
    merged[k] = { ...def, ...(saved?.[k] || {}) };
  }
  return merged;
}

function saveEmailTemplates(input) {
  const current = getEmailTemplates();
  const next = {};
  for (const [k, def] of Object.entries(DEFAULT_TEMPLATES)) {
    const src = input?.[k] || current[k] || def;
    next[k] = {
      ...def,
      subject: String(src.subject || def.subject).trim().slice(0, 200),
      heading: String(src.heading || def.heading).trim().slice(0, 140),
      intro: String(src.intro || def.intro).trim().slice(0, 500),
      eyebrow: String(src.eyebrow || def.eyebrow).trim().slice(0, 40),
      ctaLabel: String(src.ctaLabel || def.ctaLabel).trim().slice(0, 60),
      accent: /^#[0-9a-fA-F]{6}$/.test(src.accent || '') ? src.accent : def.accent
    };
  }
  setSetting('smtp_templates', next);
  return next;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function interpolate(str, vars = {}) {
  return String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function renderThemedEmail({ eventKey, vars = {}, rows = [], bodyText = '' }) {
  const templates = getEmailTemplates();
  const tpl = templates[eventKey] || DEFAULT_TEMPLATES.test;
  const cfg = getSmtpConfig();
  const accent = tpl.accent || '#0a3abd';
  const isGold = accent.toLowerCase() === '#d4a843';
  const subject = interpolate(tpl.subject, vars);
  const heading = interpolate(tpl.heading, vars);
  const intro = interpolate(tpl.intro, vars);
  const ctaUrl = `${cfg.adminBaseUrl || 'http://127.0.0.1:3000/admin'}${tpl.ctaPath || '#dashboard'}`;

  const detailRowsHtml = rows
    .filter((r) => r && r.value !== undefined && r.value !== '')
    .map((r) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #22252e;color:#8e93a0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;width:130px;vertical-align:top;">${esc(r.label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #22252e;color:#f5f6f8;font-size:14px;line-height:1.5;vertical-align:top;">${esc(r.value)}</td>
      </tr>`).join('');

  const messageBlock = bodyText
    ? `<div style="margin:18px 0 0;padding:14px 16px;background:#090a0d;border:1px solid #22252e;border-left:2px solid ${esc(accent)};color:#e6e8ee;font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(bodyText)}</div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#000000;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#000000;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#111318;border:1px solid #232630;border-top:3px solid ${esc(accent)};">
          <tr>
            <td style="padding:26px 28px 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${isGold ? '#d4a843' : '#7ea0ff'};">
                    ● &nbsp;${esc(tpl.eyebrow)}
                  </td>
                  <td align="right" style="font-size:12px;color:#787d8a;">
                    Nitesh Yadav · W3share
                  </td>
                </tr>
              </table>
              <h1 style="margin:14px 0 8px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.2;color:#ffffff;">${esc(heading)}</h1>
              <p style="margin:0;color:#a6a9b2;font-size:14px;line-height:1.55;">${esc(intro)}</p>
            </td>
          </tr>
          ${detailRowsHtml ? `
          <tr>
            <td style="padding:0 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0c10;border:1px solid #22252e;border-collapse:collapse;">
                ${detailRowsHtml}
              </table>
            </td>
          </tr>` : ''}
          ${messageBlock ? `<tr><td style="padding:0 28px;">${messageBlock}</td></tr>` : ''}
          <tr>
            <td style="padding:26px 28px 28px;">
              <a href="${esc(ctaUrl)}" style="display:inline-block;padding:12px 22px;background:${esc(accent)};color:${isGold ? '#000000' : '#ffffff'};text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.02em;">
                ${esc(tpl.ctaLabel)} &nbsp;→
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #22252e;background:#0b0c10;color:#737782;font-size:11.5px;line-height:1.5;">
              Automated notification from your W3share Portfolio Admin Panel.<br>
              Manage SMTP &amp; alert templates anytime under <strong>Settings → SMTP &amp; Email</strong>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [heading, intro, ''];
  rows.forEach((r) => { if (r && r.value) textLines.push(`${r.label}: ${r.value}`); });
  if (bodyText) textLines.push('', bodyText);
  textLines.push('', `${tpl.ctaLabel}: ${ctaUrl}`);

  return { subject, html, text: textLines.join('\n') };
}

function createTransport(cfg) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: Number(cfg.port) || 587,
    secure: Boolean(cfg.secure),
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined
  });
}

async function sendAlertEmail({ eventKey, vars = {}, rows = [], bodyText = '', force = false }) {
  const cfg = getSmtpConfig();
  if (!force && (!cfg.enabled || !cfg.events?.[eventKey])) {
    return { skipped: true, reason: 'disabled' };
  }
  if (!cfg.host || !cfg.toEmail) {
    return { skipped: true, reason: 'missing_host_or_recipient' };
  }
  const { subject, html, text } = renderThemedEmail({ eventKey, vars, rows, bodyText });
  const fromAddr = cfg.fromEmail || cfg.user || 'no-reply@developers.w3share.in';
  const transporter = createTransport(cfg);
  const info = await transporter.sendMail({
    from: `"${cfg.fromName || 'W3share Admin'}" <${fromAddr}>`,
    to: cfg.toEmail,
    subject,
    text,
    html
  });
  logAudit({ action: 'email_sent', entityType: 'smtp', summary: `Sent "${eventKey}" alert to ${cfg.toEmail}` });
  return { sent: true, messageId: info.messageId };
}

module.exports = {
  DEFAULT_SMTP,
  DEFAULT_TEMPLATES,
  getSmtpConfig,
  saveSmtpConfig,
  getEmailTemplates,
  saveEmailTemplates,
  renderThemedEmail,
  sendAlertEmail
};
