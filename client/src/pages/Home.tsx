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
    <div className="bauhaus-geometric-bg">
      <div className="bauhaus-container py-8">
        {/* Page Tabs Nav */}
        <div className="mb-8 border-b-2 border-black">
          <nav className="flex -mb-px">
            <a href="#" className="py-3 px-5 border-b-4 border-primary text-black font-bold text-sm uppercase tracking-wider" aria-current="page">
              Convert
            </a>
            <a href="#" className="py-3 px-5 text-black hover:text-primary font-medium text-sm uppercase tracking-wider">
              Documents
            </a>
            <a href="#" className="py-3 px-5 text-black hover:text-primary font-medium text-sm uppercase tracking-wider">
              Results
            </a>
          </nav>
        </div>
        
        {/* Main Content */}
        <div className="mb-16">
          <div className="flex flex-col md:flex-row items-center md:items-start mb-12 gap-8">
            <div className="bg-primary text-white p-6 md:p-8 w-full md:w-1/3 flex flex-col justify-center">
              <h2 className="text-3xl font-bold uppercase tracking-wider mb-6">
                Convert Bank Statements to CSV
              </h2>
              <p className="text-white/90 mb-4 font-medium">
                Upload your BCA bank statement PDFs to extract transaction data with normalized columns.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="h-12 bg-white/20"></div>
                <div className="h-12 bg-black/20"></div>
                <div className="h-12 bg-white/20"></div>
              </div>
            </div>
            
            <div className="w-full md:w-2/3">
              {/* File Upload Component */}
              <FileUpload onFilesAdded={handleFilesAdded} />
            </div>
          </div>
          
          {/* Uploaded Files List */}
          {uploadingFiles.length > 0 && (
            <div className="mt-8 mb-12">
              <FilesList 
                files={uploadingFiles} 
                onRemoveAll={handleRemoveAll} 
                onProcessFiles={handleProcessFiles} 
              />
            </div>
          )}
          
          {/* Features Section */}
          <div className="mt-16 pt-8 border-t-2 border-black">
            <FeaturesSection />
          </div>
          
          {/* Plans Section */}
          <div className="mt-16">
            <PlansSection />
          </div>
        </div>
      </div>
    </div>
  );
}
