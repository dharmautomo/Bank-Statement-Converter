import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useToast } from "@/hooks/use-toast";
import { nanoid } from 'nanoid';
import { type UploadingFile } from '@shared/schema';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileType } from "lucide-react";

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
    <Card className="w-full" {...getRootProps()}>
      <CardContent className={`p-6 flex flex-col items-center justify-center h-64 border-2 border-dashed ${
        isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300'
      } rounded-lg transition-colors cursor-pointer`}>
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center text-center">
          <div className="p-3 mb-4 rounded-full bg-primary/10">
            <Upload className="h-6 w-6 text-primary" />
          </div>
          
          <h3 className="text-lg font-semibold mb-2">
            {isDragActive ? "Drop the files here" : "Drop BCA Bank Statement PDFs here"}
          </h3>
          
          <p className="text-muted-foreground mb-6 max-w-md">
            Drop files here or click to browse
          </p>
          
          <div className="flex gap-4">
            <Button 
              type="button"
              variant="default"
              className="flex items-center gap-2"
              onClick={(e) => {
                e.stopPropagation();
                const input = document.querySelector('input[type="file"]');
                if (input) (input as HTMLInputElement).click();
              }}
            >
              <Upload className="h-4 w-4" />
              Select Files
            </Button>
            
            <Button variant="outline" className="flex items-center gap-2" disabled>
              <FileType className="h-4 w-4" />
              PDF Only
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
