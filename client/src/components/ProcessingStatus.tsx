import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { type BankStatementResult } from '@shared/schema';

export default function ProcessingStatus() {
  const [location, navigate] = useLocation();
  
  // Get all bank statements to show processing status
  const { data: bankStatements, isLoading, refetch } = useQuery({
    queryKey: ['/api/bank-statements'],
    refetchInterval: 2000, // Poll every 2 seconds for updates
  });

  // Calculate overall progress
  const calculateProgress = () => {
    if (!bankStatements || bankStatements.length === 0) return 0;
    
    const completedCount = bankStatements.filter(
      (s: BankStatementResult) => s.status === 'completed' || s.status === 'failed'
    ).length;
    
    return Math.round((completedCount / bankStatements.length) * 100);
  };

  // Check if all processing is complete
  useEffect(() => {
    if (bankStatements && bankStatements.length > 0) {
      const allComplete = bankStatements.every(
        (s: BankStatementResult) => s.status === 'completed' || s.status === 'failed'
      );
      
      if (allComplete) {
        const successfulFiles = bankStatements.filter(
          (s: BankStatementResult) => s.status === 'completed'
        );
        
        if (successfulFiles.length > 0) {
          // If there are successful conversions, navigate to the first one
          navigate(`/results/${successfulFiles[0].id}`);
        }
      }
    }
  }, [bankStatements, navigate]);

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'completed':
        return (
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700 flex items-center">
            <span className="material-icons text-xs mr-1">check_circle</span>
            Complete
          </span>
        );
      case 'processing':
        return (
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 flex items-center">
            <span className="material-icons text-xs mr-1">hourglass_top</span>
            Processing
          </span>
        );
      case 'failed':
        return (
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-700 flex items-center">
            <span className="material-icons text-xs mr-1">error</span>
            Failed
          </span>
        );
      default:
        return (
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 flex items-center">
            <span className="material-icons text-xs mr-1">schedule</span>
            Queued
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!bankStatements || bankStatements.length === 0) {
    return (
      <div className="text-center p-8">
        <p className="text-neutral-600">No files are being processed.</p>
        <Link href="/">
          <a className="text-primary hover:underline mt-2 inline-block">Upload files</a>
        </Link>
      </div>
    );
  }

  const progress = calculateProgress();

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-yellow-700">
              <strong>Note:</strong> The system is currently using sample transaction data to demonstrate format. Each PDF will generate the same structured data regardless of content.
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-b border-neutral-200 flex justify-between items-center">
        <h3 className="font-medium text-neutral-800">Processing Files</h3>
        <div className="text-sm text-neutral-500">
          {bankStatements.filter((s: BankStatementResult) => 
            s.status === 'completed' || s.status === 'failed'
          ).length} of {bankStatements.length} files
        </div>
      </div>
      
      <div className="divide-y divide-neutral-200">
        {bankStatements.map((statement: BankStatementResult) => (
          <div key={statement.id} className="p-4 flex justify-between items-center">
            <div className="flex items-center">
              <span className="material-icons text-neutral-400 mr-3">description</span>
              <div>
                <p className="text-sm font-medium text-neutral-700">{statement.originalFileName}</p>
                {statement.errorMessage && (
                  <p className="text-xs text-red-500">{statement.errorMessage}</p>
                )}
              </div>
            </div>
            <div className="flex items-center">
              <StatusBadge status={statement.status} />
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-6 bg-neutral-50 border-t border-neutral-200">
        <div className="flex justify-between items-center mb-2">
          <div className="text-sm font-medium text-neutral-700">Overall Progress</div>
          <div className="text-sm text-neutral-500">{progress}%</div>
        </div>
        <div className="w-full bg-neutral-200 rounded-full h-2">
          <div 
            className="bg-primary h-2 rounded-full" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
}
