# Youth Church Lesson Plans Organizer

A modern, dark-themed web application for organizing youth church lesson plans that integrates with N8N workflows. This website displays lesson plans with summaries, generated images, and links to Google Docs and Google Sheets.

## Features

- 📚 **Lesson Plan Organization**: Display all lesson plans in a beautiful grid layout
- 🖼️ **Image Display**: Show generated images from your N8N workflow
- 📝 **Summary View**: Display lesson summaries from Google Docs
- 🔗 **Google Integration**: Quick links to Google Docs and Google Sheets
- 🔍 **Search & Filter**: Search through lesson plans and sort by date or title
- 📥 **N8N Integration**: Import lesson plans directly from N8N workflows
- 📄 **PDF Upload**: Upload PDF lesson plans that N8N can access via HTTP requests
- 🌐 **REST API**: Full REST API for PDF management and N8N integration
- 💾 **Local Storage**: All data is saved locally in your browser

## N8N Workflow Integration

### Expected N8N Workflow Output

Your N8N workflow should process PDF lesson plans and output JSON in the following format:

```json
{
  "title": "Lesson Title",
  "date": "2024-01-15",
  "summary": "Summary text from Google Doc...",
  "image": "https://image-url.com/image.jpg",
  "googleDoc": "https://docs.google.com/document/...",
  "googleSheet": "https://docs.google.com/spreadsheets/..."
}
```

### Integration Methods

#### Method 1: Manual Import
1. Click "Import from N8N" button
2. Paste the JSON output from your N8N workflow
3. Click "Import"

#### Method 2: Webhook Integration (Requires Backend)
1. Set up a backend API endpoint to receive POST requests from N8N
2. Configure your N8N workflow to POST lesson plan data to your API
3. The API can then update the frontend or store data in a database

#### Method 3: Direct API Call (Future Enhancement)
For a production setup, you would:
- Set up a Node.js/Express backend
- Create an API endpoint: `POST /api/lessons`
- Configure N8N to POST to this endpoint
- Store data in a database (SQLite, PostgreSQL, etc.)

## Usage

### Adding a Lesson Plan Manually

1. Click "Add Lesson Plan" button
2. Fill in the required fields:
   - **Lesson Title**: The title of your lesson
   - **Date**: The date for the lesson
   - **Generated Image**: Upload an image or paste image URL
   - **Summary**: Paste the summary from your Google Doc
   - **Google Doc Link**: Link to the full Google Doc
   - **Google Sheet Link**: Link to the Google Sheet
3. Click "Save Lesson Plan"

### Searching and Filtering

- Use the search box to search by title, summary, or date
- Use the dropdown to sort by:
  - Newest First
  - Oldest First
  - Title A-Z

### Deleting Lesson Plans

Click the "Delete" button on any lesson plan card to remove it.

## Local Storage

All lesson plans are stored in your browser's localStorage under the key `lessonPlans`. This means:
- ✅ Data persists across page refreshes
- ✅ No server required
- ⚠️ Data is browser-specific (not synced across devices)
- ⚠️ Clearing browser data will delete all lesson plans

## N8N Workflow Setup

### Recommended N8N Workflow Steps

1. **PDF Input**: Receive or trigger on PDF upload
2. **PDF Processing**: Extract text from PDF
3. **AI Summary**: Use OpenAI/Claude to summarize the lesson plan
4. **Google Docs**: Create/update Google Doc with summary
5. **Google Sheets**: Create/update Google Sheet with structured data
6. **Image Generation**: Generate image using DALL-E, Stable Diffusion, etc.
7. **Webhook/HTTP Request**: Send data to this website

### Example N8N HTTP Request Node Configuration

```javascript
// In your N8N HTTP Request node
Method: POST
URL: http://localhost:8000/api/lessons (or your backend URL)
Body:
{
  "title": "{{ $json.title }}",
  "date": "{{ $json.date }}",
  "summary": "{{ $json.summary }}",
  "image": "{{ $json.imageUrl }}",
  "googleDoc": "{{ $json.googleDocUrl }}",
  "googleSheet": "{{ $json.googleSheetUrl }}"
}
```

## PDF Upload for N8N

