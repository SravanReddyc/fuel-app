# Invoice PDF Generator - Setup Guide

## Prerequisites

- Node.js 16+ and npm installed
- Windows, macOS, or Linux

## Installation Steps

### 1. Install Backend Dependencies

```bash
npm install
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
cd ..
```

Or use the convenience script:

```bash
npm run install-all
```

### 3. Create Environment File

Copy the example environment file:

```bash
copy .env.example .env
```

The default configuration:
- PORT=5000
- MAX_FILE_SIZE=10485760 (10MB)
- UPLOAD_DIR=uploads

### 4. Start the Application

Run both frontend and backend concurrently:

```bash
npm run dev
```

Or run them separately:

**Terminal 1 - Backend:**
```bash
npm run server
```

**Terminal 2 - Frontend:**
```bash
npm run client
```

### 5. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Features Checklist

✅ Multi-image upload (JPG, JPEG, PNG)
✅ OCR-based data extraction with Tesseract.js
✅ Confidence-based field highlighting (High/Medium/Low)
✅ Manual data entry and correction
✅ Auto-generated summary table with totals
✅ Canvas editor for image arrangement (Fabric.js)
✅ Draft auto-save and restoration (IndexedDB)
✅ PDF generation with 2MB size validation
✅ Smart PDF compression and optimization
✅ Error handling and recovery

## Usage Flow

1. **Upload Images** - Select invoice images from your device
2. **Extract Data** - OCR automatically extracts date, invoice number, and amount
3. **Review & Edit** - Manually correct any extraction errors
4. **Generate Table** - View and edit the summary table
5. **Canvas Editor** - Arrange images visually
6. **Export PDF** - Generate and download the final PDF (≤ 2MB)

## Troubleshooting

### OCR Not Working
- Ensure images are clear and readable
- Try uploading higher quality images
- Check that Tesseract.js is properly installed

### PDF Size Exceeds 2MB
- Reduce the number of images
- Use lower resolution images
- The app automatically compresses images, but very large/many images may still exceed the limit

### Port Already in Use
- Change the PORT in `.env` file
- Or kill the process using the port

### CORS Issues
- Ensure backend is running on port 5000
- Check that frontend proxy is configured correctly in `client/package.json`

## Development

### Project Structure

```
fuel-app/
├── server/              # Backend (Node.js/Express)
│   ├── index.js        # Main server file
│   └── routes/         # API routes
│       ├── ocr.js      # OCR processing
│       └── pdf.js      # PDF generation
├── client/             # Frontend (React)
│   ├── public/         # Static files
│   └── src/
│       ├── components/ # React components
│       ├── utils/      # Utilities (API, DB)
│       ├── App.js      # Main app component
│       └── index.js    # Entry point
├── uploads/            # Uploaded images (auto-created)
├── package.json        # Backend dependencies
└── README.md           # Documentation
```

### Tech Stack

- **Frontend**: React 18, Fabric.js, Dexie (IndexedDB), Axios, Lucide Icons
- **Backend**: Express, Multer, Tesseract.js, pdf-lib, Sharp
- **Storage**: IndexedDB (client-side), File system (server-side)

## Production Deployment

For production deployment:

1. Build the frontend:
   ```bash
   cd client
   npm run build
   ```

2. Serve the built files from Express:
   ```javascript
   app.use(express.static(path.join(__dirname, 'client/build')));
   ```

3. Set environment variables for production
4. Use a process manager like PM2
5. Configure reverse proxy (nginx/Apache)

## License

MIT
