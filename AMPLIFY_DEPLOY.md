# Deploying ParleFrench on AWS Amplify

This guide connects the **`TROCK3338/parlefrench`** GitHub repository to **AWS Amplify Hosting** and maps the custom subdomain **`parlefrench.amansinghal.life`** on `amansinghal.life`.

The root [`amplify.yml`](./amplify.yml) automatically builds and bundles both apps into a single deployment:
- **`/`** (`https://parlefrench.amansinghal.life/`) → Marketing & download site (`website/`)
- **`/app/`** (`https://parlefrench.amansinghal.life/app/`) → ParleFrench Mobile & Desktop Web App (`parle/dist-web`, built with `base: './'`)

---

## 1. Connect GitHub Repository in AWS Amplify Console

1. Open the **[AWS Amplify Console](https://console.aws.amazon.com/amplify/home)** and click **Create new app** → **Host web app**.
2. Choose **GitHub**, authorize AWS Amplify if prompted, and select:
   - **Repository:** `TROCK3338/parlefrench`
   - **Branch:** `main`
3. On the **App settings** step:
   - Amplify automatically detects the root `amplify.yml` build spec.
   - Verify the build spec shows `website/dist` as `baseDirectory`.
   - *(Optional)* Under **Advanced settings** → **Build image settings**, ensure Node.js **22** is available (the `preBuild` phase in `amplify.yml` also activates Node 22 via `nvm` when present).
4. Click **Save and deploy**.
5. Once the build completes, open the default `*.amplifyapp.com` URL and verify:
   - `/` loads the **ParleFrench** landing & download page.
   - `/app/` loads the **ParleFrench** web app cleanly.

---

## 2. Configure SPA Rewrites & Clean `/app/` Routing

In AWS Amplify Console → **Hosting** → **Rewrites and redirects**, add these rules in order:

| Source address | Target address | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `/app` | `/app/` | `301 (Redirect)` | Ensures relative `./assets/*` inside the web app resolve under `/app/` |
| `/app/<*>` | `/app/index.html` | `200 (Rewrite)` | SPA fallback for routes inside the ParleFrench web app |
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp)$)([^.]+$)/>` | `/index.html` | `200 (Rewrite)` | SPA fallback for the marketing site without catching static files |

> **Headers note:** `amplify.yml` already sets `Cache-Control: public, max-age=0, must-revalidate` for HTML, immutable caching for hashed `assets/*`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 3. Map Custom Subdomain `parlefrench.amansinghal.life`

1. In your Amplify app, go to **Hosting** → **Custom domains** and click **Add domain**.
2. Enter **`amansinghal.life`** and click **Configure domain**.
3. Uncheck the root domain (`amansinghal.life`) and `www.amansinghal.life` if they are already hosted elsewhere, then click **Add subdomain**:
   - **Subdomain:** `parlefrench`
   - **Branch:** `main`
   - Result: `parlefrench.amansinghal.life` → `main`
4. Click **Save** and configure DNS depending on your DNS provider:

### Option A: `amansinghal.life` is in Amazon Route 53 (same AWS account)
- Amplify automatically creates the ACM SSL validation record and `parlefrench` alias/CNAME record. Wait ~5–15 minutes for status **Available**.

### Option B: External DNS Provider (Cloudflare, Namecheap, GoDaddy, etc.)
Amplify displays two `CNAME` records — add both in your DNS zone for `amansinghal.life`:
1. **SSL Certificate Verification CNAME:**
   - **Host / Name:** `_<validation-hash>.amansinghal.life` (or `_<validation-hash>` if your DNS host appends the root domain)
   - **Value / Target:** `_<acm-target>.acm-validations.aws.`
   - **Proxy (Cloudflare):** **DNS only** (grey cloud) while validating SSL.
2. **Subdomain Routing CNAME:**
   - **Host / Name:** `parlefrench`
   - **Value / Target:** `<distribution-id>.cloudfront.net` (exact target shown in Amplify Console)

---

## 4. Verify Production Deployment

Once Amplify shows **SSL configuration: Available** and **Domain activation: Available**, verify:
- `https://parlefrench.amansinghal.life/` loads the landing page with live version detection from GitHub Releases (`TROCK3338/parlefrench`).
- `https://parlefrench.amansinghal.life/app/` loads the ParleFrench Web App with working audio/microphone prompts over HTTPS.
- Every push to `main` on `TROCK3338/parlefrench` triggers an automatic rebuild and zero-downtime deploy.
