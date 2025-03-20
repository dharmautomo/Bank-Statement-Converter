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
      className={`bg-white border-2 ${isDragActive ? 'border-primary bg-primary/5' : 'border-black'} p-8 text-center cursor-pointer hover:bg-neutral-50 transition`}
    >
      <input {...getInputProps()} />
      
      <div className="flex flex-col items-center">
        <div className="bg-primary p-4 text-white mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"></path>
          </svg>
        </div>
        
        <h3 className="font-bold text-xl uppercase tracking-wider mb-2">Drop PDF Files Here</h3>
        <p className="text-neutral-700 mb-6 max-w-md">Supports BCA bank statement PDF files</p>
        
        <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
          <button 
            type="button"
            className="bauhaus-primary-button py-3 px-6"
            onClick={(e) => {
              e.stopPropagation();
              const input = document.querySelector('input[type="file"]');
              if (input) (input as HTMLInputElement).click();
            }}
          >
            SELECT FILES
          </button>
          
          <div className="border-2 border-black py-3 px-6 font-bold uppercase tracking-wider text-center flex items-center justify-center">
            PDF ONLY
          </div>
        </div>
      </div>
    </div>
  );
}
