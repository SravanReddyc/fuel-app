import React, { useState, useEffect } from 'react';
import { processOCR } from '../utils/api';
import { FileText, Loader, CheckCircle, AlertCircle, ArrowLeft, Image as ImageIcon, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import './InvoiceEditor.css';

function InvoiceEditor({ images, onDataExtracted, setError, onBack }) {
  const [processing, setProcessing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [invoiceData, setInvoiceData] = useState([]);
  const [zoomLevels, setZoomLevels] = useState({});

  useEffect(() => {
    if (images.length > 0 && invoiceData.length === 0) {
      processAllImages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  const processAllImages = async () => {
    setProcessing(true);
    setError(null);

    const results = [];

    for (let i = 0; i < images.length; i++) {
      setCurrentIndex(i);
      try {
        const result = await processOCR(images[i].path, true);
        results.push({
          imageId: i,
          imagePath: images[i].path,
          filename: images[i].originalname,
          date: result.extractedData.date.value || '',
          dateConfidence: result.extractedData.date.level || 'low',
          invoiceNumber: result.extractedData.invoiceNumber.value || '',
          invoiceNumberConfidence: result.extractedData.invoiceNumber.level || 'low',
          amount: result.extractedData.amount.value || '',
          amountConfidence: result.extractedData.amount.level || 'low',
          rawText: result.text
        });
      } catch (error) {
        console.error(`OCR failed for image ${i}:`, error);
        results.push({
          imageId: i,
          imagePath: images[i].path,
          filename: images[i].originalname,
          date: '',
          dateConfidence: 'low',
          invoiceNumber: '',
          invoiceNumberConfidence: 'low',
          amount: '',
          amountConfidence: 'low',
          error: true
        });
      }
    }

    setInvoiceData(results);
    setProcessing(false);
  };

  const handleFieldChange = (index, field, value) => {
    const updated = [...invoiceData];
    updated[index][field] = value;
    setInvoiceData(updated);
  };

  const handleZoomIn = (index) => {
    setZoomLevels(prev => ({
      ...prev,
      [index]: Math.min((prev[index] || 1) + 0.25, 3)
    }));
  };

  const handleZoomOut = (index) => {
    setZoomLevels(prev => ({
      ...prev,
      [index]: Math.max((prev[index] || 1) - 0.25, 0.5)
    }));
  };

  const handleZoomReset = (index) => {
    setZoomLevels(prev => ({
      ...prev,
      [index]: 1
    }));
  };

  const handleContinue = () => {
    const hasData = invoiceData.some(inv => inv.date || inv.invoiceNumber || inv.amount);
    if (!hasData) {
      setError('Please enter data for at least one invoice');
      return;
    }
    onDataExtracted(invoiceData);
  };

  if (processing) {
    return (
      <div className="invoice-editor card">
        <h2>
          <Loader className="spin" size={24} />
          Processing Invoices
        </h2>
        <p className="subtitle">Extracting data from your invoices using OCR...</p>
        
        <div className="processing-status">
          <div className="progress-bar">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${((currentIndex + 1) / images.length) * 100}%` }}
            />
          </div>
          <p>Processing image {currentIndex + 1} of {images.length}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="invoice-editor card">
      <h2>
        <FileText size={24} />
        Review & Edit Invoice Data
      </h2>
      <p className="subtitle">
        Review extracted data and make corrections. Color indicates confidence level.
      </p>

      <div className="confidence-legend">
        <div className="legend-item">
          <span className="legend-color confidence-high"></span>
          High Confidence
        </div>
        <div className="legend-item">
          <span className="legend-color confidence-medium"></span>
          Medium Confidence
        </div>
        <div className="legend-item">
          <span className="legend-color confidence-low"></span>
          Low Confidence
        </div>
      </div>

      <div className="invoice-list">
        {invoiceData.map((invoice, index) => (
          <div key={index} className="invoice-item">
            <div className="invoice-header">
              <h3>Invoice {index + 1}</h3>
              <span className="filename">{invoice.filename}</span>
              {invoice.error && (
                <span className="error-badge">
                  <AlertCircle size={16} />
                  OCR Failed
                </span>
              )}
            </div>

            <div className="invoice-content">
              <div className="invoice-preview">
                <div className="preview-header">
                  <ImageIcon size={16} />
                  <span>Invoice Image</span>
                  <div className="zoom-controls">
                    <button 
                      className="zoom-btn"
                      onClick={() => handleZoomOut(index)}
                      disabled={zoomLevels[index] <= 0.5}
                      title="Zoom Out"
                    >
                      <ZoomOut size={16} />
                    </button>
                    <span className="zoom-level">
                      {Math.round((zoomLevels[index] || 1) * 100)}%
                    </span>
                    <button 
                      className="zoom-btn"
                      onClick={() => handleZoomIn(index)}
                      disabled={zoomLevels[index] >= 3}
                      title="Zoom In"
                    >
                      <ZoomIn size={16} />
                    </button>
                    <button 
                      className="zoom-btn"
                      onClick={() => handleZoomReset(index)}
                      title="Reset Zoom"
                    >
                      <Maximize2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="image-container">
                  <img 
                    src={`http://localhost:5000/${invoice.imagePath}`}
                    alt={`Invoice ${index + 1}`}
                    className="invoice-image"
                    style={{ transform: `scale(${zoomLevels[index] || 1})` }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  <div className="image-error" style={{ display: 'none' }}>
                    <AlertCircle size={24} />
                    <span>Failed to load image</span>
                  </div>
                </div>
              </div>

              <div className="invoice-fields">
                <div className="field-group">
                  <label>Date</label>
                  <input
                    type="text"
                    className={`input confidence-${invoice.dateConfidence}`}
                    value={invoice.date}
                    onChange={(e) => handleFieldChange(index, 'date', e.target.value)}
                    placeholder="MM/DD/YYYY"
                  />
                </div>

                <div className="field-group">
                  <label>Invoice Number</label>
                  <input
                    type="text"
                    className={`input confidence-${invoice.invoiceNumberConfidence}`}
                    value={invoice.invoiceNumber}
                    onChange={(e) => handleFieldChange(index, 'invoiceNumber', e.target.value)}
                    placeholder="INV-12345"
                  />
                </div>

                <div className="field-group">
                  <label>Amount ($)</label>
                  <input
                    type="text"
                    className={`input confidence-${invoice.amountConfidence}`}
                    value={invoice.amount}
                    onChange={(e) => handleFieldChange(index, 'amount', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="editor-actions">
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={20} />
          Back
        </button>
        <button className="btn btn-primary" onClick={handleContinue}>
          <CheckCircle size={20} />
          Continue to Table
        </button>
      </div>
    </div>
  );
}

export default InvoiceEditor;
