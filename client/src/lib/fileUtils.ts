import { nanoid } from 'nanoid';
import { type UploadingFile, fileStatus } from '@shared/schema';

// Generate a unique ID for file objects
export function generateFileId(): string {
  return nanoid();
}

// Format file size to human-readable format
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Check if file is a PDF
export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

// Validate file size (max 10MB)
export function validateFileSize(file: File, maxSizeMB: number = 10): boolean {
  const maxSize = maxSizeMB * 1024 * 1024; // Convert to bytes
  return file.size <= maxSize;
}

// Create a new uploading file object
export function createUploadingFile(file: File): UploadingFile {
  return {
    id: generateFileId(),
    file,
    status: 'ready' as fileStatus,
    progress: 0
  };
}

// Update file upload progress
export function updateFileProgress(
  files: UploadingFile[], 
  fileId: string, 
  progress: number
): UploadingFile[] {
  return files.map(file => 
    file.id === fileId 
      ? { ...file, progress: Math.min(100, progress) } 
      : file
  );
}

// Update file status
export function updateFileStatus(
  files: UploadingFile[],
  fileId: string,
  status: fileStatus,
  error?: string
): UploadingFile[] {
  return files.map(file => 
    file.id === fileId 
      ? { ...file, status, error } 
      : file
  );
}
