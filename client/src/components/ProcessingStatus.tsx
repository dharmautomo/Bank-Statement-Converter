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
