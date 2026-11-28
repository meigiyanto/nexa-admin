# Email configuration

Nexa Admin uses Laravel's mailer for password reset links and email address
verification. Configure a real mail transport before enabling these flows in
a production environment.

## Local development

The default `MAIL_MAILER=log` writes outgoing email content to the Laravel log
instead of delivering it. This is useful for local development:

```bash
tail -f storage/logs/laravel.log
```

Use `MAIL_MAILER=array` only in automated tests; it does not deliver email.

## SMTP configuration

Set these values in the server-side `.env` file using credentials supplied by
your email provider:

- `MAIL_MAILER=smtp`
- `MAIL_SCHEME`: transport scheme required by the provider
- `MAIL_HOST` and `MAIL_PORT`
- `MAIL_USERNAME` and `MAIL_PASSWORD`
- `MAIL_FROM_ADDRESS`: verified sender address
- `MAIL_FROM_NAME`: sender display name

Do not commit credentials or expose them through variables prefixed with
`VITE_`. Use the provider's recommended SMTP host, port, and encryption
settings. Verify the sender domain and publish any SPF, DKIM, and DMARC records
required by the provider.

After changing production environment values, clear or rebuild cached config:

```bash
php artisan config:clear
php artisan config:cache
```

## Verify delivery

1. Sign in with an unverified account and request a verification email from
   Profile Settings.
2. Change the account email address and confirm that the new address receives
   a verification link.
3. Request a password reset and confirm that the message reaches the account
   inbox.
4. Check the application log and the provider's delivery/event dashboard if
   delivery fails.

The verification URL is signed and expires according to Laravel's
verification notification configuration. A user must be signed in to the same
account when opening the link.

## Queue behavior

The current verification and password-reset notifications are sent using the
configured mailer during the request. The system activity notification is
also persisted and broadcast synchronously. A queue worker is still required
for jobs that are explicitly queued; if mail or notifications are later changed
to implement `ShouldQueue`, keep a supervised queue worker running and monitor
failed jobs with `php artisan queue:failed`.
