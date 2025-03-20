import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useLocation } from 'wouter';
import { apiRequest, queryClient } from '@/lib/queryClient';
import FileUpload from '@/components/FileUpload';
import FilesList from '@/components/FilesList';
import FeaturesSection from '@/components/FeaturesSection';
import PlansSection from '@/components/PlansSection';
import { type UploadingFile } from '@shared/schema';
import { nanoid } from 'nanoid';

export default function Home() {
  const { toast } = useToast();
  const [location, navigate] = useLocation();
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

  // Handle files added from the dropzone
  const handleFilesAdded = (newFiles: UploadingFile[]) => {
    // Check if any files are already uploaded with the same name
    const existingFileNames = new Set(uploadingFiles.map(f => f.file.name));
    const uniqueNewFiles = newFiles.filter(f => !existingFileNames.has(f.file.name));
    
    if (uniqueNewFiles.length !== newFiles.length) {
      toast({
        title: "Duplicate files detected",
        description: "Some files were already added and have been skipped",
        variant: "destructive"
      });
    }
    
    setUploadingFiles(prev => [...prev, ...uniqueNewFiles]);
  };

  // Handle removing all files
  const handleRemoveAll = () => {
    setUploadingFiles([]);
  };

  // Handle processing the files
  const handleProcessFiles = async () => {
    // Prepare a FormData object for the upload
    const formData = new FormData();
    
    // Update file statuses to uploading
    setUploadingFiles(prev => 
      prev.map(file => ({
        ...file,
        status: 'uploading',
        progress: 0
      }))
    );
    
    try {
      // Add all files to formData
      uploadingFiles.forEach(fileObj => {
        formData.append('files', fileObj.file);
      });
      
      // Upload files
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload files");
      }
      
      const results = await response.json();
      
      toast({
        title: "Files uploaded successfully",
        description: `${results.length} files are being processed`,
      });
      
      // Invalidate the query cache to refetch bank statements
      queryClient.invalidateQueries({ queryKey: ['/api/bank-statements'] });
      
      // Navigate to processing page
      navigate('/processing');
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive"
      });
      
      // Update file statuses to failed
      setUploadingFiles(prev => 
        prev.map(file => ({
          ...file,
          status: 'failed',
          error: error instanceof Error ? error.message : "Unknown error"
        }))
      );
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Tabs Nav */}
      <div className="mb-8 border-b border-neutral-200">
        <nav className="flex -mb-px">
          <a href="#" className="py-3 px-5 border-b-2 border-primary text-primary font-medium text-sm" aria-current="page">
            Convert
          </a>
          <a href="#" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            View Documents
          </a>
          <a href="#" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            Results
          </a>
        </nav>
      </div>
      
      {/* Main Content */}
      <div className="mb-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-neutral-800 font-heading mb-2">
            Convert Bank Statements to CSV
          </h2>
          <p className="text-neutral-600 max-w-3xl mx-auto">
            Upload your BCA bank statement PDFs to extract transaction data with normalized columns.
          </p>
        </div>
        
        {/* File Upload Component */}
        <FileUpload onFilesAdded={handleFilesAdded} />
        
        {/* Uploaded Files List */}
        {uploadingFiles.length > 0 && (
          <FilesList 
            files={uploadingFiles} 
            onRemoveAll={handleRemoveAll} 
            onProcessFiles={handleProcessFiles} 
          />
        )}
        
        {/* Features Section */}
        <FeaturesSection />
        
        {/* Plans Section */}
        <PlansSection />
      </div>
    </div>
  );
}