### Uploading PDFs

1. Click "📄 Manage PDFs" or scroll to the PDF Upload section
2. Click "📤 Upload PDF Lesson Plan"
3. Select your PDF file (max 50MB)
4. The PDF will be uploaded and a URL will be generated

### Accessing PDFs from N8N

Once uploaded, each PDF gets a unique URL that N8N can access:

```
http://localhost:8000/uploads/filename-timestamp.pdf
```

### N8N HTTP Request Configuration

In your N8N workflow, use an **HTTP Request** node to fetch PDFs:

**Method 1: Get All PDFs**
- **Method**: GET
- **URL**: `http://localhost:8000/api/pdfs`
- Returns: List of all uploaded PDFs with their URLs

**Method 2: Get Specific PDF**
- **Method**: GET
- **URL**: `http://localhost:8000/api/pdfs/{filename}`
- Returns: The PDF file directly

**Method 3: Get Latest PDF**
- Use Method 1 to get the list
- Sort by `uploadedAt` (newest first)
- Use the first item's `fullUrl` or `url` field

### Example N8N Workflow

1. **Webhook Trigger**: Receive PDF upload notification
2. **HTTP Request**: `GET http://localhost:8000/api/pdfs`
3. **Code Node**: Extract the latest PDF URL
   ```javascript
   const pdfs = $input.all();
   const latest = pdfs[0].json.files[0]; // First file (newest)
   return { pdfUrl: latest.fullUrl, filename: latest.filename };
   ```
4. **HTTP Request**: Download PDF using the URL
5. **Process PDF**: Extract text, summarize, etc.

## API Endpoints

The server provides the following REST API endpoints:

### PDF Management

- `GET /api/pdfs` - List all uploaded PDFs
- `GET /api/pdfs/:filename` - Download specific PDF
- `POST /api/upload-pdf` - Upload a new PDF (multipart/form-data)
- `DELETE /api/pdfs/:filename` - Delete a PDF

### Health Check

- `GET /api/health` - Check if server is running

## Running Locally

1. **First Time Setup**:
   - Double-click `start-server.bat`
   - It will automatically install Node.js dependencies
   - The server will start on `http://localhost:8000`

2. **Subsequent Runs**:
   - Just double-click `start-server.bat`
   - The browser will open automatically

3. **Manual Start** (if needed):
   ```bash
   npm install
   node server.js
   ```

4. **Access the Website**:
   - Open `http://localhost:8000` in your browser
   - Upload PDFs and start organizing lesson plans!

## File Structure

```
Blog-Website/
├── index.html          # Main website interface
├── server.js           # Node.js Express server
├── package.json        # Node.js dependencies
├── start-server.bat    # Windows startup script
├── README.md           # This file
├── uploads/            # PDF storage directory (created automatically)
└── node_modules/       # Dependencies (created after npm install)
```

## Important Notes

- **PDF Storage**: PDFs are stored in the `uploads/` directory
- **Server Required**: PDF upload and API features require the Node.js server (not just static hosting)
- **Port**: Default port is 8000. Change in `server.js` if needed
- **File Size**: Maximum PDF size is 50MB (configurable in `server.js`)
- **Local Network**: To access from other devices on your network, use your computer's IP address instead of `localhost`

## Troubleshooting

### Server won't start
- Make sure Node.js is installed: `node --version`
- Run `npm install` manually in the Blog-Website directory
- Check if port 8000 is already in use

### PDFs not uploading
- Make sure the server is running (not just opening the HTML file)
- Check browser console for errors
- Verify file is a PDF and under 50MB

### N8N can't access PDFs
- Make sure server is running
- Use `http://localhost:8000` (or your computer's IP if accessing from another machine)
- Check firewall settings if accessing from another device

## Future Enhancements

- [ ] User authentication
- [ ] Multi-user support
- [ ] Export lesson plans to PDF
- [ ] Calendar view
- [ ] Tags and categories
- [ ] Direct N8N webhook integration
- [ ] Cloud storage integration (Google Drive, Dropbox)
- [ ] PDF preview in browser
- [ ] Batch PDF upload

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## License

Free to use for personal and church purposes.

