import React, { useState, useEffect, useRef } from 'react';
import { Layout, Download, ArrowLeft, Loader, Info } from 'lucide-react';
import { generatePDF, estimatePDFSize as estimatePDFSizeAPI } from '../utils/api';
import './CanvasEditor.css';

function BasicCanvasEditor({ images, tableData, onCanvasReady, setError, onBack, onReset }) {
  const canvasRef = useRef(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loadedImages, setLoadedImages] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState(null);

  useEffect(() => {
    loadAllImages();
  }, [images]);

  useEffect(() => {
    if (loadedImages.length > 0 && canvasRef.current) {
      drawImagesToCanvas();
      estimatePDFSize();
    }
  }, [loadedImages]);

  const loadAllImages = async () => {
    console.log('Loading images:', images);
    const imagePromises = images.map((img, index) => {
      return new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        
        image.onload = () => {
          console.log(`Image ${index} loaded:`, img.path);
          resolve({ image, index, path: img.path });
        };
        
        image.onerror = (error) => {
          console.error(`Failed to load image ${index}:`, error);
          reject(error);
        };
        
        image.src = `http://localhost:5000/${img.path}`;
      });
    });

    try {
      const loaded = await Promise.all(imagePromises);
      setLoadedImages(loaded);
      setCanvasReady(true);
    } catch (error) {
      console.error('Error loading images:', error);
      setError('Failed to load some images');
    }
  };

  const drawImagesToCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Cannot get canvas context');
      return;
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let yOffset = 50;
    const maxWidth = 700;

    loadedImages.forEach(({ image }, index) => {
      const scale = Math.min(maxWidth / image.width, 1);
      const scaledWidth = image.width * scale;
      const scaledHeight = image.height * scale;

      ctx.drawImage(image, 50, yOffset, scaledWidth, scaledHeight);
      
      ctx.strokeStyle = '#667eea';
      ctx.lineWidth = 2;
      ctx.strokeRect(50, yOffset, scaledWidth, scaledHeight);

      yOffset += scaledHeight + 30;
    });

    console.log('Images drawn to canvas');
  };

  const estimatePDFSize = async () => {
    try {
      const result = await estimatePDFSizeAPI(images);
      setEstimatedSize(result);
    } catch (error) {
      console.error('Size estimation failed:', error);
    }
  };

  const handleGeneratePDF = async () => {
    setGenerating(true);
    setError(null);

    try {
      const pdfBlob = await generatePDF(images, tableData, null);
      
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-summary-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setTimeout(() => {
        if (window.confirm('PDF generated successfully! Would you like to start over with new invoices?')) {
          onReset();
        }
      }, 500);
    } catch (error) {
      if (error.response?.data?.error) {
        setError(error.response.data.message || error.response.data.error);
      } else {
        setError('Failed to generate PDF. Please try again.');
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="canvas-editor card">
      <h2>
        <Layout size={24} />
        Canvas Preview & PDF Export
      </h2>
      <p className="subtitle">Preview your invoice images and generate the final PDF</p>

      {estimatedSize && (
        <div className={`size-info ${estimatedSize.withinLimit ? 'success' : 'warning'}`}>
          <Info size={20} />
          <div>
            <strong>Estimated PDF Size:</strong> {(estimatedSize.estimatedSize / 1024 / 1024).toFixed(2)} MB
            {!estimatedSize.withinLimit && (
              <span className="warning-text"> - May exceed 2MB limit. Consider reducing images.</span>
            )}
          </div>
        </div>
      )}

      <div className="canvas-container">
        {!canvasReady && (
          <div className="canvas-loading">
            <Loader className="spin" size={48} />
            <p>Loading images...</p>
          </div>
        )}
        <canvas 
          ref={canvasRef}
          id="invoice-canvas"
          width="800" 
          height="600"
          style={{ 
            display: canvasReady ? 'block' : 'none',
            border: '1px solid #d1d5db',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
          }} 
        />
      </div>

      <div className="canvas-instructions">
        <h3>Preview:</h3>
        <ul>
          <li>All invoice images are displayed in order</li>
          <li>Images are automatically scaled to fit</li>
          <li>The PDF will contain all images with the summary table</li>
        </ul>
      </div>

      <div className="canvas-actions">
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={20} />
          Back to Table
        </button>
        <button 
          className="btn btn-primary" 
          onClick={handleGeneratePDF}
          disabled={generating || !canvasReady}
        >
          {generating ? (
            <>
              <Loader className="spin" size={20} />
              Generating PDF...
            </>
          ) : (
            <>
              <Download size={20} />
              Generate & Download PDF
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default BasicCanvasEditor;
