import { useState, useEffect } from 'react';
import { type BankStatementResult, type TransactionData } from '@shared/schema';
import { Document, Page, pdfjs } from 'react-pdf';

// Initialize pdfjs worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

interface ComparisonViewProps {
  data: BankStatementResult;
  onDownloadCsv: () => void;
  onReportIssue: () => void;
}

export default function ComparisonView({ data, onDownloadCsv, onReportIssue }: ComparisonViewProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  
  // Load PDF for display
  useEffect(() => {
    if (data) {
      // In a real implementation, we would fetch the PDF from the server
      // For this demo, we're using a placeholder for the PDF viewer
      setPdfUrl(null);
    }
  }, [data]);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  if (!data || !data.transactions || data.transactions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <p className="text-neutral-500">No data available for comparison view.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-200">
        <h3 className="font-medium text-neutral-800">Compare with Original PDF</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-200">
        <div className="p-4 h-[600px] overflow-auto custom-scrollbar">
          {/* PDF Viewer Component - Using placeholder for now */}
          <div className="bg-neutral-100 h-full flex justify-center items-center border border-neutral-200 rounded">
            <div className="text-center p-4">
              <span className="material-icons text-neutral-400 text-5xl mb-2">picture_as_pdf</span>
              <p className="text-neutral-500 text-sm">PDF Viewer would render the original PDF here</p>
              <p className="text-neutral-400 text-xs mt-2">{data.originalFileName}</p>
            </div>
            {/* Uncomment this when you have a way to fetch the PDF */}
            {/* {pdfUrl && (
              <Document
                file={pdfUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={<div className="loading">Loading PDF...</div>}
              >
                <Page 
                  pageNumber={pageNumber} 
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  width={450}
                />
              </Document>
            )} */}
          </div>
        </div>
        
        <div className="p-4 h-[600px] overflow-auto custom-scrollbar">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-neutral-50 sticky top-0">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Description
                </th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Amount
                </th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-neutral-200">
              {data.transactions.map((transaction, index) => {
                // Format the amount for display with commas and 2 decimal places
                const amountNum = parseFloat(transaction.amount);
                const formattedAmount = isNaN(amountNum) 
                  ? transaction.amount
                  : new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    .format(Math.abs(amountNum));
                
                // Determine if it's a credit or debit for color coding
                const isCredit = amountNum > 0;
                
                return (
                  <tr key={index}>
                    <td className="px-4 py-3 text-sm text-neutral-700 whitespace-nowrap">
                      {transaction.transactionDate}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.description}
                    </td>
                    <td className={`px-4 py-3 text-sm text-right font-mono ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                      {isCredit ? '' : '-'}{formattedAmount}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700 text-right font-mono">
                      {transaction.balance ? new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        .format(parseFloat(transaction.balance)) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex justify-end">
        <div className="flex space-x-3">
          <button 
            className="text-neutral-600 hover:text-neutral-700 px-4 py-2 text-sm font-medium flex items-center focus:outline-none"
            onClick={onReportIssue}
          >
            <span className="material-icons text-sm mr-1">report_problem</span>
            Report Issue
          </button>
          <button 
            className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-4 py-2 rounded-md text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-neutral-300 flex items-center"
            onClick={onDownloadCsv}
          >
            <span className="material-icons text-sm mr-1">file_download</span>
            Download CSV
          </button>
        </div>
      </div>
    </div>
  );
}
