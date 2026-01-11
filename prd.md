Product Requirements Document (PRD)

Invoice Image Processing & PDF Generator App

1. Product Overview
Product Name

Invoice Capture & PDF Generator (Working Title)

Purpose

Enable users to upload invoice images, automatically extract key invoice data, manually correct data when needed, generate a summary table, visually arrange invoices on a canvas, and export a size-restricted PDF.

Target Users

Individuals tracking expenses

Finance and accounting teams

Small business owners

Enterprise users preparing expense reports

2. Goals & Success Metrics
Goals

Reduce manual invoice data entry

Ensure accurate invoice data extraction

Provide flexible image adjustment before PDF export

Enforce strict PDF size limits (≤ 2MB)

Success Metrics

≥ 90% successful OCR extraction rate for amount

< 5 seconds average OCR processing time

< 2% PDF export failures (excluding size violations)

User completion rate > 80%

3. In-Scope Features
Core Features

Image upload from local device

OCR-based invoice data extraction

Manual data entry and correction

Auto-generated table with total amount

Multi-image canvas editor

PDF generation with size validation

Error handling and recovery

Enhanced Features

Auto-crop invoice edges

Confidence-based field highlighting

Draft saving and restoration

AI-based invoice field detection

Batch invoice handling

Smart PDF compression

4. Out of Scope (Phase 1)

Authentication / user accounts

Cloud storage of generated PDFs

Emailing PDFs

Multi-language OCR (English only in Phase 1)

5. User Flow (High Level)

Upload Images
 → Auto Crop
 → OCR & Field Extraction
 → Manual Review / Edit
 → Generate Table
 → Open Canvas
 → Adjust Images
 → Generate PDF
   ├─ If size > 2MB → Error → Back to Canvas
   └─ If size ≤ 2MB → Download PDF

6. Functional Requirements

6.1 Image Upload

Requirements

Accept image files from local device

Supported formats: JPG, JPEG, PNG

Support multiple images in a single session

Show thumbnail preview immediately after upload

Constraints

Max image size per file: configurable (default 10MB)

Acceptance Criteria

User can upload 1–N images

Unsupported formats are rejected with error message

6.2 Auto-Crop Invoice Edges

Requirements

Detect invoice boundaries

Crop background automatically

Allow user to toggle auto-cropped vs original image

Acceptance Criteria

Cropped image improves OCR accuracy

User can revert to original image

6.3 OCR & Data Extraction

Extracted Fields

Invoice Date

Invoice Number

Invoice Amount (Total)

Requirements

Run OCR on each uploaded image

Extract fields using AI + regex

Return confidence score per field

Fallback

If extraction fails or confidence < threshold, field remains empty

Acceptance Criteria

OCR result returned within 5 seconds

Partial extraction allowed

6.4 Confidence-Based Highlighting

Requirements

Display confidence visually:

Green: high confidence

Yellow: medium confidence

Red: low confidence

Behavior

All fields remain editable

Optional auto-lock for high confidence fields

6.5 Manual Data Entry & Editing

Requirements

User can edit all extracted fields

Manual input overrides OCR data

Changes persist across navigation steps

Acceptance Criteria

User edits are reflected everywhere (table, PDF)

6.6 Table Generation

Trigger

“Generate Table” button

Table Columns

Date

Invoice Number

Amount

Requirements

Each invoice corresponds to one row

Auto-calculate sum of amount column

Table updates dynamically when data changes

Acceptance Criteria

Total amount updates instantly

Rows can be edited or removed

6.7 Canvas Image Editor

Requirements

Canvas supports multiple images

User can:

Move images

Resize images

Rotate images

Delete images

Maintain aspect ratio by default

State Persistence

Canvas state is saved as part of draft

Acceptance Criteria

User can visually arrange images freely

Canvas restores state after refresh

6.8 Draft Saving & Restoration

Requirements

Automatically save draft locally

Restore draft on page reload

Draft includes:

Uploaded images

OCR data

Manual edits

Table data

Canvas layout

Acceptance Criteria

No data loss on refresh or accidental navigation

6.9 PDF Generation

Requirements

Generate PDF from canvas layout

Embed images and optional table

Validate final PDF size

Size Constraint

Maximum PDF size: 2MB

Flow

Client estimates PDF size

Backend performs final validation

If size > 2MB → error returned

User returned to canvas for adjustment

Acceptance Criteria

PDF download succeeds if ≤ 2MB

Clear error message if size exceeded

6.10 PDF Size Optimization

Techniques

Image compression

JPEG conversion

Metadata removal

Adaptive resolution scaling

Acceptance Criteria

PDF is optimized automatically before rejection

6.11 Error Handling

Scenarios

OCR failure

Partial data extraction

PDF size exceeds limit

Unsupported file format

Requirements

Clear, user-friendly error messages

No data loss on error

User can retry from last step

7. Non-Functional Requirements
Performance

OCR response ≤ 5 seconds per image

Canvas interactions < 100ms latency

Security

Validate file MIME types

Prevent malicious file uploads

Sanitize generated PDFs

Browser Support

Chrome, Firefox, Safari, Edge (latest versions)

8. Technical Assumptions

Frontend: React

Backend: Node.js

OCR: Tesseract / Cloud OCR

Canvas: Fabric.js or equivalent

PDF: pdf-lib / Puppeteer

Local persistence: IndexedDB

9. Risks & Mitigations
Risk	Mitigation
OCR inaccuracies	Manual editing + confidence scoring
PDF too large	Early client-side estimation
Performance issues	Async OCR + compression
Data loss	Draft persistence