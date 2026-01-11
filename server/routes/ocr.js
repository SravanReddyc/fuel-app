const express = require('express');
const router = express.Router();
const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const extractInvoiceData = (text) => {
  const data = {
    date: { value: '', confidence: 0 },
    invoiceNumber: { value: '', confidence: 0 },
    amount: { value: '', confidence: 0 }
  };

  const datePatterns = [
    /\b(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})\b/,
    /\b(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})\b/,
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/i,
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i
  ];

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      data.date.value = match[1];
      data.date.confidence = 0.8;
      break;
    }
  }

  const invoicePatterns = [
    /invoice\s*#?\s*:?\s*([A-Z0-9-]+)/i,
    /inv\s*#?\s*:?\s*([A-Z0-9-]+)/i,
    /bill\s*#?\s*:?\s*([A-Z0-9-]+)/i,
    /#\s*([A-Z0-9-]{3,})/
  ];

  for (const pattern of invoicePatterns) {
    const match = text.match(pattern);
    if (match) {
      data.invoiceNumber.value = match[1];
      data.invoiceNumber.confidence = 0.75;
      break;
    }
  }

  const amountPatterns = [
    /total\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
    /amount\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
    /grand\s*total\s*:?\s*\$?\s*([\d,]+\.?\d{0,2})/i,
    /\$\s*([\d,]+\.\d{2})/,
    /(?:^|\s)([\d,]+\.\d{2})(?:\s|$)/
  ];

  for (const pattern of amountPatterns) {
    const match = text.match(pattern);
    if (match) {
      const cleanAmount = match[1].replace(/,/g, '');
      if (parseFloat(cleanAmount) > 0) {
        data.amount.value = cleanAmount;
        data.amount.confidence = 0.85;
        break;
      }
    }
  }

  return data;
};

const getConfidenceLevel = (confidence) => {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.5) return 'medium';
  return 'low';
};

router.post('/process', async (req, res) => {
  try {
    const { imagePath, autoCrop } = req.body;

    if (!imagePath) {
      return res.status(400).json({ error: 'Image path is required' });
    }

    const fullPath = path.join(__dirname, '..', '..', imagePath);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Image file not found' });
    }

    let processedImagePath = fullPath;

    if (autoCrop) {
      try {
        const image = sharp(fullPath);
        const metadata = await image.metadata();
        
        const croppedBuffer = await image
          .trim({ threshold: 10 })
          .toBuffer();

        const croppedPath = fullPath.replace(/(\.[^.]+)$/, '-cropped$1');
        await sharp(croppedBuffer).toFile(croppedPath);
        processedImagePath = croppedPath;
      } catch (cropError) {
        console.error('Auto-crop failed, using original:', cropError.message);
      }
    }

    const { data: { text, confidence } } = await Tesseract.recognize(
      processedImagePath,
      'eng',
      {
        logger: info => console.log(info)
      }
    );

    const extractedData = extractInvoiceData(text);

    Object.keys(extractedData).forEach(key => {
      extractedData[key].level = getConfidenceLevel(extractedData[key].confidence);
    });

    res.json({
      success: true,
      text: text,
      confidence: confidence,
      extractedData: extractedData,
      processedImagePath: processedImagePath !== fullPath ? processedImagePath.replace(/\\/g, '/') : null
    });

  } catch (error) {
    console.error('OCR Error:', error);
    res.status(500).json({ error: 'OCR processing failed: ' + error.message });
  }
});

module.exports = router;
