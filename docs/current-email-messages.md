# Shared footer

**Footer line**

Studora · Learn, organise, and get more from your academic life.

**Links**

Help Centre · Privacy · Terms

---

# Waitlist confirmation

**Subject:** You’re on the Studora waitlist

**Eyebrow:** Welcome to Studora

**Headline:** You’re on the list.

**Intro:** Thanks for joining Studora.

**Body:**

Hello,

We’ve received your waitlist registration. We’ll keep you updated as Studora gets closer to launch and let you know when access becomes available to you.

We’re building Studora to make finding resources, studying, and getting academic help simpler — all in one place.

**Details:**

Email: `{email}`
University: `{universityName}`
Department: `{department}`

**Footer note:**

No action is needed. We'll email you when access becomes available.

---

# Subscription payment successful

**Subject:** Your `{planName}` subscription is active

**Eyebrow:** Subscription confirmed

**Headline:** Welcome to `{planName}`.

**Intro:** Your subscription is active and your new features are ready to use.

**Body:**

Hello `{recipientName || "there"}`,

Your payment was successful and your Studora account has been upgraded to `{planName}`.

You now have access to all features included with your plan.

**Billing details:**

Plan: `{planName}`
Amount: `{amount}`
Billing: Monthly
Next billing date: `{renewalDate}`

**CTA:** Manage subscription

**Footer note:**

You can manage your plan, review billing information, and view your subscription status at any time from Settings.

---

# Subscription payment unsuccessful — first notice

**Subject:** We couldn’t renew your Studora subscription

**Eyebrow:** Billing update

**Headline:** Complete your renewal to keep using `{planName}`

**Body:**

Hello `{recipientName || "there"}`,

We weren’t able to complete the renewal payment for your `{planName}` subscription.

To continue using the features included with your plan, open Billing and complete your renewal.

**Details:**

Plan: `{planName}`
Payment status: Unsuccessful
Renewal date: `{overdueSince}`

**CTA:** Complete renewal

**Footer note:**

If you’ve already completed your payment, you can disregard this message.

---

# Subscription payment unsuccessful — reminder

**Subject:** Reminder: renew your `{planName}` subscription

**Eyebrow:** Billing reminder

**Headline:** Renew your subscription to keep using `{planName}`

**Body:**

Hello `{recipientName || "there"}`,

Your `{planName}` subscription has not yet been renewed.

If you’d like to continue with your current plan, open Billing to complete your payment and keep access to its included features.

**CTA:** Complete renewal

**Footer note:**

If you’ve already renewed your subscription, no further action is needed.

---

# Subscription ended / account returned to Free

**Subject:** Your Studora subscription has ended

**Eyebrow:** Subscription update

**Headline:** Your account is now on Studora Free.

**Body:**

Hello `{recipientName || "there"}`,

Your `{planName}` subscription wasn’t renewed, so your account has returned to Studora Free.

Your account and existing content remain available. Features included with `{planName}` will become available again whenever you resubscribe.

**CTA:** View plans

**Footer note:**

You can choose a paid plan again at any time from Billing.

---

# Resource submission received

**Subject:** We received your resource submission

**Eyebrow:** Submission received

**Headline:** Thanks for contributing to Studora.

**Body:**

Hello `{recipientName}`,

We’ve received **{submissionTitle}** and it’s now awaiting review.

We review submitted resources before making them available to other students to help keep the Studora library useful and reliable.

**Resource details:**

Resource: `{submissionTitle}`
Course: `{courseCode || "Not specified"}`
Category: `{category}`

**Footer note:**

We’ll email you again when the review is complete.

---

# Resource submission approved

**Subject:** Your resource is now approved

**Eyebrow:** Submission approved

**Headline:** Your contribution has been approved.

**Body:**

Hello `{recipientName}`,

Good news — **{submissionTitle}** has been reviewed and approved for Studora.

Thank you for contributing something that can help other students learn.

**CTA:** View your uploads

**Destination:** `/student/profile?tab=uploads`

**Footer note:**

Your approved resource can now be made available in the Studora resource library.

---

# Resource submission not approved

**Subject:** An update on your resource submission

**Eyebrow:** Submission update

**Headline:** Your resource needs an update.

**Body:**

Hello `{recipientName}`,

We reviewed **{submissionTitle}**, but we’re unable to approve it in its current form.

**Reason**

`{reason || "We couldn't verify that this resource meets our current submission requirements."}`

You can make the necessary changes and submit the resource again for review.

**CTA:** Open Studora

**Destination:** `/student/home`

---

# Student verification approved

**Subject:** Your Studora profile is verified

**Eyebrow:** Verification complete

**Headline:** You’re verified.

**Body:**

Hello `{recipientName}`,

Your student information has been successfully verified.

Your profile now has verified status, so other students can recognise you as a verified member of the Studora community.

**CTA:** View profile

---

# Resource report resolved

**Subject:** An update on your resource report

**Eyebrow:** Report update

**Headline:** We’ve reviewed your report.

**Body:**

Hello `{recipientName}`,

Thanks for reporting **{resourceTitle}**.

We’ve completed our review and taken the appropriate action based on our resource guidelines.

**Review note**

`{resolutionNote}`

Reports like yours help us maintain the quality and reliability of resources available on Studora.

**Footer note:**

If you believe something still needs our attention, you can contact Studora Support.

---

# Resource report closed

**Subject:** An update on your resource report

**Eyebrow:** Report update

**Headline:** We’ve completed our review.

**Body:**

Hello `{recipientName}`,

We’ve reviewed your report concerning **{resourceTitle}** and have now closed the report.

**Review note**

`{resolutionNote}`

Thank you for taking the time to bring it to our attention.

**Footer note:**

If you have additional information that may affect our review, contact Studora Support.

---

# Admin message / broadcast

**Subject:** `{title}`

**Eyebrow:** `{type}`

**Headline:** `{title}`

**Body:**

Hello `{recipientName || "there"}`,

`{body}`

**CTA, when applicable:** View in Studora

---

# Account suspended

**Subject:** Your Studora account has been suspended

**Eyebrow:** Account notice

**Headline:** Your account has been suspended.

**Body:**

Hello `{recipientName}`,

We’ve suspended access to your Studora account following a review under our platform guidelines.

**Reason**

`{reason}`

While your account is suspended, some or all Studora features may be unavailable.

**CTA:** Review guidelines

**Footer note:**

If you believe this decision was made in error, contact Studora Support for assistance.

---

# Account deactivated

**Subject:** Your Studora account has been deactivated

**Eyebrow:** Account notice

**Headline:** Your account has been deactivated.

**Body:**

Hello `{recipientName}`,

Your Studora account has been deactivated following a review under our platform guidelines.

**Reason**

`{reason}`

Access to the account and its associated features is no longer available.

**CTA:** Review guidelines

**Footer note:**

If you believe this decision was made in error or need more information, contact Studora Support.

---

# Verification revoked

**Subject:** Your Studora verification status has changed

**Eyebrow:** Verification update

**Headline:** Your verification has been removed.

**Body:**

Hello `{recipientName}`,

Your Studora verification status has been removed following a review of your account.

**Reason**

`{reason}`

This change removes the verified indicator from your profile but does not, by itself, prevent you from using your Studora account.

**CTA:** Review verification guidelines

**Footer note:**

If you believe this decision was made in error, contact Studora Support.
