const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

function loadEnv(filePath) {
  const p = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(p)) return;
  const s = fs.readFileSync(p, 'utf8');
  s.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([^=]+)=(.*)$/);
    if (m) {
      const k = m[1].trim();
      let v = m[2].trim();
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
      process.env[k] = v;
    }
  });
}

loadEnv('.env.local');

(async () => {
  try {
    const email = process.env.GOOGLE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_CLIENT_EMAIL;
    let key = process.env.GOOGLE_PRIVATE_KEY || process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '';
    const sheetId = process.env.GOOGLE_SHEET_ID;

    if (!email || !key || !sheetId) {
      console.error('Missing required env vars. Found:');
      console.error('GOOGLE_CLIENT_EMAIL:', !!email);
      console.error('GOOGLE_PRIVATE_KEY:', !!key);
      console.error('GOOGLE_SHEET_ID:', !!sheetId);
      process.exit(1);
    }

    // Replace escaped newlines with real newlines
    key = key.replace(/\\n/g, '\n');

    const auth = new google.auth.JWT({
      email,
      key,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    const res = await sheets.spreadsheets.get({ spreadsheetId: sheetId });
    console.log('OK, sheet title:', res.data.properties.title);
  } catch (err) {
    console.error('ERROR:');
    if (err.response && err.response.data) {
      console.error(JSON.stringify(err.response.data, Object.getOwnPropertyNames(err.response.data), 2));
    } else {
      console.error(err);
    }
    process.exit(1);
  }
})();
