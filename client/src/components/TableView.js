import React, { useState, useEffect } from 'react';
import { Table as TableIcon, ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import './TableView.css';

function TableView({ invoiceData, onTableGenerated, setError, onBack }) {
  const [tableData, setTableData] = useState([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const data = invoiceData.map(inv => ({
      date: inv.date,
      invoiceNumber: inv.invoiceNumber,
      amount: inv.amount
    }));
    setTableData(data);
    calculateTotal(data);
  }, [invoiceData]);

  const calculateTotal = (data) => {
    const sum = data.reduce((acc, row) => {
      const amount = parseFloat(row.amount) || 0;
      return acc + amount;
    }, 0);
    setTotal(sum);
  };

  const handleFieldChange = (index, field, value) => {
    const updated = [...tableData];
    updated[index][field] = value;
    setTableData(updated);
    calculateTotal(updated);
  };

  const handleRemoveRow = (index) => {
    const updated = tableData.filter((_, i) => i !== index);
    setTableData(updated);
    calculateTotal(updated);
  };

  const handleContinue = () => {
    if (tableData.length === 0) {
      setError('Table must have at least one row');
      return;
    }
    onTableGenerated(tableData);
  };

  return (
    <div className="table-view card">
      <h2>
        <TableIcon size={24} />
        Invoice Summary Table
      </h2>
      <p className="subtitle">Review and edit the summary table before proceeding to canvas</p>

      <div className="table-container">
        <table className="invoice-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Invoice Number</th>
              <th>Amount ($)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    className="table-input"
                    value={row.date}
                    onChange={(e) => handleFieldChange(index, 'date', e.target.value)}
                    placeholder="MM/DD/YYYY"
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="table-input"
                    value={row.invoiceNumber}
                    onChange={(e) => handleFieldChange(index, 'invoiceNumber', e.target.value)}
                    placeholder="INV-12345"
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="table-input"
                    value={row.amount}
                    onChange={(e) => handleFieldChange(index, 'amount', e.target.value)}
                    placeholder="0.00"
                  />
                </td>
                <td>
                  <button
                    className="icon-btn delete-btn"
                    onClick={() => handleRemoveRow(index)}
                    title="Remove row"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="total-row">
              <td colSpan="2"><strong>Total</strong></td>
              <td><strong>${total.toFixed(2)}</strong></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="table-actions">
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={20} />
          Back
        </button>
        <button className="btn btn-primary" onClick={handleContinue}>
          Continue to Canvas
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}

export default TableView;
