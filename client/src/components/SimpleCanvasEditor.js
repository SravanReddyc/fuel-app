import React, { useState, useEffect, useRef } from 'react';
import { fabric } from 'fabric';
import { Layout, Download, ArrowLeft, Loader, Info } from 'lucide-react';
import { generatePDF, estimatePDFSize } from '../utils/api';
import './CanvasEditor.css';

function SimpleCanvasEditor({ images, tableData, onCanvasReady, setError, onBack, onReset }) {
  const canvasContainerRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loadingImages, setLoadingImages] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState(null);

  useEffect(() => {
    let mounted = true;
    let timeoutId;

    const initializeCanvas = async () => {
      try {
        // Wait for React to finish rendering
        timeoutId = setTimeout(() => {
          if (!mounted) return;

          const canvasEl = document.getElementById('invoice-canvas');
          if (!canvasEl) {
            console.error('Canvas element not found');
            return;
          }

          const ctx = canvasEl.getContext('2d');
          if (!ctx) {
            console.error('Cannot get canvas context');
            setError('Failed to initialize canvas - browser may not support HTML5 canvas');
            return;
          }

          console.log('Creating Fabric canvas...');
          
          try {
            const fabricCanvas = new fabric.Canvas('invoice-canvas', {
              width: 800,
              height: 600,
              backgroundColor: '#ffffff',
              renderOnAddRemove: false
            });

            fabricCanvasRef.current = fabricCanvas;
            setCanvasReady(true);
            console.log('Canvas ready!');

            if (images.length > 0) {
              setTimeout(() => {
                if (mounted && fabricCanvasRef.current) {
                  loadImagesToCanvas(fabricCanvasRef.current);
                }
              }, 100);
            }
          } catch (fabricError) {
            console.error('Fabric.js initialization error:', fabricError);
            setError('Failed to create Fabric canvas: ' + fabricError.message);
          }
        }, 600);
      } catch (error) {
        console.error('Canvas initialization error:', error);
        setError('Failed to initialize canvas: ' + error.message);
      }
    };

    initializeCanvas();

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      
      if (fabricCanvasRef.current) {
        try {
          fabricCanvasRef.current.clear();
          fabricCanvasRef.current.dispose();
        } catch (e) {
          console.error('Error disposing canvas:', e);
        }
        fabricCanvasRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadImagesToCanvas = async (canvas) => {
    if (!canvas) {
      console.error('Canvas not available for loading images');
      return;
    }

    setLoadingImages(true);
    console.log('Loading images to canvas:', images);

    let currentYOffset = 50;
    const maxWidth = 700;
    let loadedCount = 0;

    for (let i = 0; i < images.length; i++) {
      const imgUrl = `http://localhost:5000/${images[i].path}`;
      console.log(`Loading image ${i}: ${imgUrl}`);
      const yPos = currentYOffset;

      try {
        const height = await new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          
          img.onload = () => {
            try {
              fabric.Image.fromURL(imgUrl, (fabricImg) => {
                if (!fabricImg) {
                  reject(new Error('Failed to create fabric image'));
                  return;
                }

                const scale = Math.min(maxWidth / fabricImg.width, 1);
                fabricImg.scale(scale);
                fabricImg.set({
                  left: 50,
                  top: yPos,
                  selectable: true,
                  hasControls: true,
                  hasBorders: true
                });

                canvas.add(fabricImg);
                const imgHeight = fabricImg.height * scale;
                console.log(`Image ${i} added to canvas at y=${yPos}`);
                resolve(imgHeight);
              }, { crossOrigin: 'anonymous' });
            } catch (fabricError) {
              console.error(`Fabric error for image ${i}:`, fabricError);
              reject(fabricError);
            }
          };

          img.onerror = (error) => {
            console.error(`Failed to load image ${i}:`, error);
            reject(error);
          };

          img.src = imgUrl;
        });

        currentYOffset += height + 30;
        loadedCount++;
      } catch (error) {
        console.error(`Error loading image ${i}:`, error);
        setError(`Failed to load image ${i + 1}: ${error.message}`);
      }
    }

    console.log(`Loaded ${loadedCount} of ${images.length} images`);
    
    if (loadedCount > 0 && canvas) {
      try {
        canvas.renderAll();
        console.log('Canvas rendered successfully');
      } catch (renderError) {
        console.error('Error rendering canvas:', renderError);
        setError('Failed to render canvas');
      }
    }

    setLoadingImages(false);
    estimatePDFSizeFunc();
  };

  const estimatePDFSizeFunc = async () => {
    try {
      const result = await estimatePDFSize(images);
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

      <div className="canvas-container" ref={canvasContainerRef}>
        {!canvasReady && (
          <div className="canvas-loading">
            <Loader className="spin" size={48} />
            <p>Initializing canvas...</p>
          </div>
        )}
        {loadingImages && canvasReady && (
          <div className="canvas-loading" style={{ position: 'absolute', zIndex: 10, background: 'rgba(249, 250, 251, 0.9)' }}>
            <Loader className="spin" size={48} />
            <p>Loading images onto canvas...</p>
          </div>
        )}
        <canvas 
          id="invoice-canvas"
          width="800" 
          height="600"
          style={{ 
            visibility: canvasReady ? 'visible' : 'hidden',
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

export default SimpleCanvasEditor;
