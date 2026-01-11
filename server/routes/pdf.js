const express = require('express');
const router = express.Router();
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

const MAX_PDF_SIZE = 2 * 1024 * 1024;

const compressImage = async (imagePath, quality = 80) => {
  const buffer = await fs.readFile(imagePath);
  return await sharp(buffer)
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
};

const optimizeImageForPDF = async (imagePath, targetSize) => {
  let quality = 80;
  let compressed = await compressImage(imagePath, quality);

  while (compressed.length > targetSize && quality > 20) {
    quality -= 10;
    compressed = await compressImage(imagePath, quality);
  }

  return compressed;
};

router.post('/generate', async (req, res) => {
  try {
    const { images, tableData, canvasLayout } = req.body;

    if (!images || images.length === 0) {
      return res.status(400).json({ error: 'No images provided' });
    }

    const pdfDoc = await PDFDocument.create();
    const estimatedSizePerImage = MAX_PDF_SIZE / images.length;

    // If canvas layout is provided, use it; otherwise use default layout
    if (canvasLayout && canvasLayout.length > 0) {
      console.log('Using canvas layout for PDF generation with multi-page support');
      
      const PAGE_WIDTH = 595;
      const PAGE_HEIGHT = 842;
      const MARGIN = 50;
      const USABLE_HEIGHT = PAGE_HEIGHT - (2 * MARGIN);
      
      let currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      let currentYPosition = MARGIN; // Track position from top of page
      
      // Canvas is 800x600+ in the frontend, scale to fit PDF page
      const canvasWidth = 800;
      const pdfScale = (PAGE_WIDTH - 100) / canvasWidth;
      
      for (let i = 0; i < images.length; i++) {
        const imageData = images[i];
        const layout = canvasLayout[i];
        
        if (!layout) continue;
        
        const imagePath = imageData.path.startsWith('uploads') 
          ? path.join(__dirname, '..', '..', imageData.path)
          : imageData.path;
        
        let imageBuffer;
        try {
          // First, read the original image
          const originalBuffer = await fs.readFile(imagePath);
          
          // If image is cropped, apply cropping before optimization
          if (layout.clipPath) {
            console.log(`Image ${i} is cropped, applying crop with sharp`);
            const metadata = await sharp(originalBuffer).metadata();
            
            // Calculate crop coordinates in pixels
            const cropLeft = Math.max(0, Math.floor(layout.clipPath.left));
            const cropTop = Math.max(0, Math.floor(layout.clipPath.top));
            const cropWidth = Math.min(metadata.width - cropLeft, Math.floor(layout.clipPath.width));
            const cropHeight = Math.min(metadata.height - cropTop, Math.floor(layout.clipPath.height));
            
            // Apply crop using sharp
            imageBuffer = await sharp(originalBuffer)
              .extract({
                left: cropLeft,
                top: cropTop,
                width: cropWidth,
                height: cropHeight
              })
              .jpeg({ quality: 80, mozjpeg: true })
              .toBuffer();
          } else {
            // No crop, just optimize
            imageBuffer = await optimizeImageForPDF(imagePath, estimatedSizePerImage);
          }
        } catch (error) {
          console.error('Image processing failed:', error);
          imageBuffer = await fs.readFile(imagePath);
        }

        let embeddedImage;
        try {
          embeddedImage = await pdfDoc.embedJpg(imageBuffer);
        } catch (jpgError) {
          try {
            embeddedImage = await pdfDoc.embedPng(imageBuffer);
          } catch (pngError) {
            console.error('Failed to embed image:', pngError);
            continue;
          }
        }

        // Calculate image dimensions
        let imgWidth, imgHeight;
        if (layout.clipPath) {
          // For cropped images, use the clip dimensions
          imgWidth = layout.clipPath.width * layout.scaleX * pdfScale;
          imgHeight = layout.clipPath.height * layout.scaleY * pdfScale;
        } else {
          imgWidth = layout.width * layout.scaleX * pdfScale;
          imgHeight = layout.height * layout.scaleY * pdfScale;
        }
        
        const x = layout.left * pdfScale + MARGIN;
        
        // Check if image fits on current page
        if (currentYPosition + imgHeight > USABLE_HEIGHT && currentYPosition > MARGIN) {
          // Create new page if image doesn't fit
          console.log(`Image ${i} doesn't fit, creating new page`);
          currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
          currentYPosition = MARGIN;
        }
        
        // PDF coordinates are bottom-up, so convert from top position
        const y = PAGE_HEIGHT - currentYPosition - imgHeight - MARGIN;

        const drawOptions = {
          x: x,
          y: y,
          width: imgWidth,
          height: imgHeight
        };
        
        // Only add rotation if angle is not zero
        if (layout.angle && layout.angle !== 0) {
          drawOptions.rotate = { degrees: -layout.angle };
        }

        currentPage.drawImage(embeddedImage, drawOptions);
        
        // Update Y position for next image
        currentYPosition += imgHeight + 20; // 20px spacing between images
      }
    } else {
      // Default layout - one image per page
      console.log('Using default layout (one image per page)');
      
      for (const imageData of images) {
        const imagePath = imageData.path.startsWith('uploads') 
          ? path.join(__dirname, '..', '..', imageData.path)
          : imageData.path;
        
        let imageBuffer;
        try {
          imageBuffer = await optimizeImageForPDF(imagePath, estimatedSizePerImage);
        } catch (error) {
          console.error('Image optimization failed:', error);
          imageBuffer = await fs.readFile(imagePath);
        }

        let embeddedImage;
        try {
          embeddedImage = await pdfDoc.embedJpg(imageBuffer);
        } catch (jpgError) {
          try {
            embeddedImage = await pdfDoc.embedPng(imageBuffer);
          } catch (pngError) {
            console.error('Failed to embed image:', pngError);
            continue;
          }
        }

        const page = pdfDoc.addPage([595, 842]);
        const { width, height } = page.getSize();

        const imgDims = embeddedImage.scale(1);
        let imgWidth = imgDims.width;
        let imgHeight = imgDims.height;

        const maxWidth = width - 100;
        const maxHeight = height - 100;

        if (imgWidth > maxWidth || imgHeight > maxHeight) {
          const scale = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
          imgWidth *= scale;
          imgHeight *= scale;
        }

        const x = (width - imgWidth) / 2;
        const y = (height - imgHeight) / 2;

        page.drawImage(embeddedImage, {
          x: x,
          y: y,
          width: imgWidth,
          height: imgHeight
        });
      }
    }

    const pdfBytes = await pdfDoc.save();
    const pdfSize = pdfBytes.length;

    if (pdfSize > MAX_PDF_SIZE) {
      return res.status(400).json({
        error: 'PDF size exceeds 2MB limit',
        size: pdfSize,
        maxSize: MAX_PDF_SIZE,
        message: `Generated PDF is ${(pdfSize / 1024 / 1024).toFixed(2)}MB. Please reduce the number of images or adjust image quality.`
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=invoice-summary.pdf');
    res.setHeader('Content-Length', pdfBytes.length);
    res.send(Buffer.from(pdfBytes));

  } catch (error) {
    console.error('PDF Generation Error:', error);
    res.status(500).json({ error: 'PDF generation failed: ' + error.message });
  }
});

router.post('/estimate-size', async (req, res) => {
  try {
    const { images } = req.body;

    if (!images || images.length === 0) {
      return res.status(400).json({ error: 'No images provided' });
    }

    let totalSize = 50000;

    for (const imageData of images) {
      const imagePath = imageData.path.startsWith('uploads') 
        ? path.join(__dirname, '..', '..', imageData.path)
        : imageData.path;
      const stats = await fs.stat(imagePath);
      totalSize += stats.size * 0.7;
    }

    res.json({
      estimatedSize: Math.round(totalSize),
      maxSize: MAX_PDF_SIZE,
      withinLimit: totalSize <= MAX_PDF_SIZE
    });

  } catch (error) {
    console.error('Size estimation error:', error);
    res.status(500).json({ error: 'Size estimation failed: ' + error.message });
  }
});

module.exports = router;
