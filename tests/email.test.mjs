import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

function load(file, dependencies = {}) {
  const source = fs.readFileSync(new URL(`../lib/email/${file}`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const compiledModule = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(name => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  }, compiledModule, compiledModule.exports);
  return compiledModule.exports;
}

const template = load('email-template.ts');
const markdown = load('admin-message-markdown.ts', {
  'unified': await import('unified'),
  'remark-parse': await import('remark-parse'),
  'remark-gfm': await import('remark-gfm'),
  'remark-rehype': await import('remark-rehype'),
  'rehype-sanitize': await import('rehype-sanitize'),
  'hast-util-to-html': await import('hast-util-to-html'),
});
const input = {
  recipientEmail: 'student@example.test', recipientName: 'Ada <Student>',
  planName: 'Plus', overdueSince: new Date('2026-09-20T12:00:00Z'),
  amountCents: 250000, currency: 'NGN', currentPeriodEnd: new Date('2026-10-20T12:00:00Z'),
  submissionTitle: 'Calculus <script>alert(1)</script>', courseCode: 'MTH101', category: 'Notes',
  resourceTitle: 'Calculus <script>alert(1)</script>', reason: '<img src=x onerror=alert(1)>',
  resolutionNote: '<script>alert(1)</script>', email: 'student@example.test',
  universityName: 'University', department: 'Mathematics',
  title: 'Your Studora update', body: 'Hello <script>alert(1)</script>', type: 'GENERAL',
};

async function render(file, name, extra = {}) {
  let message;
  const sender = load(file, { './admin-message-markdown': markdown, './email-template': {
    ...template,
    assertResendRecipientAllowed: () => {},
    sendResendEmail: async value => { message = value; },
  } });
  await sender[name]({ ...input, ...extra });
  assert.ok(message, 'Sender must produce a message');
  return message;
}

const variants = [
  ['waitlist', 'send-waitlist-confirmation.ts', 'sendWaitlistConfirmationEmail', {}, false],
  ['payment', 'send-subscription-payment-email.ts', 'sendSubscriptionPaymentEmail', {}, true],
  ['renewal', 'send-subscription-overdue-email.ts', 'sendSubscriptionOverdueEmail', { stage: 'initial' }, false],
  ['reminder', 'send-subscription-overdue-email.ts', 'sendSubscriptionOverdueEmail', { stage: 'reminder' }, false],
  ['ended', 'send-subscription-overdue-email.ts', 'sendSubscriptionOverdueEmail', { stage: 'expired' }, false],
  ['received', 'send-resource-submission-received-email.ts', 'sendResourceSubmissionReceivedEmail', {}, true],
  ['approved', 'send-submission-review-email.ts', 'sendSubmissionApprovedEmail', {}, false],
  ['not-approved', 'send-submission-review-email.ts', 'sendSubmissionRejectedEmail', {}, false],
  ['verified', 'send-student-verification-email.ts', 'sendStudentVerificationApprovedEmail', {}, false],
  ['resolved', 'send-resource-report-status-email.ts', 'sendResourceReportStatusEmail', { status: 'resolved' }, false],
  ['closed', 'send-resource-report-status-email.ts', 'sendResourceReportStatusEmail', { status: 'dismissed' }, false],
  ['announcement', 'send-admin-message-email.ts', 'sendAdminMessageEmail', { actionUrl: '/student/home' }, false],
  ['suspended', 'send-account-moderation-email.ts', 'sendAccountModerationEmail', { kind: 'suspended' }, false],
  ['deactivated', 'send-account-moderation-email.ts', 'sendAccountModerationEmail', { kind: 'deactivated' }, false],
  ['verification-removed', 'send-account-moderation-email.ts', 'sendAccountModerationEmail', { kind: 'verification-revoked' }, false],
];

for (const [label, file, name, extra, hasTable] of variants) {
  test(`${label}: renders escaped content and the appropriate layout`, async () => {
    const { html, subject, to } = await render(file, name, extra);
    assert.equal(to, input.recipientEmail);
    assert.ok(subject.length > 0);
    assert.match(html, /<!DOCTYPE html>/);
    assert.match(html, /name="color-scheme" content="light dark"/);
    assert.match(html, /@media \(prefers-color-scheme: dark\)/);
    assert.doesNotMatch(html, /prefers-color-scheme: light/);
    assert.doesNotMatch(html, /<script>|<img src=x/);
    assert.doesNotMatch(html, /grace period|Paystack|premium access attached|moderation team|An admin/i);
    assert.equal(html.includes('class="studora-table"'), hasTable);
    assert.match(html, /<table role="presentation"/);
    assert.doesNotMatch(html, /<svg|linearGradient/);
    assert.match(html, /class="studora-email-shell"[^>]*background:#ffffff/);
    assert.doesNotMatch(html, /href="[^"]*\/student\/resources"/);
  });
}

test('renewal actions match the subscription stage', async () => {
  for (const stage of ['initial', 'reminder', 'expired']) {
    const { html } = await render('send-subscription-overdue-email.ts', 'sendSubscriptionOverdueEmail', { stage });
    if (stage === 'expired') {
      assert.match(html, /\/student\/settings\/subscription/);
      assert.match(html, /View plans<!--\[if mso\]/);
      assert.doesNotMatch(html, /Renewal date:/);
    } else {
      assert.match(html, /\/student\/settings\/billing/);
      assert.match(html, /Complete renewal<!--\[if mso\]/);
    }
  }
});

test('admin email Markdown renders formatting and removes unsafe HTML and links', async () => {
  const { html } = await render('send-admin-message-email.ts', 'sendAdminMessageEmail', {
    body: '## News\n\n**Welcome** to [Studora](https://studora.com.ng).\n\n- First\n- Second\n\n<script>alert(1)</script>\n\n[bad](javascript:alert%281%29)',
  });
  assert.match(html, /<h2>News<\/h2>/);
  assert.match(html, /<strong>Welcome<\/strong>/);
  assert.match(html, /<li>First<\/li>/);
  assert.doesNotMatch(html, /<script>|href="javascript:/);
});

test('optional notes and announcement actions are omitted when absent', async () => {
  const report = await render('send-resource-report-status-email.ts', 'sendResourceReportStatusEmail', {
    status: 'resolved', resolutionNote: ' ',
  });
  assert.doesNotMatch(report.html, /<strong>Review note<\/strong>/);
  const announcement = await render('send-admin-message-email.ts', 'sendAdminMessageEmail');
  assert.doesNotMatch(announcement.html, /<a class="studora-email-cta"/);
});

test('rejection explains missing review reasons without exposing an internal placeholder', async () => {
  const { html } = await render('send-submission-review-email.ts', 'sendSubmissionRejectedEmail', { reason: '' });
  assert.match(html, /We couldn&#39;t verify/);
  assert.doesNotMatch(html, /No reason provided/);
});

test('admin emails use the marketing layout while receipts remain transactional', async () => {
  const marketing = await render('send-admin-message-email.ts', 'sendAdminMessageEmail');
  const receipt = await render('send-subscription-payment-email.ts', 'sendSubscriptionPaymentEmail');
  assert.match(marketing.html, /data-email-variant="marketing"/);
  assert.doesNotMatch(marketing.html, /class="studora-email-heading studora-email-heading-marketing"/);
  assert.match(receipt.html, /data-email-variant="transactional"/);
  assert.doesNotMatch(receipt.html, /class="studora-email-heading studora-email-heading-marketing"/);
});

test('admin subject is not repeated as an automatic body heading or preview text', async () => {
  const { html, subject } = await render('send-admin-message-email.ts', 'sendAdminMessageEmail', {
    title: 'Launch news', body: '# Your first look\n\nStudora is ready.',
  });
  assert.equal(subject, 'Launch news');
  assert.equal(html.split('Launch news').length - 1, 1, 'Title remains only in document metadata');
  assert.match(html, /<h1>Your first look<\/h1>/);
  assert.doesNotMatch(html, /<td class="studora-email-hero/);
});

test('both layouts escape content and retain optional sections and email-client fallbacks', () => {
  for (const variant of ['marketing', 'transactional']) {
    const html = template.renderStudoraEmail({
      variant, headline: '<unsafe>', body: '<p>Message</p>', intro: 'Hello & welcome',
      eyebrow: '<Updates>', footerNote: 'A <note>',
      cta: { href: 'https://example.com/?a=1&b=2', label: 'Open <Studora>' },
    });
    assert.match(html, /&lt;unsafe&gt;/);
    assert.match(html, /Hello &amp; welcome/);
    assert.match(html, /A &lt;note&gt;/);
    assert.match(html, /Open &lt;Studora&gt;/);
    assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
    assert.match(html, /mso-padding-alt/);
    assert.match(html, /max-width:620px/);
    assert.match(html, /\[data-ogsc\]/);
    const minimal = template.renderStudoraEmail({ variant, headline: 'Update', body: '<p>Message</p>' });
    assert.doesNotMatch(minimal, /class="studora-email-eyebrow"|class="studora-email-note"|class="studora-email-cta"/);
  }
});
