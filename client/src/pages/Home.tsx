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
    <div className="bg-gray-50">
      <div className="app-container">
        {/* Page Tabs Nav */}
        <div className="mb-8 border-b border-neutral-200">
          <nav className="flex -mb-px">
            <a href="#" className="py-3 px-5 border-b-2 border-primary text-primary font-medium text-sm" aria-current="page">
              Convert
            </a>
            <a href="#" className="py-3 px-5 text-neutral-600 hover:text-neutral-900 font-medium text-sm">
              Documents
            </a>
            <a href="#" className="py-3 px-5 text-neutral-600 hover:text-neutral-900 font-medium text-sm">
              Results
            </a>
          </nav>
        </div>
        
        {/* Main Content */}
        <div className="mb-16">
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="md:col-span-1">
              <div className="card p-6">
                <h2 className="text-2xl font-semibold text-neutral-800 mb-4">
                  Convert Bank Statements
                </h2>
                <p className="text-neutral-600 mb-6">
                  Upload your BCA bank statement PDFs to extract transaction data with normalized columns for easy analysis.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-full text-green-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5"/>
                      </svg>
                    </div>
                    <p className="text-sm text-neutral-700">Upload PDF bank statements</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-full text-green-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5"/>
                      </svg>
                    </div>
                    <p className="text-sm text-neutral-700">Extract transaction data</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-full text-green-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5"/>
                      </svg>
                    </div>
                    <p className="text-sm text-neutral-700">Download as normalized CSV</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="md:col-span-2">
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
          <div className="mt-16 pt-8 border-t border-neutral-200">
            <FeaturesSection />
          </div>
          
          {/* Plans Section */}
          <div className="mt-16 pt-8 border-t border-neutral-200">
            <PlansSection />
          </div>
        </div>
      </div>
    </div>
  );
}
