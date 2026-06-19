require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const upload = multer({ dest: 'uploads/', limits: { fileSize: 10 * 1024 * 1024 } });
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Parse resume and extract profile
app.post('/api/parse-resume', upload.single('resume'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64 = fileBuffer.toString('base64');

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'document',
            source: { type: 'base64', media_type: 'application/pdf', data: base64 }
          },
          {
            type: 'text',
            text: `Extract a structured profile from this resume. Respond ONLY with valid JSON, no markdown fences, no extra text:
{
  "name": "...",
  "summary": "One sentence describing background and expertise",
  "topRoles": ["best job title to search for", "alternative title"],
  "skills": ["skill1","skill2",...up to 10 most relevant],
  "experienceLevel": "Entry|Mid|Senior|Staff",
  "yearsExperience": "X years",
  "searchQuery": "2-3 word job search query e.g. data engineer OR data analyst"
}`
          }
        ]
      }]
    });

    fs.unlinkSync(req.file.path);

    const text = response.content.map(b => b.type === 'text' ? b.text : '').join('');
    const profile = JSON.parse(text.replace(/```json|```/g, '').trim());
    res.json({ profile });

  } catch (err) {
    if (req.file?.path) try { fs.unlinkSync(req.file.path); } catch {}
    console.error('Parse error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Search for jobs using Claude's web search
app.post('/api/search-jobs', async (req, res) => {
  const { profile, location } = req.body;
  if (!profile || !location) return res.status(400).json({ error: 'Missing profile or location' });

  try {
    const query = profile.searchQuery || profile.topRoles?.[0] || 'data engineer';

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4000,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{
        role: 'user',
        content: `Search for recently posted "${query}" jobs in ${location}. Find 5 real job postings from the past 2 weeks.

Return ONLY a valid JSON array, no markdown:
[
  {
    "title": "Job Title",
    "company": "Company Name",
    "location": "City, ST or Remote",
    "isRemote": true/false,
    "employmentType": "Full-time/Part-time/Contract",
    "postedDate": "YYYY-MM-DD or Recently",
    "applyUrl": "direct URL",
    "description": "2-3 sentence summary of role and requirements",
    "matchScore": score 0-100 based on skills: ${(profile.skills || []).join(', ')},
    "matchReason": "one short sentence on fit"
  }
]`
      }]
    });

    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start === -1) throw new Error('No job listings found in response');
    const jobs = JSON.parse(text.slice(start, end + 1));
    res.json({ jobs });

  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Job Matcher running at http://localhost:${PORT}\n`);
});
