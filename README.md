# Job Matcher

AI-powered job finder — upload your resume, get real matching jobs near you.

## Setup (2 steps)

### 1. Add your Anthropic API key
Open `.env` and replace `your_api_key_here` with your real key:
```
ANTHROPIC_API_KEY=sk-ant-...
```
Get a key at https://console.anthropic.com

### 2. Install & run
```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.

## How it works
1. Upload your resume PDF
2. Claude reads it and extracts your skills, titles, and experience level
3. Claude searches the web for real, recently posted jobs matching your profile in your location
4. Each job is scored 0–100 for how well it matches your background
5. Filter by strong match, remote, or full-time — click Apply to go directly to the listing

## Stack
- Node.js + Express (backend)
- Anthropic Claude claude-sonnet-4-6 with web search (AI)
- Vanilla HTML/CSS/JS (frontend)
