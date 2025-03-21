import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import ResultsTable from '@/components/ResultsTable';
import ComparisonView from '@/components/ComparisonView';
import { type BankStatementResult } from '@shared/schema';

export default function Results() {
  const { toast } = useToast();
  const { id } = useParams();
  const statementId = parseInt(id || "0");
  
  const [showComparison, setShowComparison] = useState(false);
  
  // Fetch the bank statement data
  const { data: statementData, isLoading, error } = useQuery<BankStatementResult>({
    queryKey: [`/api/bank-statements/${statementId}`],
    enabled: !!statementId && !isNaN(statementId),
  });
  
  // Get all statements for the file tabs navigation
  const { data: allStatements = [] } = useQuery<any[]>({
    queryKey: ['/api/bank-statements'],
  });
  
  // Handle downloading CSV
  const handleDownloadCsv = () => {
    if (!statementId) return;
    
    // Trigger CSV download
    window.location.href = `/api/bank-statements/${statementId}/download`;
    
    toast({
      title: "Download started",
      description: "Your CSV file is being downloaded",
    });
  };
  
  // Handle downloading all CSVs
  const handleDownloadAllCsv = () => {
    // Trigger CSV download of all statements
    window.location.href = `/api/bank-statements/download/all`;
    
    toast({
      title: "Download started",
      description: "Your combined CSV file is being downloaded",
    });
  };
  
  // Handle reporting an issue
  const handleReportIssue = () => {
    toast({
      title: "Report Issue",
      description: "This feature would open a form to report conversion issues",
    });
  };
  
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }
  
  if (error || !statementData) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <span className="material-icons text-red-500 text-4xl mb-2">error</span>
          <h3 className="text-lg font-medium text-neutral-700 mb-2">Error loading results</h3>
          <p className="text-neutral-500 mb-4">
            {error instanceof Error ? error.message : "Could not load the bank statement data."}
          </p>
          <Link href="/" className="text-primary hover:underline">Return to Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Tabs Nav */}
      <div className="mb-8 border-b border-neutral-200">
        <nav className="flex -mb-px">
          <Link href="/" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            Convert
          </Link>
          <Link href="/processing" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            Processing
          </Link>
          <a href="#" className="py-3 px-5 border-b-2 border-primary text-primary font-medium text-sm" aria-current="page">
            Results
          </a>
        </nav>
      </div>
      
      {/* Results Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-neutral-800 font-heading">Conversion Results</h2>
          <div className="flex space-x-3">
            <button 
              className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-4 py-2 rounded-md text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-neutral-300 flex items-center"
              onClick={handleDownloadAllCsv}
            >
              <span className="material-icons text-sm mr-1">file_download</span>
              Download All CSV
            </button>
            <Link href="/" className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-md text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-primary/50 flex items-center">
              <span className="material-icons text-sm mr-1">add</span>
              Convert More
            </Link>
          </div>
        </div>
      </div>
      
      {/* File Tabs Navigation */}
      {allStatements && allStatements.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
          <div className="border-b border-neutral-200">
            <div className="flex overflow-x-auto custom-scrollbar">
              {allStatements.map((statement: any) => (
                <Link 
                  key={statement.id} 
                  href={`/results/${statement.id}`}
                  className={`px-6 py-3 whitespace-nowrap border-b-2 ${
                    statement.id === statementId 
                      ? 'border-primary text-primary font-medium' 
                      : 'border-transparent text-neutral-500 hover:text-neutral-700'
                  } text-sm`}
                >
                  {statement.originalFileName}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* View Toggle */}
      <div className="mb-6 flex justify-end">
        <div className="inline-flex rounded-md shadow-sm" role="group">
          <button
            type="button"
            className={`px-4 py-2 text-sm font-medium ${
              !showComparison 
                ? 'bg-primary text-white' 
                : 'bg-white text-neutral-700 hover:bg-neutral-50'
            } border border-primary rounded-l-md`}
            onClick={() => setShowComparison(false)}
          >
            Table View
          </button>
          <button
            type="button"
            className={`px-4 py-2 text-sm font-medium ${
              showComparison 
                ? 'bg-primary text-white' 
                : 'bg-white text-neutral-700 hover:bg-neutral-50'
            } border border-primary rounded-r-md`}
            onClick={() => setShowComparison(true)}
          >
            Comparison View
          </button>
        </div>
      </div>
      
      {/* Results Content */}
      {showComparison ? (
        <ComparisonView 
          data={statementData as BankStatementResult} 
          onDownloadCsv={handleDownloadCsv} 
          onReportIssue={handleReportIssue} 
        />
      ) : (
        <ResultsTable 
          data={statementData as BankStatementResult} 
          onDownloadCsv={handleDownloadCsv} 
        />
      )}
    </div>
  );
}
