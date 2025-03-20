import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useToast } from "@/hooks/use-toast";
import { nanoid } from 'nanoid';
import { apiRequest } from '@/lib/queryClient';
import { type UploadingFile } from '@shared/schema';

interface FileUploadProps {
  onFilesAdded: (newFiles: UploadingFile[]) => void;
}

export default function FileUpload({ onFilesAdded }: FileUploadProps) {
  const { toast } = useToast();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Filter only PDF files
    const pdfFiles = acceptedFiles.filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length !== acceptedFiles.length) {
      toast({
        title: "Invalid file format",
        description: "Only PDF files are accepted",
        variant: "destructive"
      });
    }
    
    if (pdfFiles.length === 0) return;
    
    // Create uploading file objects
    const newFiles: UploadingFile[] = pdfFiles.map(file => ({
      id: nanoid(),
      file,
      status: 'ready',
      progress: 0
    }));
    
    onFilesAdded(newFiles);
  }, [onFilesAdded, toast]);
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  return (
    <div 
      {...getRootProps()} 
      className={`bg-white border-2 border-dashed ${isDragActive ? 'border-primary bg-primary/5' : 'border-neutral-300'} rounded-lg p-6 text-center cursor-pointer hover:bg-neutral-50 transition mb-6`}
    >
      <input {...getInputProps()} />
      
      <span className="material-icons text-primary text-4xl mb-2">upload_file</span>
      <h3 className="font-medium text-lg mb-1">Drop files here or click to browse</h3>
      <p className="text-neutral-500 text-sm mb-4">Supports PDF bank statements from BCA</p>
      
      <button 
        type="button"
        className="bg-primary hover:bg-primary/90 text-white px-6 py-2 rounded-md font-medium text-sm transition focus:outline-none focus:ring-2 focus:ring-primary/50"
        onClick={(e) => {
          e.stopPropagation();
          const input = document.querySelector('input[type="file"]');
          if (input) (input as HTMLInputElement).click();
        }}
      >
        Select Files
      </button>
    </div>
  );
}
