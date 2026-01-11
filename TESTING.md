# Testing Guide

## How to Test the Application

### 1. Start the Application
```bash
.\start.bat
```

### 2. Test Flow

#### Step 1: Upload Images
- Click the upload area or drag and drop invoice images
- Supported formats: JPG, JPEG, PNG
- Max size: 10MB per file
- You should see image previews

#### Step 2: OCR Processing
- Images are automatically processed with Tesseract.js
- Wait for OCR to complete (may take 5-10 seconds per image)
- Check extracted data with confidence colors:
  - **Green**: High confidence (≥80%)
  - **Yellow**: Medium confidence (50-79%)
  - **Red**: Low confidence (<50%)

#### Step 3: Edit Data
- Manually correct any incorrect data
- All fields are editable
- Click "Continue to Table"

#### Step 4: Review Table
- Check the summary table
- Edit any fields if needed
- Verify the total amount is correct
- Click "Continue to Canvas"

#### Step 5: Canvas Editor
- **Check browser console (F12)** for debug logs
- You should see:
  - "Canvas initialized successfully"
  - "Loading images: [array of images]"
  - "Loading image 0: http://localhost:5000/uploads/..."
  - "Image 0 loaded successfully, dimensions: ..."
  - "All images loaded, rendering canvas"

- Images should appear on the canvas
- You can:
  - Click and drag to move images
  - Use corner handles to resize
  - Rotate using the rotation handle
  - Press Delete to remove selected image

#### Step 6: Generate PDF
- Check estimated PDF size (should be < 2MB)
- Click "Generate & Download PDF"
- PDF should download automatically

## Troubleshooting

### Images Not Showing on Canvas

**Check Console Logs:**
1. Open browser console (F12)
2. Look for error messages
3. Check if images are loading: `Loading image 0: http://localhost:5000/uploads/...`

**Common Issues:**
- **404 errors**: Image path is incorrect
  - Check that uploads folder exists
  - Verify image files are in `c:\fuel-app\uploads\`
  
- **CORS errors**: Cross-origin issue
  - Should not happen with localhost
  - Check that backend is running on port 5000

- **Timeout errors**: Image load took > 10 seconds
  - Check network connection
  - Try smaller images

### Canvas Initialization Errors

If you see "Cannot read properties of null (reading 'clearRect')":
- Refresh the page
- Check that canvas element has width/height attributes
- Look for "Canvas initialized successfully" in console

### OCR Not Working

- Ensure images are clear and readable
- Try higher quality images
- Check that Tesseract.js is installed: `npm list tesseract.js`

### PDF Generation Fails

**Size Exceeded:**
- Reduce number of images
- Use lower resolution images
- App automatically compresses, but very large files may still exceed 2MB

**Other Errors:**
- Check backend console for errors
- Verify all images loaded successfully

## Debug Mode

To see detailed logs:
1. Open browser console (F12)
2. Navigate through the app
3. All major actions are logged:
   - Image uploads
   - OCR processing
   - Canvas initialization
   - Image loading
   - PDF generation

## Expected Behavior

✅ Images upload successfully
✅ OCR extracts data (may not be 100% accurate)
✅ Table shows all invoices with totals
✅ Canvas displays all images
✅ Images can be manipulated on canvas
✅ PDF downloads successfully (if ≤ 2MB)

## Known Limitations

- OCR accuracy depends on image quality
- PDF size limit is strict (2MB)
- English language only for OCR
- No cloud storage (local only)
- No user authentication
