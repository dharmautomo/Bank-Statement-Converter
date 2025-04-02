import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';
import FileUpload from '@/components/FileUpload';
import FilesList from '@/components/FilesList';
import { type UploadingFile } from '@shared/schema';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { FileText, Upload, Database } from 'lucide-react';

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
    <div className="container mx-auto py-8 px-4">
      {/* Page Tabs Nav */}
      <Tabs defaultValue="convert" className="mb-8">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="convert" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            <span>Convert</span>
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span>Documents</span>
          </TabsTrigger>
          <TabsTrigger value="results" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            <span>Results</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="convert" className="mt-6">
          {/* Main Content */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <Card className="md:col-span-1">
              <CardHeader className="bg-primary text-primary-foreground">
                <CardTitle>Convert Bank Statements to CSV</CardTitle>
                <CardDescription className="text-primary-foreground/90">
                  Upload your BCA bank statement PDFs to extract transaction data with normalized columns.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ul className="space-y-2">
                  <li className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                    <span>Automatically extract transactions</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                    <span>Convert to standardized CSV format</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                    <span>View results side-by-side with source PDF</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
            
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
        </TabsContent>
        
        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle>Your Documents</CardTitle>
              <CardDescription>
                View all your uploaded bank statements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => navigate('/processing')}>Go to Documents</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="results">
          <Card>
            <CardHeader>
              <CardTitle>Processing Results</CardTitle>
              <CardDescription>
                View and download your processed bank statements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => navigate('/results')}>View Results</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
