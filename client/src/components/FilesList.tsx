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
          <div className="w-24 bg-gray-200 rounded-full h-1.5 mr-2">
            <div 
              className="bg-primary h-1.5 rounded-full" 
              style={{ width: `${file.progress}%` }}
            ></div>
          </div>
          <span className="text-xs text-neutral-500">{Math.round(file.progress)}%</span>
        </div>
      );
    }

    if (file.status === 'failed') {
      return (
        <span className="status-badge status-failed">
          Failed
        </span>
      );
    }

    return (
      <span className="status-badge status-ready">
        Ready
      </span>
    );
  };

  if (files.length === 0) return null;

  return (
    <div className="card">
      <div className="px-6 py-4 border-b border-neutral-200 flex justify-between items-center">
        <h3 className="font-medium text-neutral-800">Uploaded Files</h3>
        <span className="text-sm text-neutral-500">{files.length} file{files.length !== 1 ? 's' : ''}</span>
      </div>
      
      <div className="divide-y divide-neutral-200 max-h-80 overflow-y-auto custom-scrollbar">
        {files.map((file) => (
          <div key={file.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <input 
                type="checkbox" 
                checked={selectedFiles.has(file.id)} 
                onChange={() => toggleFileSelection(file.id)}
                className="w-4 h-4 text-primary rounded border-neutral-300 focus:ring-primary"
                disabled={file.status === 'uploading'} 
              />
              <div className="text-neutral-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="9" y1="15" x2="15" y2="15"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-700">{file.file.name}</p>
                <p className="text-xs text-neutral-500">
                  PDF • {(file.file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <FileStatus file={file} />
              <button className="text-neutral-400 hover:text-neutral-700 p-1 rounded">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="1"/>
                  <circle cx="12" cy="5" r="1"/>
                  <circle cx="12" cy="19" r="1"/>
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="px-6 py-4 bg-gray-50 border-t border-neutral-200 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="text-sm text-neutral-600 w-full sm:w-auto">
          <span className="font-medium">{selectedFiles.size}</span> of {files.length} files selected
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <button 
            className="secondary-button w-full sm:w-auto"
            onClick={onRemoveAll}
            disabled={isProcessing}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
            Remove All
          </button>
          <button 
            className="primary-button w-full sm:w-auto"
            onClick={handleProcessFiles}
            disabled={isProcessing || selectedFiles.size === 0}
          >
            {isProcessing ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
                Process Files
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
