import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { ParsedCSVRow } from '../types';

interface FileUploadProps {
  title: string;
  fileType: string;
  onFileUpload: (fileType: string, data: ParsedCSVRow[]) => void;
  acceptedColumns: string[];
  onError?: (message: string) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({
  title,
  fileType,
  onFileUpload,
  acceptedColumns,
  onError
}) => {
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setFileName(file.name);
    setUploadStatus('Processing...');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          const errorMessage = `CSV parsing errors: ${results.errors.map(e => e.message).join('; ')}`;
          setUploadStatus(errorMessage);
          onError?.(errorMessage);
          return;
        }

        const data = results.data as ParsedCSVRow[];
        if (data.length === 0) {
          const errorMessage = 'No data found in file. Please ensure your CSV has data rows.';
          setUploadStatus(errorMessage);
          onError?.(errorMessage);
          return;
        }

        // Validate columns
        const headers = Object.keys(data[0] || {});
        const hasRequiredColumns = acceptedColumns.some(col => 
          headers.some(header => 
            header.toLowerCase().includes(col.toLowerCase())
          )
        );

        if (!hasRequiredColumns) {
          const errorMessage = `Missing required columns. Found: [${headers.join(', ')}]. Expected at least one of: [${acceptedColumns.join(', ')}]`;
          setUploadStatus(errorMessage);
          onError?.(errorMessage);
          return;
        }

        // Additional validation for common issues
        const nonEmptyRows = data.filter(row => 
          Object.values(row).some(value => value !== undefined && value !== null && String(value).trim() !== '')
        );

        if (nonEmptyRows.length === 0) {
          const errorMessage = 'All rows appear to be empty. Please check your CSV data.';
          setUploadStatus(errorMessage);
          onError?.(errorMessage);
          return;
        }

        onFileUpload(fileType, nonEmptyRows);
        setUploadStatus(`✓ Successfully uploaded ${nonEmptyRows.length} valid records`);
      },
      error: (error) => {
        setUploadStatus('Error reading file: ' + error.message);
      }
    });
  }, [fileType, onFileUpload, acceptedColumns]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    multiple: false
  });

  return (
    <div className="file-upload">
      <h3>{title}</h3>
      <div
        {...getRootProps()}
        className={`upload-area ${isDragActive ? 'active' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="upload-content">
          <div className="upload-icon">📄</div>
          {isDragActive ? (
            <p>Drop the CSV file here...</p>
          ) : (
            <div>
              <p>Drag & drop a CSV file here, or click to select</p>
              <p className="upload-hint">Expected columns: {acceptedColumns.join(', ')}</p>
            </div>
          )}
          {fileName && <p className="file-name">File: {fileName}</p>}
          {uploadStatus && (
            <p className={`upload-status ${uploadStatus.startsWith('✓') ? 'success' : 'error'}`}>
              {uploadStatus}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileUpload;