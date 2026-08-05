# Carbon Emissions Assistant

An AI Carbon Emissions Assistant built with **Next.js 15**, **LangGraph**, and **Google Sheets** as the database. Users submit activity data (electricity, car travel, bike travel, flight distance, LPG usage), the app calculates total kg CO2e, compares it against their previous submission, and an AI chatbot answers questions about the results.

---

## 1. Features

- Submission form → calculates emissions → stores row in Google Sheets
- Category-wise breakdown (electricity, car, bike, flight, LPG)
- Comparison vs. the user's previous submission (delta kg + delta %)
- "First Submission" state when no previous record exists
- AI-generated reduction suggestions (LangGraph workflow, with rule-based fallback)
- Chatbot (LangGraph ReAct agent) that answers:
  - "Why are my emissions high?"
  - "How can I reduce them?"
  - "Which activity contributes the most?"

---

## 2. Folder structure

```
carbon-emissions-agent/
├── package.json
├── tsconfig.json
├── next.config.js
├── .env.example
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   └── api/
│   │       ├── submit/route.ts        # POST - new submission
│   │       ├── user/[name]/route.ts   # GET  - user history
│   │       └── chat/route.ts          # POST - chatbot
│   ├── components/
│   │   ├── SubmissionForm.tsx
│   │   ├── ResultsCard.tsx
│   │   └── Chatbot.tsx
│   └── lib/
│       ├── types.ts
│       ├── emissions.ts               # emission factors + calculation
│       ├── googleSheets.ts            # Sheets API read/write
│       └── langgraph/
│           ├── state.ts               # graph state schema
│           ├── tools.ts               # get_user_emission_data tool
│           ├── analysisGraph.ts       # compare -> suggest workflow
│           └── chatAgent.ts           # ReAct chatbot agent
```

---

## 3. Google Cloud + Sheets setup

### Step 1 — Create a Google Cloud project
1. Go to https://console.cloud.google.com/
2. Click the project dropdown (top left) → **New Project**
3. Name it (e.g. `carbon-emissions-agent`) → **Create**

### Step 2 — Enable the Google Sheets API
1. In the left sidebar: **APIs & Services → Library**
2. Search for **Google Sheets API** → click it → **Enable**

### Step 3 — Create a Service Account
1. **APIs & Services → Credentials**
2. **Create Credentials → Service account**
3. Name it (e.g. `carbon-agent-sa`) → **Create and Continue** → **Done** (no roles needed at project level)
4. Click into the new service account → **Keys** tab → **Add Key → Create new key → JSON**
5. This downloads a `.json` key file — **keep it private, never commit it**

### Step 4 — Get your credentials from the JSON key
Open the downloaded JSON file. You need two fields:
- `client_email` → this is your `GOOGLE_CLIENT_EMAIL`
- `private_key` → this is your `GOOGLE_PRIVATE_KEY` (keep the `\n` characters as-is)

### Step 5 — Create the Google Sheet
1. Go to https://sheets.google.com and create a new spreadsheet (e.g. "Carbon Emissions Data")
2. Copy the Sheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_IS_YOUR_SHEET_ID`**`/edit`
3. Click **Share** on the sheet → paste the `client_email` from Step 4 → give it **Editor** access → Send
   (The app authenticates as this service account, so it needs edit access.)
4. The app will auto-create the header row and a tab named `Submissions` on first run — you don't need to set up columns manually.

---

## 4. Environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
cp .env.example .env.local
```

```
GOOGLE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQ...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=1AbCdEfGhIjKlMnOpQrStUvWxYz
GOOGLE_SHEET_TAB_NAME=Submissions
GOOGLE_SUMMARY_TAB_NAME=YourSecondaryTabName

GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
```

Get a free Groq API key at https://console.groq.com/keys — Groq is what DiscoveryOS already uses, so you can reuse the same account.

---

## 5. Install & run locally

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables (see section 4)
cp .env.example .env.local
# then edit .env.local with your real values

# 3. Run the dev server
npm run dev
```

Open http://localhost:3000 — submit an entry, see the reading, then ask the chatbot a question.

### Build for production
```bash
npm run build
npm start
```

---

## 6. How the LangGraph workflow works

**`analysisGraph.ts`** — runs on every submission:
```
START → compare → suggest → END
```
- `compare`: fetches the user's most recent previous row from Sheets, calculates both totals, computes delta kg / delta % / trend. If no previous row exists, returns `isFirstSubmission: true`.
- `suggest`: calls the Groq LLM with the breakdown + trend to generate 3 prioritized reduction tips. Falls back to rule-based tips (`fallbackSuggestions`) if the LLM call fails or returns unparsable output.

**`chatAgent.ts`** — a LangGraph `createReactAgent` bound to one tool, `get_user_emission_data` (`tools.ts`), which reads live data from Google Sheets. The agent is instructed to always call the tool before answering, so responses are grounded in real numbers rather than guesses.

---

## 7. Adjusting emission factors

All factors live in one place: `src/lib/emissions.ts` → `EMISSION_FACTORS`. Defaults are India-grid / IPCC-style averages (kg CO2e per unit):

| Category | Factor | Unit |
|---|---|---|
| Electricity | 0.82 | per kWh |
| Car travel | 0.192 | per km |
| Bike travel | 0.103 | per km |
| Flight distance | 0.255 | per km |
| LPG usage | 2.983 | per kg |

Change these if your assignment specifies different factors — nothing else in the app needs to change.

---

## 8. Troubleshooting

**Type Mismatches on Build/Install**
This project was built using the LangGraph/LangChain v0.3 API surface. If you hit a type mismatch on first `npm install` (particularly regarding `@langchain/groq` types or during `npm run build`), it is most likely a version pin issue in `package.json`. You can resolve this by checking the installed `@langchain/langgraph` version's docs and updating the related LangChain dependency versions in `package.json` to match.
