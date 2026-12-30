# CloudWise

## 1. Project Overview

- **Project name:** CloudWise
- **Student Name:** Satyam Kumar
- **University Roll Number:** 2500320101020
- **Problem chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary:** Interactive cloud advisor comparing IaaS, PaaS, SaaS, and on-premise costs with elasticity simulations.

---

## 2. System Parameters

All ABES Cloud parameters and rate-card values live in a single source-of-truth config file: [`src/config/cloudConfig.ts`](src/config/cloudConfig.ts). Every calculation in `src/lib/calculator.ts` and every displayed rate in the UI (`/how-we-decide`) reads directly from `CLOUD_CONFIG` with zero duplicated constants.

### Scaling & Billing Parameters

| Parameter | Value | Notes |
| --- | --- | --- |
| `targetUtilisation` | `0.70` (70%) | Maximum target load per instance |
| `minInstances` | `1` | Minimum active instances even at 0 req/s |
| `scaleUpDelayHours` | `1 hour` | Newly launched instances serve traffic from the next hour |
| `hoursPerMonth` | `720 hours` | Standard 30-day billing month (30 × 24) |
| `reservedDiscount` | `0.40` (40% off) | Charged for all 720 hours/month |

### ABES Cloud Rate Card (INR)

| Resource / Plan | Capacity | Effective Capacity (70%) | Price (INR) |
| --- | --- | --- | --- |
| IaaS VM Small (2 vCPU, 4 GB) | 100 req/s | 70 req/s | ₹4/hr (Reserved: ₹2.40/hr) |
| IaaS VM Medium (4 vCPU, 8 GB) | 200 req/s | 140 req/s | ₹8/hr (Reserved: ₹4.80/hr) |
| IaaS VM Large (8 vCPU, 16 GB) | 400 req/s | 280 req/s | ₹16/hr (Reserved: ₹9.60/hr) |
| PaaS App Instance | 150 req/s | 105 req/s | ₹6/hr |
| SaaS Subscription | Per user | — | ₹150/user/month |
| On-Premise Server (= VM Large) | 400 req/s | 280 req/s | ₹2,40,000 one-time amortized over 36 mo + ₹3,000/mo power/upkeep (₹9,666.67/mo/server; storage & egress ₹0 on campus) |
| Storage | — | — | ₹2/GB-month |
| Data Transfer Out (Egress) | — | — | ₹5/GB |

Elasticity sizing formula:

```text
instances = max(minInstances, ceil(rps / (capacity × targetUtilisation)))
```

---

## 3. Technical Architecture

```mermaid
flowchart LR
    B["Browser / UI<br/>(React + Tailwind + Recharts)"]
    subgraph V["Vercel (Serverless / PaaS)"]
        N["Next.js App Router<br/>Pages & SSR/PPR Views"]
        A["Serverless API Routes<br/>/health · /api/estimate · /api/scenarios"]
    end
    P["Prisma ORM<br/>(Schema & Pooled Client)"]
    DB[("Neon / Supabase<br/>Free PostgreSQL")]

    B <-->|"HTTPS (HTML / RSC)"| N
    B <-->|"JSON REST API"| A
    A <-->|"Prisma Client Queries"| P
    P <-->|"TLS PostgreSQL"| DB
```

