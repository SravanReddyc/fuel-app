import React, { useState, useEffect, useRef } from 'react';
import { fabric } from 'fabric';
import { Layout, Download, ArrowLeft, Loader, Info, Crop, Table } from 'lucide-react';
import { generatePDF, estimatePDFSize as estimatePDFSizeAPI } from '../utils/api';
import './CanvasEditor.css';

function InteractiveCanvasEditor({ images, tableData, onCanvasReady, setError, onBack, onReset }) {
  const canvasContainerRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const canvasIdRef = useRef(`canvas-${Date.now()}`);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loadingImages, setLoadingImages] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState(null);
  const [cropMode, setCropMode] = useState(false);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    let mounted = true;

    const initCanvas = () => {
      if (!mounted || fabricCanvasRef.current) return;

      setTimeout(() => {
        if (!mounted) return;

        const container = canvasContainerRef.current;
        if (!container) {
          console.error('Canvas container not found');
          return;
        }

        try {
          console.log('Creating canvas element...');
          
          // Create canvas element programmatically
          const canvasEl = document.createElement('canvas');
          canvasEl.id = canvasIdRef.current;
          canvasEl.width = 800;
          canvasEl.height = 600;
          container.appendChild(canvasEl);

          console.log('Initializing Fabric.js canvas...');
          
          const canvas = new fabric.Canvas(canvasIdRef.current, {
            width: 800,
            height: 600,
            backgroundColor: '#ffffff',
            selection: true,
            preserveObjectStacking: true
          });

          fabricCanvasRef.current = canvas;
          console.log('Canvas initialized');
          setCanvasReady(true);

          if (images.length > 0) {
            setTimeout(() => {
              if (mounted && fabricCanvasRef.current) {
                loadImages(canvas);
              }
            }, 100);
          }
        } catch (error) {
          console.error('Canvas initialization error:', error);
          setError('Failed to initialize canvas: ' + error.message);
        }
      }, 500);
    };

    initCanvas();

    return () => {
      mounted = false;
      if (fabricCanvasRef.current) {
        try {
          fabricCanvasRef.current.dispose();
        } catch (e) {
          console.error('Error disposing canvas:', e);
        }
        fabricCanvasRef.current = null;
      }
      // Clean up the canvas element
      if (canvasContainerRef.current) {
        canvasContainerRef.current.innerHTML = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadImages = async (canvas) => {
    if (!canvas) return;

    setLoadingImages(true);
    console.log('Loading images to canvas...');

    let yOffset = 50;
    const maxWidth = 700;

    for (let i = 0; i < images.length; i++) {
      const imgUrl = `http://localhost:5000/${images[i].path}`;
      console.log(`Loading image ${i}: ${imgUrl}`);
      const currentY = yOffset;

      try {
        // eslint-disable-next-line no-loop-func
        const height = await new Promise((resolve, reject) => {
          fabric.Image.fromURL(
            imgUrl,
            (img) => {
              if (!img) {
                console.error(`Failed to create fabric image ${i}`);
                reject(new Error('Failed to create image'));
                return;
              }

              const scale = Math.min(maxWidth / img.width, 1);
              img.scale(scale);
              img.set({
                left: 50,
                top: currentY,
                selectable: true,
                hasControls: true,
                hasBorders: true,
                lockRotation: false
              });

              canvas.add(img);
              const imgHeight = img.height * scale;
              console.log(`Image ${i} added to canvas`);
              resolve(imgHeight);
            },
            { crossOrigin: 'anonymous' }
          );
        });
        
        yOffset += height + 30;
      } catch (error) {
        console.error(`Error loading image ${i}:`, error);
        setError(`Failed to load image ${i + 1}`);
      }
    }

    // Adjust canvas height to fit all images
    const totalHeight = yOffset + 50;
    canvas.setHeight(Math.max(600, totalHeight));
    
    canvas.renderAll();
    setLoadingImages(false);
    console.log(`All images loaded. Canvas height: ${canvas.height}`);
    
    // Save canvas layout for PDF generation
    if (onCanvasReady) {
      onCanvasReady(canvas.toJSON());
    }
    
    estimatePDFSize();
  };

  const estimatePDFSize = async () => {
    try {
      const result = await estimatePDFSizeAPI(images);
      setEstimatedSize(result);
    } catch (error) {
      console.error('Size estimation failed:', error);
    }
  };

  const handleCropToggle = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (!cropMode) {
      // Enable crop mode
      const activeObject = canvas.getActiveObject();
      if (!activeObject || activeObject.type !== 'image') {
        setError('Please select an image to crop');
        return;
      }

      // Store reference to the image being cropped
      activeObject.cropTarget = true;

      // Create a cropping rectangle
      const cropRect = new fabric.Rect({
        left: activeObject.left + 20,
        top: activeObject.top + 20,
        width: (activeObject.width * activeObject.scaleX) * 0.6,
        height: (activeObject.height * activeObject.scaleY) * 0.6,
        fill: 'rgba(59, 130, 246, 0.2)',
        stroke: '#3b82f6',
        strokeWidth: 3,
        strokeDashArray: [10, 5],
        selectable: true,
        hasControls: true,
        hasBorders: true,
        lockRotation: true,
        cropRect: true
      });

      canvas.add(cropRect);
      canvas.setActiveObject(cropRect);
      canvas.renderAll();
      setCropMode(true);
    } else {
      // Apply crop
      const cropRect = canvas.getObjects().find(obj => obj.cropRect);
      const targetImage = canvas.getObjects().find(obj => obj.type === 'image' && obj.cropTarget);

      if (cropRect && targetImage) {
        // Calculate crop area relative to the image
        const relativeLeft = (cropRect.left - targetImage.left) / targetImage.scaleX;
        const relativeTop = (cropRect.top - targetImage.top) / targetImage.scaleY;
        const relativeWidth = (cropRect.width * cropRect.scaleX) / targetImage.scaleX;
        const relativeHeight = (cropRect.height * cropRect.scaleY) / targetImage.scaleY;

        // Create a clipPath for the image
        const clipPath = new fabric.Rect({
          left: relativeLeft,
          top: relativeTop,
          width: relativeWidth,
          height: relativeHeight,
          absolutePositioned: false
        });

        targetImage.set({
          clipPath: clipPath
        });

        delete targetImage.cropTarget;
        canvas.remove(cropRect);
        canvas.setActiveObject(targetImage);
        canvas.renderAll();
      }
      setCropMode(false);
    }
  };

  const handleCancelCrop = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const cropRect = canvas.getObjects().find(obj => obj.cropRect);
    const targetImage = canvas.getObjects().find(obj => obj.type === 'image' && obj.cropTarget);
    
    if (cropRect) {
      canvas.remove(cropRect);
    }
    
    if (targetImage) {
      delete targetImage.cropTarget;
      canvas.setActiveObject(targetImage);
    }
    
    canvas.renderAll();
    setCropMode(false);
  };

  const handleGeneratePDF = async () => {
    setGenerating(true);
    setError(null);

    try {
      // Get canvas layout - objects with their positions, scales, and rotations
      const canvas = fabricCanvasRef.current;
      let canvasLayout = null;
      
      if (canvas) {
        const objects = canvas.getObjects().filter(obj => obj.type === 'image');
        canvasLayout = objects.map((obj, index) => {
          const layout = {
            index,
            left: obj.left,
            top: obj.top,
            scaleX: obj.scaleX,
            scaleY: obj.scaleY,
            angle: obj.angle || 0,
            width: obj.width,
            height: obj.height
          };
          
          // Include clipPath data if image is cropped
          if (obj.clipPath) {
            layout.clipPath = {
              left: obj.clipPath.left,
              top: obj.clipPath.top,
              width: obj.clipPath.width,
              height: obj.clipPath.height
            };
          }
          
          return layout;
        });
        console.log('Canvas layout with crop data:', canvasLayout);
      }
      
      const pdfBlob = await generatePDF(images, tableData, canvasLayout);
      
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
        {!canvasReady && (
          <div className="canvas-loading">
            <Loader className="spin" size={48} />
            <p>Initializing canvas...</p>
          </div>
        )}
        {loadingImages && canvasReady && (
          <div className="canvas-loading" style={{ position: 'absolute', zIndex: 10, background: 'rgba(249, 250, 251, 0.9)' }}>
            <Loader className="spin" size={48} />
            <p>Loading images...</p>
          </div>
        )}
        <div 
          ref={canvasContainerRef}
          style={{ display: canvasReady ? 'block' : 'none' }}
        />
      </div>

      <div className="canvas-instructions">
        <h3>Instructions:</h3>
        <ul>
          <li>Click and drag images to reposition them</li>
          <li>Use corner handles to resize images</li>
          <li>Rotate images using the rotation handle (top-middle)</li>
          <li>Select an image and click "Crop Image" to crop it</li>
          <li>Delete selected image with Delete/Backspace key</li>
          <li>Click "Show Table" to view invoice details</li>
        </ul>
      </div>

      <div className="canvas-toolbar">
        <button 
          className={`btn ${cropMode ? 'btn-warning' : 'btn-secondary'}`}
          onClick={handleCropToggle}
          disabled={!canvasReady}
          title="Crop selected image"
        >
          <Crop size={20} />
          {cropMode ? 'Apply Crop' : 'Crop Image'}
        </button>
        {cropMode && (
          <button 
            className="btn btn-secondary"
            onClick={handleCancelCrop}
            title="Cancel crop"
          >
            Cancel
          </button>
        )}
        <button 
          className="btn btn-secondary"
          onClick={() => setShowTable(!showTable)}
          disabled={!canvasReady}
          title="Toggle invoice details table"
        >
          <Table size={20} />
          {showTable ? 'Hide Table' : 'Show Table'}
        </button>
      </div>

      {showTable && tableData && tableData.length > 0 && (
        <div className="invoice-table-view">
          <h3>Invoice Details</h3>
          <table className="invoice-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Invoice Number</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{row.date || '-'}</td>
                  <td>{row.invoiceNumber || '-'}</td>
                  <td>${row.amount || '0.00'}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td colSpan="3"><strong>Total</strong></td>
                <td><strong>${tableData.reduce((sum, row) => sum + parseFloat(row.amount || 0), 0).toFixed(2)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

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

export default InteractiveCanvasEditor;
