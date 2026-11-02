# Admin update delivery

Updates use the existing Resend sender and database-backed recipient queue. No schema migration is required.

## Deployment configuration

- Set RESEND_API_KEY and RESEND_FROM_EMAIL to a sender on a verified Resend domain, not resend.dev. Check SPF/DKIM and provider quotas in Resend. REPLY_TO is optional.
- The admin UI reports configuration problems, per-recipient failures, and provider-accepted emails. Accepted is not inbox delivery; bounce/delivery/open tracking is not implemented here. Inspect those events in Resend.
- Waitlist estimates and dispatch both use newsletterOptIn=true in the configured DATABASE_URL database. Database errors must not be presented as zero recipients. Data in a separate legacy Supabase database is not automatically imported.

## Scheduling with the existing QStash service

The app already uses QStash for document jobs. Scheduled updates now publish a one-off delayed job to `https://YOUR_DOMAIN/api/qstash/admin-messages`; unfinished batches publish their next job automatically. No recurring QStash schedule is needed. Configure QSTASH_TOKEN, QSTASH_CURRENT_SIGNING_KEY, QSTASH_NEXT_SIGNING_KEY, and a public HTTPS APP_BASE_URL (or NEXT_PUBLIC_APP_URL) on the deployment. The route verifies the QStash signature and validates the message ID. Do not expose tokens or signing keys in browser code.

The checked-in Vercel fallback remains daily at 08:00 UTC (09:00 Lagos), compatible with Hobby. A trusted scheduler can call `/api/cron/admin-messages` with `Authorization: Bearer <CRON_SECRET>` if needed. No production messages or schedules were created during implementation. QStash plan quotas and maximum delay apply (the free plan supports delays up to seven days). If publishing fails, the report displays a warning and the database job remains available to the daily cron or manual batch action.

Scheduling means eligible on or after the chosen time; batches, provider limits and scheduler delay affect completion. The composer converts browser-local datetime to UTC before submission. Send-now starts one bounded batch after the response without waiting for cron; QStash continues any remaining recipients. If QStash is unavailable, use the manual next-batch action or daily fallback. Existing scheduled rows created before this deployment still use the daily fallback unless separately rescheduled.

The detail page polls every five seconds while queued/sending and every 30 seconds while scheduled, only while visible. It stops polling at a terminal status. Recipient timestamps provide live channel counts between batches. The composer supports Markdown formatting and a preview; raw HTML is disabled and rendered email HTML is sanitized. Markdown dependency packages already present transitively are now declared directly for the server renderer.

## Recovery and limits

Workers atomically claim a message, process a bounded batch and requeue unfinished work. A worker interrupted while SENDING becomes recoverable after 15 minutes. Successful channel timestamps are saved independently; failed channels can be retried without replaying recorded successes. In-app notification lookup also avoids replay after an interrupted timestamp update. Bulk email is paced, but concurrent jobs share the provider account quota and may still encounter rate limits. These appear as retryable recipient errors.

Resend idempotency keys protect retries for 24 hours only. Before retrying ambiguous interrupted deliveries older than 24 hours, verify provider logs to avoid duplicates. This is not an exactly-once guarantee across indefinite outages. Retry actions do not resend previously accepted emails. Cancel only stops idle/remaining work, never recalls delivered emails. Duplicating always creates an unsent draft. Actions require an admin and mutations are audited.

References: https://resend.com/docs/dashboard/emails/idempotency-keys, https://vercel.com/docs/cron-jobs/usage-and-pricing, https://upstash.com/docs/qstash/features/delay
