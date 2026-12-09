# All In One Prep

A placement preparation platform for one college: practice, timed company mock tests, AI mock interviews, communication practice, resume checks and a dashboard for the placement cell. It covers technical and non-technical roles, so students don't have to juggle several sites.

**Stack:** MongoDB, Express, React (Vite), Node.js, in plain JavaScript. The AI features use any OpenAI-compatible API, and the code runner uses Judge0.

---

## What's inside

| Area | What students get |
|---|---|
| **Practice** | Aptitude (quant, reasoning, verbal, reading comprehension), DSA coding problems with hidden tests, CS fundamentals, Code Reading (predict the output, find and fix the bug, complexity, purpose, in Python, Java, C++ and JavaScript), System Design (concepts, estimation, 12 case studies) and Business Skills. |
| **Mock tests** | Timed sections laid out like TCS, Infosys, Accenture, Wipro, Cognizant, Capgemini and Amazon tests, plus code comprehension, system design and non-technical tests. Each ends with a report. |
| **Mock interviews** | AI interviewer: service and product technical, system design, non-technical role, HR and managerial. Voice or typing, with a scored report. |
| **Communication** | Just a Minute, email writing and AI group discussions, with feedback. |
| **Resume check** | Rule-based checks plus AI suggestions for a target role. |
| **Prep** | An AI helper on every page. It goes quiet during tests and interviews. |
| **Profile** | Photo or an animated character, academics, track, target roles, skills and links. |
| **Placement cell** | Class readiness, hardest topics, inactive students, mock and interview results, filters by batch, track, role, passing year and CGPA, CSV export, drives and announcements. |
| **Content** | Contributors suggest questions and videos; admins review them. |

Roles: **student**, **contributor** (suggests content), **placement officer** (dashboard, drives, notices) and **admin** (everything, plus reviewing content and giving roles).

There are about 3,500 multiple-choice questions and about 990 coding problems. Every generated question's answer is worked out a second way by code before it can be seeded (`npm run seed:verify`).

---

## Project layout

```
all-in-one-prep/
├── client/            React app (deployed to Vercel)
│   ├── src/pages/     one file per page
│   ├── src/components/
│   └── vercel.json    single-page-app routing and caching
├── server/            Express API (deployed to Render)
│   ├── controllers/   request handlers
│   ├── models/        Mongoose schemas
│   ├── routes/
│   ├── utils/         logic with no database (scoring, prompts, readiness…)
│   ├── seed/          question bank, generators and checks
│   ├── scripts/       make-admin
│   └── tests/
└── render.yaml        Render blueprint for the API
```

---

## Run it on your computer

You need **Node.js 20 or newer** and a MongoDB database (a free Atlas cluster works).

```bash
# 1. API
cd server
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/health should say {"status":"ok"}

# 2. Front end (in a second terminal)
cd client
npm install
npm run dev                 # open http://localhost:5173
```

In development, Vite forwards `/api` to `localhost:5000`, so `VITE_API_URL` stays empty.

**First admin and questions:**

1. Sign up on the site with your own email.
2. Make that account an admin, then load the question bank:
   ```bash
   cd server
   npm run make-admin -- you@college.in
   npm run seed -- --approve     # checks every question first, then publishes
   ```
3. Sign out and back in. The admin pages (Review queue, People and roles) now appear in your account menu.

Seeding is safe to run again: questions that already exist are skipped.

---

## Deploy (free tiers)

The order matters: **database → API → website → connect them → seed**.

### 1. MongoDB Atlas (database)
1. Create a free **M0** cluster at <https://cloud.mongodb.com>. Pick the region closest to your college that the free tier offers (Mumbai, if it is listed).
2. Under **Database Access**, add a database user with a strong password.
3. Under **Network Access**, add `0.0.0.0/0`. Render's free servers don't have fixed IP addresses, so the database has to accept any address and rely on the user and password.
4. Under **Connect → Drivers**, copy the connection string. Put your password in it and add the database name, for example
   `mongodb+srv://prepadmin:PASSWORD@cluster0.xxxx.mongodb.net/all-in-one-prep`.

### 2. AI key (optional, but most features need it)
Create a free API key at <https://console.groq.com> (or use any OpenAI-compatible provider). You'll need three values:
- `LLM_BASE_URL`, for example `https://api.groq.com/openai/v1`
- `LLM_API_KEY`
- `LLM_MODEL`: pick a current chat model from the provider's model list

Without an AI key the site still works, but Prep, AI resume feedback, mock interviews and communication practice show a "not set up" message.

