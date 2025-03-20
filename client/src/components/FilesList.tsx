import { useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useLocation } from 'wouter';
import { type UploadingFile } from '@shared/schema';

interface FilesListProps {
  files: UploadingFile[];
  onRemoveAll: () => void;
  onProcessFiles: () => Promise<void>;
}

export default function FilesList({ files, onRemoveAll, onProcessFiles }: FilesListProps) {
  const { toast } = useToast();
  const [location, navigate] = useLocation();
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set(files.map(f => f.id)));
  const [isProcessing, setIsProcessing] = useState(false);

  // Update selected files when the files list changes
  useEffect(() => {
    setSelectedFiles(new Set(files.map(f => f.id)));
  }, [files]);

  const toggleFileSelection = (id: string) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedFiles(newSelection);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFiles(new Set(files.map(f => f.id)));
    } else {
      setSelectedFiles(new Set());
    }
  };

  const handleProcessFiles = async () => {
    if (selectedFiles.size === 0) {
      toast({
        title: "No files selected",
        description: "Please select at least one file to process",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsProcessing(true);
      await onProcessFiles();
      
      // Navigate to processing page
      navigate('/processing');
    } catch (error) {
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Progress status component
  const FileStatus = ({ file }: { file: UploadingFile }) => {
    if (file.status === 'uploading') {
      return (
        <div className="flex items-center">
          <div className="w-24 bg-black h-2 mr-2">
            <div 
              className="bg-primary h-2" 
              style={{ width: `${file.progress}%` }}
            ></div>
          </div>
          <span className="text-xs font-bold">{Math.round(file.progress)}%</span>
        </div>
      );
    }

    if (file.status === 'failed') {
      return (
        <span className="text-xs font-bold uppercase px-3 py-1 bg-black text-white">
          Failed
        </span>
      );
    }

    return (
      <span className="text-xs font-bold uppercase px-3 py-1 bg-primary text-white">
        Ready
      </span>
    );
  };

  if (files.length === 0) return null;

  return (
    <div className="bg-white border-2 border-black">
      <div className="px-6 py-4 bg-black text-white">
        <h3 className="font-bold uppercase tracking-wider">Uploaded Files</h3>
      </div>
      
      <div className="divide-y divide-black max-h-80 overflow-y-auto custom-scrollbar">
        {files.map((file) => (
          <div key={file.id} className="p-4 flex justify-between items-center hover:bg-neutral-50">
            <div className="flex items-center">
              <input 
                type="checkbox" 
                checked={selectedFiles.has(file.id)} 
                onChange={() => toggleFileSelection(file.id)}
                className="w-5 h-5 text-primary border-2 border-black focus:ring-primary"
                disabled={file.status === 'uploading'} 
              />
              <div className="text-primary mx-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold text-black">{file.file.name}</p>
                <p className="text-xs uppercase tracking-wider">
                  PDF • {(file.file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <FileStatus file={file} />
              <button className="text-black hover:text-primary p-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="px-6 py-4 bg-neutral-100 border-t-2 border-black flex justify-between items-center">
        <div className="text-sm text-black uppercase font-bold tracking-wider">
          {selectedFiles.size} files selected
        </div>
        <div className="flex gap-4">
          <button 
            className="bauhaus-accent-button py-2 px-4 flex items-center"
            onClick={onRemoveAll}
            disabled={isProcessing}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            REMOVE ALL
          </button>
          <button 
            className="bauhaus-primary-button py-2 px-4 flex items-center"
            onClick={handleProcessFiles}
            disabled={isProcessing || selectedFiles.size === 0}
          >
            {isProcessing ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                PROCESSING...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                PROCESS FILES
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
