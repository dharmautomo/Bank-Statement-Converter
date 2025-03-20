import { useState } from 'react';
import { type BankStatementResult, type TransactionData } from '@shared/schema';

interface ResultsTableProps {
  data: BankStatementResult;
  onDownloadCsv: () => void;
}

export default function ResultsTable({ data, onDownloadCsv }: ResultsTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  
  if (!data || !data.transactions || data.transactions.length === 0) {
    return (
      <div className="bg-white border-2 border-black p-8 text-center">
        <div className="mx-auto mb-4 bg-black p-3 text-white w-12 h-12 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-lg font-bold uppercase tracking-wider mb-2">No transactions found</h3>
        <p className="text-neutral-700">The file was processed, but no transactions were extracted.</p>
      </div>
    );
  }
  
  // Pagination
  const transactions = data.transactions;
  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentTransactions = transactions.slice(startIndex, startIndex + itemsPerPage);
  
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  return (
    <div className="bg-white border-2 border-black overflow-hidden mb-8">
      <div className="border-b-2 border-black">
        <div className="bg-black text-white px-6 py-3">
          <h3 className="font-bold uppercase tracking-wider text-sm">
            {data.originalFileName}
          </h3>
        </div>
      </div>
      
      <div className="overflow-x-auto custom-scrollbar">
        <table className="min-w-full divide-y divide-black">
          <thead className="bg-neutral-100 border-b-2 border-black">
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
            {currentTransactions.map((transaction, index) => (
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
                <td className="px-4 py-3 text-sm text-neutral-700 font-mono">
                  {transaction.amount}
                </td>
                <td className="px-4 py-3 text-sm text-neutral-700 font-mono">
                  {transaction.balance || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="p-4 bg-neutral-100 border-t-2 border-black flex justify-between items-center">
        <div className="text-sm font-bold text-black uppercase tracking-wider">
          Showing {Math.min(itemsPerPage, transactions.length)} of {transactions.length} transactions
        </div>
        
        {totalPages > 1 && (
          <div className="flex space-x-2">
            <button 
              className="p-2 border-2 border-black text-black hover:bg-neutral-200 disabled:opacity-50 disabled:pointer-events-none"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            
            {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
              // For simplicity, just show first 3 pages
              const pageNum = i + 1;
              return (
                <button 
                  key={pageNum}
                  className={`px-3 py-1 border-2 text-sm font-bold ${
                    currentPage === pageNum 
                      ? 'bg-black text-white border-black' 
                      : 'bg-white text-black border-black hover:bg-neutral-100'
                  }`}
                  onClick={() => goToPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button 
              className="p-2 border-2 border-black text-black hover:bg-neutral-200 disabled:opacity-50 disabled:pointer-events-none"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
