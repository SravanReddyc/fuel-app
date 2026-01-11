import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { uploadImages } from '../utils/api';
import './ImageUpload.css';

function ImageUpload({ onImagesUploaded, setError }) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const isValid = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
      if (!isValid) {
        setError(`Invalid file type: ${file.name}. Only JPG, JPEG, and PNG are allowed.`);
      }
      return isValid;
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviews(prev => [...prev, {
          file,
          url: reader.result
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError('Please select at least one image');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const result = await uploadImages(selectedFiles);
      onImagesUploaded(result.files);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="image-upload card">
      <h2>
        <Upload size={24} />
        Upload Invoice Images
      </h2>
      <p className="subtitle">Select one or more invoice images to process</p>

      <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
        <ImageIcon size={48} />
        <p>Click to select images or drag and drop</p>
        <span className="file-types">JPG, JPEG, PNG (Max 10MB each)</span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/jpg,image/png"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
      </div>

      {previews.length > 0 && (
        <div className="preview-grid">
          {previews.map((preview, index) => (
            <div key={index} className="preview-item">
              <img src={preview.url} alt={`Preview ${index + 1}`} />
              <button
                className="remove-btn"
                onClick={() => removeFile(index)}
                title="Remove"
              >
                <X size={16} />
              </button>
              <div className="file-name">{preview.file.name}</div>
            </div>
          ))}
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="upload-actions">
          <p className="file-count">{selectedFiles.length} file(s) selected</p>
          <button
            className="btn btn-primary"
            onClick={handleUpload}
            disabled={uploading}
          >
            {uploading ? (
              <>
                <div className="spinner" style={{ width: 20, height: 20 }} />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={20} />
                Upload & Continue
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default ImageUpload;
