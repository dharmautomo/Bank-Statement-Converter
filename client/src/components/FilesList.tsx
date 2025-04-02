import { useState, useEffect } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useLocation } from 'wouter';
import { type UploadingFile } from '@shared/schema';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Upload, 
  Trash2, 
  MoreVertical, 
  Loader2, 
  Zap
} from "lucide-react";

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
        <div className="flex items-center space-x-2">
          <Progress value={file.progress} className="w-24 h-2" />
          <span className="text-xs">{Math.round(file.progress)}%</span>
        </div>
      );
    }

    if (file.status === 'failed') {
      return (
        <Badge variant="destructive">Failed</Badge>
      );
    }

    return (
      <Badge variant="outline">Ready</Badge>
    );
  };

  if (files.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Uploaded Files</CardTitle>
      </CardHeader>
      
      <CardContent className="p-0 max-h-80 overflow-y-auto">
        <div className="divide-y">
          {files.map((file) => (
            <div key={file.id} className="p-4 flex justify-between items-center hover:bg-muted/50">
              <div className="flex items-center space-x-4">
                <Checkbox 
                  id={file.id}
                  checked={selectedFiles.has(file.id)} 
                  onCheckedChange={() => toggleFileSelection(file.id)}
                  disabled={file.status === 'uploading'} 
                />
                <div className="flex items-center space-x-3">
                  <FileText className="h-6 w-6 text-primary" />
                  <div>
                    <p className="font-medium">{file.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <FileStatus file={file} />
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
      
      <CardFooter className="flex justify-between items-center bg-muted/50 py-4 mt-2">
        <div className="text-sm text-muted-foreground">
          {selectedFiles.size} files selected
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
            onClick={onRemoveAll}
            disabled={isProcessing}
          >
            <Trash2 className="h-4 w-4" />
            <span>Remove All</span>
          </Button>
          <Button 
            variant="default"
            size="sm"
            className="flex items-center gap-1"
            onClick={handleProcessFiles}
            disabled={isProcessing || selectedFiles.size === 0}
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                <span>Process Files</span>
              </>
            )}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
