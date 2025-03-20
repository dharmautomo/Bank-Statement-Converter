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
      className={`card p-8 text-center cursor-pointer ${isDragActive ? 'border-primary/50 bg-primary/5 ring-2 ring-primary/20' : 'hover:border-primary/30 hover:bg-gray-50'} transition-all`}
    >
      <input {...getInputProps()} />
      
      <div className="flex flex-col items-center">
        <div className="bg-gray-100 p-4 rounded-full text-primary mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"></path>
          </svg>
        </div>
        
        <h3 className="font-semibold text-xl text-neutral-800 mb-2">Drop PDF Files Here</h3>
        <p className="text-neutral-600 mb-6 max-w-md">Supports BCA bank statement PDF files (10MB max)</p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
          <button 
            type="button"
            className="primary-button flex-1 justify-center"
            onClick={(e) => {
              e.stopPropagation();
              const input = document.querySelector('input[type="file"]');
              if (input) (input as HTMLInputElement).click();
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Select Files
          </button>
          
          <div className="secondary-button flex-1 justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="9" y1="15" x2="15" y2="15"/>
            </svg>
            PDF Only
          </div>
        </div>
      </div>
    </div>
  );
}
