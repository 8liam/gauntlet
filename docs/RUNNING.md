# Run Gauntlet

## Build and preview locally

Install dependencies and build the static site:

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Vite preview listens on port 4173 by default. Open `http://127.0.0.1:4173` for local-only use.

## Serve over the tailnet with HTTPS

Production CSP includes `upgrade-insecure-requests`. A page opened over plain HTTP can have its local assets upgraded and fail to load. Use `scripts/serve-tailnet.sh` to build, start `vite preview` on loopback, and publish it over HTTPS with Tailscale Serve.

```sh
scripts/serve-tailnet.sh start
```

The script prints the HTTPS URL last. Give that URL to the browser agent, for example: `Go to <url> and complete the gauntlet`. Stop the preview and Tailscale Serve with:

```sh
scripts/serve-tailnet.sh stop
```

The script supports one managed instance per checkout and stores its PID and selected ports under `.gauntlet-tailnet/`.

## Export and submit a run

Complete the run and download the event log JSON from the report page. Copy the share link and keep the portion from `#/r/` onward. Create `leaderboard/entries/<id>.json`; optionally save the log to `leaderboard/logs/<id>.events.json` and set `eventLog` to that path. Use the entry fields and validation rules in [leaderboard/README.md](../leaderboard/README.md), then run `npm run build` and submit the entry in a pull request.

## CSP console check

Build, run `npx vite preview --host 127.0.0.1`, open the page and confirm the served `Content-Security-Policy` header includes `require-trusted-types-for 'script'`. Register a `securitypolicyviolation` listener, then re-import the entry script with a query string so its modules run again. The list stays empty. The zod bootstrap (`src/lib/zod-config`) is what keeps it empty, and a test loads the schema modules in a fresh process to count `Function` constructions.
