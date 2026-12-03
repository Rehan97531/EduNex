# EduNex account email

EduNex uses the same server-side delivery for instructor and student email verification and password resets. Existing demo checkout and workspace rules still apply after verification.

## Demo and real inboxes

With non-production DEMO_MODE enabled, addresses ending in .test get an on-screen link and send no SMTP email. Use a unique address such as new-student@edunex.test. Other addresses require SMTP. Real account links are delivered to the mailbox and never returned to the browser. Production disables demo links.

## SMTP setup

Set these variables in the EduNex server environment or its ignored local .env file, then restart:

- SMTP_URL: A provider connection URL, such as smtps://encoded-user:encoded-password@smtp.example.com:465 or smtp://encoded-user:encoded-password@smtp.example.com:587. Percent-encode special characters within credentials. External SMTP uses TLS or STARTTLS.
- MAIL_FROM: A sender address or sender identity the provider has verified.
- SMTP_TEST_TO: A test inbox you control. The Admin Platform Settings send button can send only to this address.
- APP_URL: The browser address for EduNex, using its public HTTPS origin when users will open messages from another device. A localhost link can only be opened on the same computer as EduNex.

Never commit SMTP credentials. Use the SMTP provider dashboard to check rejects, sender verification and mailbox delivery. The Admin confirmation indicates SMTP acceptance, which can precede inbox delivery.

## Test the workflows

1. Use Admin > Platform settings > Send test email. Confirm delivery in the configured test inbox.
2. Register a new student using an inbox you control. Open the verification email, confirm, and sign in.
3. Start instructor signup from Pricing. Open the verification email and continue to the selected plan. In local demo mode, the original signup browser can continue directly after verification.
4. Use Forgot password for each account and open the reset email. Links expire after 30 minutes and can only be used once.
5. To test the demo in parallel, register with a fresh .test email and use the verification or reset link on screen.

The automated tests send messages through Nodemailer to a local SMTP receiver. They verify receipt, usable links, reset, instructor onboarding, demo isolation, failed-delivery recovery and the Admin test inbox restriction.
