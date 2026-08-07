# Google Sheets — contact sales & signups

nexStayIn appends rows to a Google Sheet when:

- Someone submits **Contact sales** (Enterprise)
- An owner **starts signup**, **pays**, or is **provisioned**

## Option A — Webhook (recommended)

1. Create a Google Sheet with tabs or columns for: `timestamp`, `sheet`, `type`, and JSON fields.
2. In the sheet: **Extensions → Apps Script**, paste:

```javascript
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const secret = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
  if (secret && body.secret !== secret) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const name = body.sheet === 'sales' ? 'Contact sales' : 'Signups';
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.appendRow([
    body.timestamp || new Date().toISOString(),
    body.type || '',
    JSON.stringify(body.row || {}),
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
```

3. **Deploy → New deployment → Web app** (execute as you, access: anyone).
4. Copy the web app URL into `.env`:

```env
GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
GOOGLE_SHEETS_WEBHOOK_SECRET=your-random-secret
```

5. In Apps Script: **Project settings → Script properties** → add `WEBHOOK_SECRET` with the same value.

If the webhook is not set, leads and signups are still stored in PostgreSQL and visible under **Admin → Signups & sales**.
