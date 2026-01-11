# Invoice Image Processing & PDF Generator

A web application for uploading invoice images, extracting data via OCR, editing invoice details, and generating size-restricted PDFs.

## Features

- 📸 Multi-image upload (JPG, JPEG, PNG)
- 🔍 Automatic OCR-based data extraction
- ✏️ Manual data entry and correction
- 📊 Auto-generated summary table with totals
- 🎨 Canvas editor for image arrangement
- 📄 PDF generation with 2MB size limit
- 💾 Draft auto-save and restoration

## Tech Stack

- **Frontend**: React, TailwindCSS, Fabric.js
- **Backend**: Node.js, Express
- **OCR**: Tesseract.js
- **PDF**: pdf-lib
- **Storage**: IndexedDB

## Installation

```bash
# Install all dependencies
npm run install-all

# Start development server
npm run dev
```

The app will run on:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Usage

1. Upload invoice images
2. Review and edit extracted data
3. Generate summary table
4. Arrange images on canvas
5. Export as PDF (≤ 2MB)

## Requirements

- Node.js 16+
- npm or yarn
