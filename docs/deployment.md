# Render deployment runbook

Public application: [Play Portal marketplace](https://eneba-marketplace-rw13.onrender.com).

## 1. Verify locally and review publication

The repository provides the production Dockerfile, same-origin routing, startup
initialization, and the required **Deployment CI** job. From the repository root,
run `node scripts/test-production.mjs` with Docker and Node 24. Keep port 5191 free.
The script uses a disposable PostgreSQL instance and generated test credentials.
The existing development, PostgreSQL regression, and browser Compose stacks
continue to use their own settings.

Review the original assignment and the publication audit before changing
visibility. The assignment lists a GitHub project link, a public free-tier app URL,
and complete AI conversation history. It specifies public access for the app and
leaves repository visibility unspecified. Verify evaluator access, inspect remote
PRs, releases, Actions logs and artifacts in GitHub, and decide whether the commit
author email is suitable for public history. Review the complete conversation
export separately and share it through the assignment's submission channel.
Keep deployment credentials and reviewer passwords out of that export.

## 2. Configure GitHub

These settings require the repository owner.

1. In **Settings → Actions → General**, use read-only workflow permissions and
   retain the approval controls for fork contributors. The workflow needs no
   production credentials.
2. Change visibility in **Settings → General → Danger Zone** only after
   publication approval. Confirm that evaluators can open the repository.
3. In **Settings → Branches** or **Rulesets**, protect `main`. Require pull
   requests and the GitHub Actions check named **Deployment CI**. Require
   branches to be up to date, apply the rule to administrators, and disable
   bypass, force pushes, and branch deletion. GitHub requires a recent run
   before its check can be selected. Enable secret scanning and push protection
   where available and review any alerts.
4. Confirm a green **Deployment CI** run on the exact `main` SHA you intend to
   deploy. Keep CI running on documentation-only commits as well. Render
   accepts skipped and neutral conclusions, so the workflow puts every
   mandatory check in one unconditional job. Avoid skip directives and
   additional checks that could be the only checks present on a `main` SHA.
   The GitHub workflow publishes no image and calls no Render deploy hook.

[GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Render CI gate](https://render.com/docs/deploys#integrating-with-ci)

## 3. Create Render PostgreSQL

1. In the Render Hobby workspace, select **New → Postgres**, choose **Free**,
   and select PostgreSQL 17 if offered. Record the region and the expiration
   date. Free PostgreSQL expires after 30 days, has 1 GB of storage, and has no
   managed backups. Time creation for the evaluation window.
2. In **Info → Networking**, remove public IP allowlist entries. The web service
   will use the internal URL in the same workspace and region. Record the
   database name and login role separately for the startup identity check.

[Render free tier](https://render.com/docs/free) · [PostgreSQL connectivity](https://render.com/docs/postgresql-creating-connecting)

## 4. Create the Render web service

1. Select **New → Web Service** and connect through the GitHub integration.
   Grant the integration access to this repository. Choose branch `main`,
   runtime **Docker**, instance **Free**, and the database region. Leave the
   root directory at repository root and use `Dockerfile.production` with
   Docker build context `.`. Leave Docker Command and pre-deploy settings
   blank so the image runs its startup command. Set **Health Check Path** to
   `/up`.
2. Enter the environment settings below directly in Render. Choose the web
   service name first and use its final canonical `onrender.com` hostname.
   Verify the service URL assigned by Render before testing login.
3. Select **After CI Checks Pass** if offered during creation. Otherwise set
   it immediately in **Service → Settings → Auto-Deploy**. Start creation
   only after verifying the intended `main` SHA is green. Initial creation,
   manual deploys, environment changes that trigger a deploy, and rollbacks
   need a separate SHA check in the dashboard. Use the connected Git provider
   rather than the public Git URL option to enable automatic deployments.

| Setting | Value and purpose |
| --- | --- |
| `APP_URL` | `https://<service>.onrender.com` with no trailing slash. The image uses this authority to validate incoming requests. |
| `APP_KEY` | Generate a Laravel key locally with `php artisan key:generate --show` from `backend/`. Enter it directly in Render and keep the same key across deploys. |
| `DB_URL` | Render's internal PostgreSQL URL. Treat the full value as a secret. |
| `DEPLOY_DB_NAME`, `DEPLOY_DB_ROLE` | Expected database name and role copied independently from the database Info page. Startup compares them with the live database, login, and effective role. |
| `SANCTUM_STATEFUL_DOMAINS` | `<service>.onrender.com` without the scheme. Leave `SESSION_DOMAIN` unset for host-only cookies. |
| `BOOTSTRAP_DEMO`, `DEMO_ACCOUNT_PASSWORD` | Set the flag to `true` for the first deployment and enter a unique generated password for `reviewer@example.test`. Remove both environment variables after initialization. This preserves the account and its sample orders. Reviewers can register their own accounts through the storefront. |

The image supplies `APP_ENV=production`, `APP_DEBUG=false`, PostgreSQL with
`DB_SSLMODE=require`, database-backed encrypted sessions and cache, secure
session cookies, a synchronous queue, and warning-level stderr logging.
Laravel's session defaults supply HttpOnly and SameSite=Lax. The Render ingress
configuration recognizes the HTTPS connection terminated by Render and uses
the public edge's documented `CF-Connecting-IP` for rate limits. The image
does not consume Render environment variables as Docker build arguments.

### Free-tier limits

- The web service spins down after 15 idle minutes and can take about a minute
  to wake. Its filesystem is ephemeral, and the plan provides a single
  instance with no persistent disk, shell access, pre-deploy commands, or
  one-off jobs.
- A Hobby workspace includes 750 free web-service instance hours, 500 build
  minutes, and 5 GB of outbound bandwidth per month. Exhausted instance hours
  suspend free web services until the next month. Without a payment method,
  exhausted build minutes pause new builds and exhausted bandwidth suspends
  free services. With billing enabled, check overage costs and the build spend
  limit.
- Free PostgreSQL has 1 GB of storage and provides neither managed backups nor
  connection pooling. It becomes inaccessible 30 days after creation. Render
  deletes it after a further 14-day grace period unless it is upgraded.

[Render Free tier](https://render.com/docs/free) · [Render Docker](https://render.com/docs/docker) · [Render TLS and ports](https://render.com/docs/web-services) · [Render edge headers](https://render.com/articles/host-pocketbase-on-render) · [Build usage](https://render.com/docs/build-pipeline) · [Bandwidth usage](https://render.com/docs/outbound-bandwidth)

## 5. Verify the live service

1. Compare Render's deployed SHA with the successful GitHub check. In Logs,
   look for PostgreSQL identity, `pg_trgm`, and catalog index verification,
   followed by marketplace readiness. Startup uses a PostgreSQL session lock,
   runs pending migrations, and writes the one-time bootstrap marker in the
   same transaction as the demo rows. On later starts it sees the marker and
   skips seeding. HTTP starts after these checks. If startup fails, inspect the
   named stage and SQLSTATE where available. Free web services have no shell,
   pre-deploy command, or one-off jobs.
2. Open the public origin. In Chrome DevTools MCP, verify TLS, assets, cookie
   flags, cache headers, status codes, and console output. Check that the host
   uses HTTPS for Laravel-generated URLs and that a forged incoming forwarding
   header cannot change the auth rate-limit identity. A failed ingress trust
   check must be resolved before handing off the URL.
3. In Playwright MCP, revisit a product URL directly and check navigation and
   layout on desktop and mobile. Test a catalog typo such as `Hadess`,
   reviewer sign-in and sample history, customer registration, a simulated
   checkout, and logout. Verify order ownership from independent browser
   contexts. Close the test contexts and browser sessions when finished.
4. Remove `BOOTSTRAP_DEMO` and `DEMO_ACCOUNT_PASSWORD`. If choosing a Render save
   option that deploys immediately, verify its SHA first. Confirm that sessions
   and orders survive the replacement and that startup logs report existing
   initialization. Verify that a failing PR check blocks merge and that the next
   successful `main` SHA deploys only after the mandatory job passes.
5. Record the public URL and database expiration date. Keep future migrations
   compatible with the previous image during overlap. Application rollbacks
   leave schema changes in place. If initialization detects an unmarked database
   with existing rows, investigate its identity and contents before proceeding.
   Never use a reset command as a deployment recovery step.

[Render deploy lifecycle](https://render.com/docs/deploys) · [Health checks](https://render.com/docs/health-checks) · [Supported PostgreSQL extensions](https://render.com/docs/postgresql-extensions)

## Milestone 24 deployment verification

**Status: Complete.** The protected pull request, push CI on the merge commit,
and automatic Render deployment were verified.

| UTC on 2026-12-11 | Observation |
| --- | --- |
| Before merge | GitHub reported PR #1 as blocked while the required `Deployment CI` check ran. The [PR check](https://github.com/gabrieliusracas/eneba-marketplace/actions/runs/48702404693) passed. |
| 03:06:15 | [PR #1](https://github.com/gabrieliusracas/eneba-marketplace/pull/1) merged into `main` at `dffe7eac5c3c156d21b1f31bf587bf1b478e2710`. |
| 03:06:18 | The [GitHub Actions push run](https://github.com/gabrieliusracas/eneba-marketplace/actions/runs/48703281511) started on that exact `main` SHA. |
| 03:09:54 | [Deployment CI](https://github.com/gabrieliusracas/eneba-marketplace/actions/runs/48703281511/job/149707930327) completed successfully. The successful workflow run was last updated at 03:09:55 UTC. |
| About 03:09:57 | Render Auto-Deploy began for the same SHA. The start second is inferred from the reported 1m 46s duration and live timestamp. Render Events shows minute precision for the start. |
| 03:10:10–03:10:23 | The Docker build finished. Startup verified PostgreSQL identity, `pg_trgm`, and the catalog index, found the existing bootstrap record, and started Apache with `RENDER_INGRESS` enabled. |
| 03:11:43 | Render reported the service live. |
| 03:14:20–03:14:23 | Direct HTTPS requests and Chrome DevTools reached the live service. `/up` returned HTTP 200 with `{"status":"up"}`. The homepage, product deep link, catalog, sign-in, and registration returned HTTP 200. HTTP redirected to HTTPS with 301. |

The Render timing comes from the repository owner's Deploys and Events records,
converted from GMT+2 to UTC.

Playwright rendered the desktop Hades product page with three purchasable
offers. At 390 px, typo search for `Hadess` found Hades, the guest cart showed the
selected offer without horizontal overflow, and checkout redirected to sign-in
with a return path to `/checkout`. The registration form also rendered. This
post-deployment check used guest browsing and cart state. The earlier hosted
verification covered registration, sign-in and sign-out, simulated checkout,
and order ownership with separate accounts.

**Known limitation — hosted HSTS.** The production image at `dffe7ea` returned
`Strict-Transport-Security: max-age=300` on local GET and HEAD requests in
Render ingress mode. Public HTTPS responses at 03:22:45 UTC omitted the header,
including on the homepage, `/up`, a product deep link, and a forbidden path.
The cause of the difference is unconfirmed. HTTP continues to redirect to
HTTPS. This limitation was accepted for the assignment.
