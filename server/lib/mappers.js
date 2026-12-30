'use strict';

const { safeJsonParse } = require('../db');

const DEFAULT_PIPELINE_STAGES = [
  { key: 'lead', label: 'Lead', color: '#6b7280' },
  { key: 'contacted', label: 'Contacted', color: '#3b82f6' },
  { key: 'discovery', label: 'Discovery', color: '#6366f1' },
  { key: 'proposal', label: 'Proposal Sent', color: '#8b5cf6' },
  { key: 'active', label: 'Active Build', color: '#0a3abd' },
  { key: 'review', label: 'Client Review', color: '#d4a843' },
  { key: 'delivered', label: 'Delivered', color: '#10b981' },
  { key: 'on_hold', label: 'On Hold', color: '#9ca3af' },
  { key: 'lost', label: 'Closed / Lost', color: '#ef4444' }
];

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function isSafeUrl(url) {
  if (!url) return true;
  const s = String(url).trim();
  if (s.startsWith('#/') || s.startsWith('./') || s.startsWith('/')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:' || u.protocol === 'tel:';
  } catch {
    return false;
  }
}

function mapProjectRow(row, { forPublic = false } = {}) {
  const obj = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category || '',
    industry: row.industry || '',
    subtitle: row.subtitle || '',
    year: row.year || '',
    client: row.client || '',
    role: row.role || '',
    status: row.status || 'Delivered',
    duration: row.duration || '',
    isPublicLive: Boolean(row.is_public_live),
    liveUrl: row.live_url || '',
    liveLabel: row.live_label || '',
    secondaryLiveUrl: row.secondary_live_url || '',
    secondaryLiveLabel: row.secondary_live_label || '',
    galleryLayout: row.gallery_layout || 'web',
    logo: row.logo || '',
    logoAlt: row.logo_alt || '',
    logoName: row.logo_name || '',
    logoStyle: row.logo_style || 'app-icon',
    image: row.image || '',
    gallery: safeJsonParse(row.gallery_json, []),
    summary: row.summary || '',
    challenge: row.challenge || '',
    approach: row.approach || '',
    highlights: safeJsonParse(row.highlights_json, []),
    results: safeJsonParse(row.results_json, []),
    stack: safeJsonParse(row.stack_json, [])
  };
  if (!forPublic) {
    obj.sortOrder = row.sort_order;
    obj.isPublished = Boolean(row.is_published);
    obj.createdAt = row.created_at;
    obj.updatedAt = row.updated_at;
  } else {
    delete obj.id;
    if (!obj.logo) delete obj.logo;
    if (!obj.logoAlt) delete obj.logoAlt;
    if (!obj.logoName) delete obj.logoName;
    if (!obj.liveUrl) delete obj.liveUrl;
    if (!obj.liveLabel) delete obj.liveLabel;
    if (!obj.secondaryLiveUrl) delete obj.secondaryLiveUrl;
    if (!obj.secondaryLiveLabel) delete obj.secondaryLiveLabel;
    if (!obj.duration) delete obj.duration;
  }
  return obj;
}

function mapTestimonialRow(row, { forPublic = false } = {}) {
  const obj = {
    id: forPublic ? row.uid : row.id,
    uid: row.uid,
    category: row.category || 'Web & SaaS',
    quote: row.quote || '',
    name: row.name || '',
    role: row.role || '',
    website: row.website || '',
    websiteLabel: row.website_label || '',
    caseStudyUrl: row.case_study_url || '',
    caseStudyLabel: row.case_study_label || '',
    avatar: row.avatar || '',
    rating: Number(row.rating) || 5
  };
  if (!forPublic) {
    obj.clientCode = row.client_code || '';
    obj.source = row.source || 'admin';
    obj.approvalStatus = row.approval_status || 'approved';
    obj.sortOrder = row.sort_order;
    obj.createdAt = row.created_at;
    obj.updatedAt = row.updated_at;
  } else {
    delete obj.uid;
    if (!obj.website) delete obj.website;
    if (!obj.websiteLabel) delete obj.websiteLabel;
    if (!obj.caseStudyUrl) delete obj.caseStudyUrl;
    if (!obj.caseStudyLabel) delete obj.caseStudyLabel;
  }
  return obj;
}

function mapServiceRow(row, { forPublic = false } = {}) {
  const obj = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortTitle: row.short_title || row.title,
    icon: row.icon || '',
    heroImage: row.hero_image || '',
    summary: row.summary || '',
    overviewTitle: row.overview_title || '',
    description: row.description || '',
    startingPrice: Number(row.starting_price) || 0,
    turnaround: row.turnaround || '',
    deliverables: safeJsonParse(row.deliverables_json, []),
    process: safeJsonParse(row.process_json, []),
    packages: safeJsonParse(row.packages_json, []),
    faqs: safeJsonParse(row.faqs_json, []),
    relatedProjects: safeJsonParse(row.related_projects_json, [])
  };
  if (!forPublic) {
    obj.sortOrder = row.sort_order;
    obj.isPublished = Boolean(row.is_published);
    obj.createdAt = row.created_at;
    obj.updatedAt = row.updated_at;
  } else {
    delete obj.id;
  }
  return obj;
}

function mapSubmissionRow(row) {
  return {
    id: row.id,
    source: row.source,
    status: row.status,
    name: row.name || '',
    email: row.email || '',
    phone: row.phone || '',
    company: row.company || '',
    need: row.need || '',
    budget: row.budget || '',
    timeline: row.timeline || '',
    preferredDate: row.preferred_date || '',
    preferredTime: row.preferred_time || '',
    timezone: row.timezone || 'IST (UTC+05:30)',
    pageUrl: row.page_url || '',
    message: row.message || '',
    payload: safeJsonParse(row.payload_json, {}),
    internalNotes: row.internal_notes || '',
    convertedClientId: row.converted_client_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapClientRow(row) {
  return {
    id: row.id,
    name: row.name || '',
    company: row.company || '',
    companyId: row.company_id || null,
    email: row.email || '',
    phone: row.phone || '',
    country: row.country || '',
    source: row.source || 'manual',
    stage: row.stage || 'lead',
    priority: row.priority || 'medium',
    projectTitle: row.project_title || '',
    estimatedValue: Number(row.estimated_value) || 0,
    currency: row.currency || 'INR',
    nextFollowupAt: row.next_followup_at || '',
    tags: safeJsonParse(row.tags_json, []),
    linkedProjectSlug: row.linked_project_slug || '',
    linkedSubmissionId: row.linked_submission_id || null,
    reviewCode: row.review_code || '',
    avatar: row.avatar || '',
    notes: row.notes || '',
    sortOrder: row.sort_order || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTeamRow(row) {
  return {
    name: row.name,
    role: row.role || '',
    bio: row.bio || '',
    image: row.image || '',
    imagePos: row.image_pos || 'center top',
    skills: safeJsonParse(row.skills_json, []),
    featured: Boolean(row.featured),
    socials: safeJsonParse(row.socials_json, [])
  };
}

module.exports = {
  DEFAULT_PIPELINE_STAGES,
  slugify,
  isSafeUrl,
  mapProjectRow,
  mapTestimonialRow,
  mapServiceRow,
  mapSubmissionRow,
  mapClientRow,
  mapTeamRow
};