### 3. Code runner (optional)
For **Run** and **Submit** on coding problems:
- **Testing:** subscribe to the free *Judge0 CE* plan on RapidAPI. Set `JUDGE0_URL=https://judge0-ce.p.rapidapi.com` and `JUDGE0_KEY` to your RapidAPI key. The free plan allows about 50 runs a day.
- **A whole class:** self-host Judge0 on a small VM and point `JUDGE0_URL` at it.

Without it, coding problems still show; only running code is switched off, and the coding sections of mock tests are left out with a note.

### 4. Render (API)
1. Push this repository to GitHub (it already is: `shubhpavanpradhan18/all-in-one-prep`).
2. On <https://render.com>, choose **New → Blueprint** and pick the repository. Render reads `render.yaml`.
3. Fill in the values it asks for:
   - `MONGO_URI`: from step 1.
   - `CLIENT_ORIGIN`: leave as `https://example.com` for now; you'll fix it in step 6.
   - `LLM_*` and `JUDGE0_*`: from steps 2 and 3, or leave them blank.
   `JWT_SECRET` is generated for you.
4. When the deploy finishes, open `https://<your-service>.onrender.com/api/health`. It should show `{"status":"ok"}`.

If a required setting is missing, the server stops at start-up and the Render log says which setting it is.

### 5. Vercel (website)
1. On <https://vercel.com>, choose **Add New → Project**, import the same repository and set **Root Directory** to `client`.
2. Add an environment variable `VITE_API_URL` = `https://<your-service>.onrender.com/api`.
3. Deploy. Your site will be at something like `https://all-in-one-prep.vercel.app`.

### 6. Connect them
In Render, set `CLIENT_ORIGIN` to your exact Vercel address (no trailing slash) and save. Render redeploys by itself. If you add a custom domain later, list both addresses, separated by a comma.

### 7. Admin and questions on the live site
1. Sign up on the live site.
2. On your computer, put the **Atlas** `MONGO_URI` in `server/.env`, then run:
   ```bash
   cd server
   npm run make-admin -- you@college.in
   npm run seed -- --approve
   ```
3. Sign in again. From **People and roles**, make faculty or placement volunteers **placement officers** and trusted classmates **contributors**.

### Things to know about free hosting
- **Render sleeps after about 15 minutes without visitors.** The first request after that takes up to a minute. The site shows a "waking up the server" note meanwhile. Before a class session, open the site once to wake it.
- **Atlas M0** has 512 MB of storage, which is plenty for this app.
- Profile photos are stored in MongoDB (at most 300 KB each), not on Render's disk, which is wiped on every deploy.

---

## Checks

```bash
cd server
npm test                    # unit tests plus every question's answer re-checked (~1 min)
npm run seed:crosscheck     # runs every code-reading snippet in real Python, Java, C++ and Node (needs all four installed; ~6 min)
TEST_MONGO_URI=mongodb://127.0.0.1:27017/aiop-test npm run test:integration   # end-to-end API flows; uses and wipes an EMPTY database

cd ../client
npm run build && npm run lint
```

---

## Before classmates test it

Ask 3 to 5 classmates to try these on their own phones and laptops, and note anything confusing:

- [ ] Sign up, pick a track, and set up a profile with a photo or character.
- [ ] Answer 10 practice questions in two modules; check the home page streak and topic map.
- [ ] Take a **quick** mock test from start to end and open the report.
- [ ] Do a quick mock interview by voice (Chrome or Edge) and read the report.
- [ ] Try Just a Minute and an email in Communication.
- [ ] Run and submit a coding problem (if the code runner is on).
- [ ] As a placement officer: open the dashboard, filter a batch, post a drive, and check it appears on a student's home page.

**Privacy note to share with classmates:** the placement cell sees each student's profile (including CGPA if entered), practice progress, and mock test, interview and communication scores. Interview answers, communication practice text and resumes stay private to the student.

---

## Troubleshooting

| Problem | Likely cause |
|---|---|
| Site says "Cannot reach the server" | Render is asleep or redeploying: wait a minute. Otherwise check `VITE_API_URL` on Vercel. |
| Browser console shows a CORS error | `CLIENT_ORIGIN` on Render doesn't exactly match the Vercel address (check `https://` and no trailing slash). |
| Render log: "Setting missing" | Add the setting it names in Render → Environment. |
| Seed says "No admin account found" | Run `npm run make-admin -- you@college.in` first, with `MONGO_URI` pointing at Atlas. |
| AI features say "not set up" | Set all three `LLM_*` values on Render. |
| Voice input button missing | Speech recognition needs Chrome or Edge; typing always works. |
