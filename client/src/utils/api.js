import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const uploadImages = async (files) => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('images', file);
  });

  const response = await axios.post(`${API_BASE_URL}/api/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });

  return response.data;
};

export const processOCR = async (imagePath, autoCrop = true) => {
  const response = await axios.post(`${API_BASE_URL}/api/ocr/process`, {
    imagePath,
    autoCrop
  });

  return response.data;
};

export const generatePDF = async (images, tableData, canvasLayout) => {
  const response = await axios.post(`${API_BASE_URL}/api/pdf/generate`, {
    images,
    tableData,
    canvasLayout
  }, {
    responseType: 'blob'
  });

  return response.data;
};

export const estimatePDFSize = async (images) => {
  const response = await axios.post(`${API_BASE_URL}/api/pdf/estimate-size`, {
    images
  });

  return response.data;
};
