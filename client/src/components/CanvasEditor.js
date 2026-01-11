import React, { useState, useEffect, useRef, useCallback } from 'react';
import { fabric } from 'fabric';
import { Layout, Download, ArrowLeft, Loader, Info } from 'lucide-react';
import { generatePDF, estimatePDFSize } from '../utils/api';
import './CanvasEditor.css';

function CanvasEditor({ images, tableData, onCanvasReady, setError, onBack, onReset }) {
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const isInitializing = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState(null);

  const estimateSize = useCallback(async () => {
    try {
      const result = await estimatePDFSize(images);
      setEstimatedSize(result);
    } catch (error) {
      console.error('Size estimation failed:', error);
    }
  }, [images]);

  const loadImages = useCallback(async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) {
      console.error('Canvas not initialized');
      return;
    }

    console.log('Loading images:', images);
    setLoadingImages(true);
    canvas.clear();

    let currentYOffset = 50;
    const maxWidth = 700;

    for (let i = 0; i < images.length; i++) {
      const imgPath = `http://localhost:5000/${images[i].path}`;
      console.log(`Loading image ${i}:`, imgPath);
      const yPos = currentYOffset;
      
      try {
        // eslint-disable-next-line no-loop-func
        const height = await Promise.race([
          new Promise((resolve, reject) => {
            fabric.Image.fromURL(imgPath, (img, error) => {
              if (error) {
                console.error(`Error loading image from ${imgPath}:`, error);
                reject(error);
                return;
              }
              
              if (!img) {
                console.error(`Failed to load image from ${imgPath} - img is null`);
                reject(new Error('Failed to load image - img is null'));
                return;
              }

              console.log(`Image ${i} loaded successfully, dimensions:`, img.width, 'x', img.height);
              const scale = Math.min(maxWidth / img.width, 1);
              img.scale(scale);

              img.set({
                left: 50,
                top: yPos,
                selectable: true,
                hasControls: true,
                hasBorders: true
              });

              canvas.add(img);
              resolve(img.height * scale);
            }, { crossOrigin: 'anonymous' });
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Image load timeout')), 10000)
          )
        ]);
        
        currentYOffset += height + 30;
      } catch (error) {
        console.error(`Failed to load image ${i}:`, error);
        setError(`Failed to load image ${i + 1}: ${error.message}`);
      }
    }

    console.log('All images loaded, rendering canvas');
    canvas.renderAll();
    setLoadingImages(false);
    estimateSize();
  }, [images, estimateSize, setError]);

  useEffect(() => {
    let mounted = true;
    
    // Wait for component to mount and DOM to be ready
    const timer = setTimeout(() => {
      if (mounted && !fabricCanvasRef.current && !isInitializing.current) {
        console.log('Starting canvas initialization...');
        initCanvas();
      }
    }, 300);

    return () => {
      mounted = false;
      clearTimeout(timer);
      
      if (fabricCanvasRef.current) {
        try {
          console.log('Disposing canvas...');
          fabricCanvasRef.current.clear();
          fabricCanvasRef.current.dispose();
        } catch (e) {
          console.error('Error disposing canvas:', e);
        }
        fabricCanvasRef.current = null;
      }
      isInitializing.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fabricCanvasRef.current && images.length > 0 && !loading) {
      loadImages();
    }
  }, [images, loadImages, loading]);

  const initCanvas = () => {
    if (isInitializing.current || fabricCanvasRef.current) {
      console.log('Canvas already initializing or initialized');
      return;
    }

    isInitializing.current = true;
    const canvasElement = document.getElementById('invoice-canvas');
    
    if (!canvasElement) {
      console.error('Canvas element not found in DOM');
      isInitializing.current = false;
      setTimeout(initCanvas, 100);
      return;
    }

    try {
      console.log('Initializing canvas element:', canvasElement);
      
      // Verify canvas can get context
      const ctx = canvasElement.getContext('2d');
      if (!ctx) {
        console.error('Failed to get 2D context');
        setError('Canvas context not available');
        isInitializing.current = false;
        return;
      }
      
      console.log('Canvas context obtained successfully');
      
      const canvas = new fabric.Canvas('invoice-canvas', {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        renderOnAddRemove: true,
        selection: true
      });

      fabricCanvasRef.current = canvas;
      isInitializing.current = false;
      console.log('Fabric canvas initialized successfully');
      setLoading(false);
    } catch (error) {
      console.error('Failed to initialize canvas:', error);
      setError('Failed to initialize canvas editor: ' + error.message);
      isInitializing.current = false;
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
        Canvas Editor & PDF Export
      </h2>
      <p className="subtitle">Arrange your invoice images and generate the final PDF</p>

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
        {loading && (
          <div className="canvas-loading">
            <Loader className="spin" size={48} />
            <p>Initializing canvas...</p>
          </div>
        )}
        {loadingImages && !loading && (
          <div className="canvas-loading" style={{ position: 'absolute', zIndex: 10, background: 'rgba(249, 250, 251, 0.9)' }}>
            <Loader className="spin" size={48} />
            <p>Loading images onto canvas...</p>
          </div>
        )}
        <canvas 
          id="invoice-canvas"
          ref={canvasRef} 
          width="800" 
          height="600"
          style={{ 
            visibility: loading ? 'hidden' : 'visible',
            display: 'block'
          }} 
        />
      </div>

      <div className="canvas-instructions">
        <h3>Instructions:</h3>
        <ul>
          <li>Click and drag images to reposition them</li>
          <li>Use corner handles to resize images</li>
          <li>Rotate images using the rotation handle</li>
          <li>Delete selected image with Delete/Backspace key</li>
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
          disabled={generating || loading}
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

export default CanvasEditor;
