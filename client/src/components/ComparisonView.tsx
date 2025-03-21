import { useState, useEffect } from 'react';
import { type BankStatementResult, type TransactionData } from '@shared/schema';

interface ComparisonViewProps {
  data: BankStatementResult;
  onDownloadCsv: () => void;
  onReportIssue: () => void;
}

export default function ComparisonView({ data, onDownloadCsv, onReportIssue }: ComparisonViewProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  
  // Load PDF for display
  useEffect(() => {
    if (data && data.fileName) {
      try {
        // Create a URL to fetch the PDF based on the filename
        const pdfUrl = `/uploads/${data.fileName}`;
        console.log("Attempting to load PDF from:", pdfUrl);
        
        // Test if the PDF is accessible
        fetch(pdfUrl)
          .then(response => {
            if (!response.ok) {
              throw new Error(`PDF fetch failed: ${response.status} ${response.statusText}`);
            }
            return response.blob();
          })
          .then(() => {
            console.log("PDF file is accessible");
            setPdfUrl(pdfUrl);
          })
          .catch(error => {
            console.error("Error fetching PDF:", error);
            setPdfUrl(null);
          });
      } catch (error) {
        console.error("Error setting up PDF URL:", error);
        setPdfUrl(null);
      }
    }
  }, [data]);

  if (!data || !data.transactions || data.transactions.length === 0) {
    return (
      <div className="bg-white border-2 border-black p-8 text-center">
        <div className="mx-auto mb-4 bg-black p-3 text-white w-12 h-12 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 21h7a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v11m0 5l4.879-4.879m0 0a3 3 0 104.243-4.242 3 3 0 00-4.243 4.242z" />
          </svg>
        </div>
        <h3 className="text-lg font-bold uppercase tracking-wider mb-2">No Data Available</h3>
        <p className="text-neutral-700">No transaction data is available for comparison view.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border-2 border-black overflow-hidden">
      <div className="bg-black text-white px-6 py-3">
        <h3 className="font-bold uppercase tracking-wider text-sm">Compare with Original PDF</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-neutral-200">
        <div className="p-4 h-[600px] overflow-auto custom-scrollbar">
          {/* PDF Viewer Component - Using an iframe for simplicity and reliability */}
          <div className="bg-white h-full flex flex-col justify-center items-center border-2 border-black">
            {pdfUrl ? (
              <div className="w-full h-full flex flex-col">
                <div className="bg-black text-white p-2 flex justify-between items-center">
                  <span className="text-xs font-medium">{data.originalFileName || "Bank Statement"}</span>
                  <a 
                    href={pdfUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-xs text-white hover:underline flex items-center"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    View PDF
                  </a>
                </div>
                <div className="flex-1 p-4 flex flex-col items-center justify-center text-center bg-neutral-100">
                  <div className="mx-auto mb-4 bg-black p-3 text-white w-16 h-16 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <p className="text-black font-bold text-sm uppercase tracking-wider mb-2">PDF Preview</p>
                  <p className="text-neutral-600 text-xs mb-4">Due to browser security restrictions, we can't embed the PDF directly.</p>
                  
                  <div className="flex space-x-2">
                    <a 
                      href={pdfUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      className="px-4 py-2 bg-black text-white text-sm font-medium hover:bg-neutral-800 flex items-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      View PDF
                    </a>
                    <a 
                      href={pdfUrl} 
                      download={data.originalFileName}
                      className="px-4 py-2 bg-neutral-800 text-white text-sm font-medium hover:bg-neutral-700 flex items-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Download PDF
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-4">
                <div className="mx-auto mb-4 bg-red-600 p-3 text-white w-16 h-16 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-black font-bold text-sm uppercase tracking-wider mb-2">PDF Not Available</p>
                <p className="text-neutral-700 text-xs">The PDF could not be loaded. You can still view the extracted transactions.</p>
                
                <a 
                  href={`/uploads/${data.fileName}`} 
                  className="mt-4 inline-block px-4 py-2 bg-black text-white text-sm font-medium hover:bg-neutral-800"
                  target="_blank"
                  rel="noreferrer"
                >
                  Try Direct Download
                </a>
              </div>
            )}
          </div>
        </div>
        
        <div className="p-4 h-[600px] overflow-auto custom-scrollbar">
          <table className="min-w-full divide-y divide-black border-2 border-black">
            <thead className="bg-neutral-100 border-b-2 border-black sticky top-0">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  account_number
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  account_name
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  currency
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  transaction_date
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  transaction_type
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  description
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  amount
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-bold text-black uppercase tracking-wider">
                  balance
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
                    <td className="px-4 py-3 text-sm text-neutral-700 font-mono">
                      {transaction.accountNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.accountName || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.currency || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.transactionDate}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.transactionType || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700">
                      {transaction.description}
                    </td>
                    <td className={`px-4 py-3 text-sm font-mono ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                      {isCredit ? '' : '-'}{formattedAmount}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-700 font-mono">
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
      
      <div className="px-6 py-4 bg-neutral-100 border-t-2 border-black flex justify-end">
        <div className="flex space-x-3">
          <button 
            className="bauhaus-accent-button py-2 px-4 flex items-center"
            onClick={onReportIssue}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            REPORT ISSUE
          </button>
          <button 
            className="bauhaus-primary-button py-2 px-4 flex items-center"
            onClick={onDownloadCsv}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            DOWNLOAD CSV
          </button>
        </div>
      </div>
    </div>
  );
}