| Layer | Technology | Where It Runs | Service Model | Why |
| --- | --- | --- | --- | --- |
| **Frontend** | Next.js App Router (TypeScript), Tailwind CSS v4, Recharts, Lucide React | Vercel | PaaS / CDN | Fast global edge delivery, responsive UI, interactive charts, and print-to-PDF reports without managing servers |
| **Backend** | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`, `/api/scenarios/[id]`) | Vercel | Serverless (FaaS / PaaS) | Zero idle cost, automatic per-request scaling, and shared TypeScript types with the calculation engine |
| **Database** | PostgreSQL via Prisma ORM (`Scenario` model storing `inputJson` and `resultJson`) | Neon or Supabase (Free Tier) | Managed DBaaS (PaaS) | Persistent storage for saved and shareable scenario URLs (`/scenario/[id]`) and side-by-side comparison (`/compare`) |
| **Storage** | Not needed | — | — | No binary uploads or media assets; PDF export is generated client-side via `@media print` (`window.print()`) |

---

## 4. Proof of Zero Cost

Every service used to build, host, and run CloudWise operates strictly on its free tier:

| Service | Tier | Purpose | Cost |
| --- | --- | --- | --- |
| GitHub | Free | Source code hosting & Git integration for deployments | ₹0 / $0 |
| Vercel | Hobby (Free) | Hosting Next.js frontend and serverless API routes | ₹0 / $0 |
| Neon / Supabase | Free PostgreSQL | Managed database for saving & sharing scenarios | ₹0 / $0 |

**Zero-cost confirmation:** No credit card or debit card was entered on any platform, and no paid plan or trial requiring payment information was started.

---

## 5. Scaling to 800 Users

If all **800 students** open and use CloudWise simultaneously (e.g., during a live lab demo or evaluation):

- **Stateless estimation (`POST /api/estimate`) scales effortlessly:** Each cost estimate is pure in-memory math running in a few milliseconds with zero database calls. Vercel serverless functions automatically scale out horizontally across concurrent invocations to serve all 800 users.
- **First bottleneck to fail — database connections & cold starts:** When hundreds of students simultaneously save scenarios (`POST /api/scenarios`), open `/compare` (`GET /api/scenarios`), or load shared links (`GET /api/scenarios/[id]`), serverless functions each attempt to open PostgreSQL connections. On free-tier Postgres, **max connection limits** (and brief scale-to-zero cold-start latency on Neon) are the first bottleneck to fail, causing connection exhaustion or timeouts.
- **How elasticity handles it:**
  1. **Connection pooling:** Route Prisma through Neon's built-in PgBouncer pooler (`-pooler` hostname) or Supabase's Supavisor pooler so hundreds of ephemeral serverless invocations multiplex over a small pool of active Postgres connections.
  2. **Serverless auto-scaling:** Vercel automatically spins up concurrent workers during traffic bursts and scales back down to zero when idle — eliminating fixed peak cost.
  3. **Graceful degradation:** If the database is unconfigured or temporarily unavailable, `/api/scenarios*` returns a clean HTTP `503` while the core Estimator (`/` and `/api/estimate`) stays 100% functional.
  4. **Future hardening (beyond free tier):** Cache read-heavy scenario lookups (`GET /api/scenarios/[id]`) at the CDN edge since saved scenarios are immutable, and rate-limit `POST /api/scenarios` per IP.

---

## 6. Setup and API

### Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (copy template and edit values)
cp .env.example .env.local

# 3. Generate Prisma Client
npx prisma generate

# 4. Push schema to PostgreSQL (only required when DATABASE_URL is set)
npx prisma db push

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

Defined in [`.env.example`](.env.example):

| Variable | Required | Description |
| --- | --- | --- |
| `STUDENT_ROLL_NO` | Recommended | Returned by `GET /health` (defaults to `2500320101020`) |
| `DATABASE_URL` | Optional (for saving/comparing) | PostgreSQL connection string (Neon or Supabase). When empty, scenario routes return HTTP `503` cleanly and the Estimator still works |

### API Reference

#### `GET /health`

Returns service identity and deployed Git commit.

```json
{
  "roll_no": "2500320101020",
  "problem": 2,
  "commit": "local-dev"
}
```

#### `POST /api/estimate`

Validates a `WorkloadInput` payload and returns architecture recommendation, 30-day cost breakdown across all models (including optimal Mixed IaaS), 24-hour elasticity simulation, and 48-month break-even curve.

**Sample Request:**

```json
{
  "name": "College ERP",
  "users": 2500,
  "hourlyRps": [15, 10, 8, 8, 10, 20, 45, 90, 190, 320, 380, 350, 280, 310, 340, 290, 180, 110, 85, 70, 55, 40, 28, 20],
  "storageGb": 1500,
  "dataOutGb": 600,
  "needsOsControl": false,
  "mustStayOnCampus": true,
  "selectedVmSize": "medium"
}
```

**Sample Response (`200 OK`, condensed):**

```json
{
  "recommendation": {
    "serviceModel": "IaaS",
    "deploymentModel": "Private",
    "recommendedPlanLabel": "IaaS Mixed (1 Reserved + On-Demand)",
    "estimatedMonthlyCost": 13056,
    "peakRps": 380,
    "averageRps": 135.58,
    "spikeRatio": 2.8,
    "reasons": [
      "Private deployment is required because the workload must stay on campus, and its traffic ratio (2.8× average) is predictable enough for dedicated on-premise capacity.",
      "Mixed IaaS (1 reserved base + on-demand burst) is cheapest at ₹13,056/mo — lower than PaaS (₹14,100/mo) and SaaS (₹3,81,000/mo for 2,500 users) — though it requires managing VM operating systems and patching.",
      "High intraday variance (2.8× peak-to-average ratio) rewards elastic scaling; keeping fixed peak capacity would waste significant compute during off-peak hours."
    ]
  },
  "costs": {
    "hoursPerMonth": 720,
    "daysPerMonth": 30,
    "onDemandIaas": { "compute": 9360, "storage": 3000, "transfer": 3000, "total": 15360 },
    "reservedIaas": { "compute": 10368, "storage": 3000, "transfer": 3000, "total": 16368 },
    "mixedIaas": { "reservedBaseCount": 1, "compute": 7056, "storage": 3000, "transfer": 3000, "total": 13056 },
    "paas": { "compute": 8100, "storage": 3000, "transfer": 3000, "total": 14100 },
    "saas": { "compute": 375000, "storage": 3000, "transfer": 3000, "total": 381000 },
    "onPremise": { "serverCount": 2, "compute": 19333.33, "storage": 0, "transfer": 0, "total": 19333.33 },
    "cheapestCloudOption": { "key": "mixedIaas", "label": "Mixed IaaS (Reserved + On-Demand)", "total": 13056 }
  },
  "elasticity": {
    "hourly": ["... 24 hourly points (hour, rps, neededInstances, fixedPeakInstances, activeInstances, isSlaBreach) ..."],
    "summary": {
      "fixedPeakInstances": 3,
      "totalNeededInstanceHours": 39,
      "totalFixedPeakInstanceHours": 72,
      "overProvisioningWastePercent": 45.83,
      "fixedPeakMonthlyCompute": 17280,
      "elasticMonthlyCompute": 9360,
      "moneySavedByScaling": 7920,
      "slaBreachHours": [8, 9, 13]
    }
  },
  "breakEven": {
    "horizonMonths": 48,
    "cheapestCloudKey": "mixedIaas",
    "cheapestCloudLabel": "Mixed IaaS (Reserved + On-Demand)",
    "cheapestCloudMonthlyCost": 13056,
    "onPremServerCount": 2,
    "onPremCapex": 480000,
    "onPremMonthlyUpkeep": 6000,
    "breakEvenMonth": null,
    "months": ["... 48 cumulative monthly comparison points ..."]
  }
}
```

Invalid payloads return **`400 Bad Request`**:

```json
{
  "error": "Validation failed.",
  "details": ["`hourlyRps` must contain exactly 24 values (hours 0-23); received 3."]
}
```

#### `GET /api/scenarios`

Lists all saved scenarios ordered by `createdAt desc` (fields: `id`, `name`, `inputJson`, `resultJson`, `createdAt`).
- **`200 OK`**: JSON array of saved scenarios.
- **`503 Service Unavailable`**: `{ "error": "Database not configured. Set DATABASE_URL in your environment variables." }` when `DATABASE_URL` is missing/empty.

#### `POST /api/scenarios`

Accepts either `{ "input": WorkloadInput, "name"?: string }` or a direct `WorkloadInput` JSON body. Validates inputs, recomputes all results server-side using `src/lib/calculator.ts`, persists the scenario to PostgreSQL, and returns **`201 Created`** with `{ id, name, inputJson, resultJson, createdAt, shareUrl: "/scenario/" + id }`. Returns **`400`** on invalid input or **`503`** if `DATABASE_URL` is missing/empty.

#### `GET /api/scenarios/[id]`

Fetches a single saved scenario by ID.
- **`200 OK`**: `{ id, name, inputJson, resultJson, createdAt }`.
- **`404 Not Found`**: `{ "error": "Scenario not found." }`.
- **`503 Service Unavailable`**: when `DATABASE_URL` is missing/empty.

---

## 7. Important Links

- **Live Demo URL:** https://cloud-project-2n6wwle0e-satyam-cedd.vercel.app/
- **Health Endpoint URL:** https://cloud-project-2n6wwle0e-satyam-cedd.vercel.app/health
- **Public GitHub Repository URL:** https://github.com/Satyam0592-ABESEC/Cloud-Project.git
- **Demo Video (2–3 min):** https://drive.google.com/file/d/1hSXBAKrmvQEbIifBf7VtB6DIvUjfllzF/view?usp=drivesdk

---

## 8. Declaration

I, **Satyam Singh** (University Roll Number: **2500320101020**), declare that **CloudWise** is my individual work built during the 48-hour hackathon window for **Problem 2 — CloudWise (Service-model and cost advisor)**.

**AI tools disclosure:** I used **Antigravity** and **Gemini** for code scaffolding, UI/UX drafting, and README structure. All architecture decisions, parameter verification, testing, and final review were completed and verified by me.
