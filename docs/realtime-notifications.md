# Realtime notifications

Nexa Admin persists system notifications in the database and broadcasts them
to each recipient's private `App.Models.User.{id}` channel. The database is
the source of truth; Reverb provides immediate delivery while a user is online.

## Install Reverb

The repository already includes Laravel Echo and Pusher JS in its frontend
dependencies. Install the Laravel server package and publish its configuration:

```bash
composer require laravel/reverb
php artisan reverb:install
```

Keep `REVERB_APP_SECRET` private. The browser only receives the app key.
The private channel authorization is defined in `routes/channels.php` and
allows a user to subscribe only to their own channel.

## Environment

Configure the server-side values in `.env`:

- `BROADCAST_CONNECTION=reverb`
- `REVERB_APP_ID`, `REVERB_APP_KEY`, and `REVERB_APP_SECRET`
- `REVERB_SERVER_HOST` and `REVERB_SERVER_PORT` for the Reverb listener
- `REVERB_HOST`, `REVERB_PORT`, and `REVERB_SCHEME` for the application
  server to publish events to Reverb

Configure the Vite values before building frontend assets:

- `VITE_REVERB_APP_KEY`: same value as `REVERB_APP_KEY`
- `VITE_REVERB_HOST`: public hostname reached by browsers
- `VITE_REVERB_PORT` and `VITE_REVERB_WSS_PORT`: public WS/WSS ports
- `VITE_REVERB_SCHEME`: `http` locally or `https` in production
- `VITE_API_URL`: leave empty for a same-origin deployment; otherwise use
  the full origin of the API

Do not expose `REVERB_APP_SECRET` or any mail credentials through `VITE_*`
variables. Vite variables are embedded in browser assets.

## Run locally

Use separate terminal sessions:

```bash
php artisan serve --host=127.0.0.1
npm run dev
php artisan reverb:start
php artisan queue:work
```

The queue worker is needed for queued jobs and notifications if they are later
changed to implement `ShouldQueue`. The current system activity notification
writes to the database and broadcasts synchronously.

## Production

Run Reverb and the queue worker under a process supervisor. Terminate public
WebSocket traffic with TLS and use WSS. Configure the reverse proxy to forward
the WebSocket upgrade headers to the Reverb listener. Restrict allowed origins
in the generated `config/reverb.php`, then rebuild frontend assets after
changing any `VITE_*` values:

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
npm ci
npm run build
```

If the API and frontend use different origins, configure session cookies,
CORS, CSRF trusted origins, and credentials consistently as well.

## Recovery after disconnect

When a browser reconnects or opens the notification panel, the frontend
refreshes the unread count and retrieves persisted notifications from
`GET /api/notifications`. Realtime delivery does not replace notification
history.
