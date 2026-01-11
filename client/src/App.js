import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import ImageUpload from './components/ImageUpload';
import InvoiceEditor from './components/InvoiceEditor';
import TableView from './components/TableView';
import InteractiveCanvasEditor from './components/InteractiveCanvasEditor';
import { db } from './utils/db';
import { FileText, Upload, Edit, Table, Layout, Download } from 'lucide-react';

function App() {
  const [step, setStep] = useState(1);
  const [images, setImages] = useState([]);
  const [invoiceData, setInvoiceData] = useState([]);
  const [tableData, setTableData] = useState([]);
  const [canvasLayout, setCanvasLayout] = useState(null);
  const [error, setError] = useState(null);

  const saveDraft = useCallback(async () => {
    try {
      await db.drafts.put({
        id: 1,
        images,
        invoiceData,
        tableData,
        canvasLayout,
        step,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  }, [images, invoiceData, tableData, canvasLayout, step]);

  useEffect(() => {
    const loadDraft = async () => {
      try {
        const draft = await db.drafts.get(1);
        if (draft) {
          setImages(draft.images || []);
          setInvoiceData(draft.invoiceData || []);
          setTableData(draft.tableData || []);
          setCanvasLayout(draft.canvasLayout || null);
          setStep(draft.step || 1);
        }
      } catch (error) {
        console.error('Failed to load draft:', error);
      }
    };
    loadDraft();
  }, []);

  useEffect(() => {
    if (images.length > 0 || invoiceData.length > 0) {
      saveDraft();
    }
  }, [images, invoiceData, tableData, canvasLayout, saveDraft]);

  const handleImagesUploaded = (uploadedImages) => {
    setImages(uploadedImages);
    setStep(2);
  };

  const handleDataExtracted = (data) => {
    setInvoiceData(data);
    setStep(3);
  };

  const handleTableGenerated = (data) => {
    setTableData(data);
    setStep(4);
  };

  const handleCanvasReady = (layout) => {
    setCanvasLayout(layout);
  };

  const resetApp = () => {
    setStep(1);
    setImages([]);
    setInvoiceData([]);
    setTableData([]);
    setCanvasLayout(null);
    setError(null);
    db.drafts.clear();
  };

  const steps = [
    { number: 1, name: 'Upload', icon: Upload },
    { number: 2, name: 'Extract', icon: FileText },
    { number: 3, name: 'Edit', icon: Edit },
    { number: 4, name: 'Table', icon: Table },
    { number: 5, name: 'Canvas', icon: Layout },
    { number: 6, name: 'Export', icon: Download }
  ];

  return (
    <div className="App">
      <header className="app-header">
        <div className="container">
          <h1>
            <FileText size={32} />
            Invoice PDF Generator
          </h1>
          <p>Upload, Extract, Edit, and Export Invoice PDFs</p>
        </div>
      </header>

      <div className="progress-steps">
        <div className="container">
          {steps.map((s, index) => (
            <div
              key={s.number}
              className={`step ${step >= s.number ? 'active' : ''} ${step === s.number ? 'current' : ''}`}
            >
              <div className="step-icon">
                <s.icon size={20} />
              </div>
              <span className="step-name">{s.name}</span>
              {index < steps.length - 1 && <div className="step-line" />}
            </div>
          ))}
        </div>
      </div>

      <main className="app-main">
        <div className="container">
          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
              <button onClick={() => setError(null)} className="close-btn">×</button>
            </div>
          )}

          {step === 1 && (
            <ImageUpload onImagesUploaded={handleImagesUploaded} setError={setError} />
          )}

          {step === 2 && (
            <InvoiceEditor
              images={images}
              onDataExtracted={handleDataExtracted}
              setError={setError}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && invoiceData.length > 0 && (
            <TableView
              invoiceData={invoiceData}
              onTableGenerated={handleTableGenerated}
              setError={setError}
              onBack={() => setStep(2)}
            />
          )}

          {step === 4 && tableData.length > 0 && (
            <InteractiveCanvasEditor
              images={images}
              tableData={tableData}
              onCanvasReady={handleCanvasReady}
              setError={setError}
              onBack={() => setStep(3)}
              onReset={resetApp}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container">
          <p>© 2024 Invoice PDF Generator | Max PDF Size: 2MB</p>
          {(step > 1) && (
            <button onClick={resetApp} className="btn btn-secondary btn-sm">
              Start Over
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

export default App;
