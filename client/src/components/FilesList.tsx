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
          <div className="w-24 bg-neutral-200 rounded-full h-1.5 mr-2">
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
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-700">
          Failed
        </span>
      );
    }

    return (
      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700">
        Ready to process
      </span>
    );
  };

  if (files.length === 0) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
      <div className="px-6 py-4 border-b border-neutral-200">
        <h3 className="font-medium text-neutral-800">Uploaded Files</h3>
      </div>
      
      <div className="divide-y divide-neutral-200 max-h-80 overflow-y-auto custom-scrollbar">
        {files.map((file) => (
          <div key={file.id} className="p-4 flex justify-between items-center">
            <div className="flex items-center">
              <input 
                type="checkbox" 
                checked={selectedFiles.has(file.id)} 
                onChange={() => toggleFileSelection(file.id)}
                className="w-4 h-4 text-primary rounded border-neutral-300 focus:ring-primary"
                disabled={file.status === 'uploading'} 
              />
              <span className="material-icons text-neutral-400 mx-3">description</span>
              <div>
                <p className="text-sm font-medium text-neutral-700">{file.file.name}</p>
                <p className="text-xs text-neutral-500">
                  PDF • {(file.file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <FileStatus file={file} />
              <button className="text-neutral-400 hover:text-neutral-600">
                <span className="material-icons text-sm">more_vert</span>
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="px-6 py-3 bg-neutral-50 border-t border-neutral-200 flex justify-between items-center">
        <div className="text-sm text-neutral-600">
          <span className="font-medium">{selectedFiles.size}</span> files selected
        </div>
        <div className="flex space-x-3">
          <button 
            className="text-neutral-600 hover:text-neutral-700 text-sm font-medium flex items-center"
            onClick={onRemoveAll}
            disabled={isProcessing}
          >
            <span className="material-icons text-sm mr-1">delete</span>
            Remove all
          </button>
          <button 
            className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-md text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-primary/50 flex items-center"
            onClick={handleProcessFiles}
            disabled={isProcessing || selectedFiles.size === 0}
          >
            {isProcessing ? (
              <>
                <span className="material-icons animate-spin text-sm mr-1">autorenew</span>
                Processing...
              </>
            ) : (
              <>
                <span className="material-icons text-sm mr-1">auto_fix_high</span>
                Process Files
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
