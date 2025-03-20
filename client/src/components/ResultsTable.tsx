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
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <span className="material-icons text-neutral-400 text-4xl mb-2">description</span>
        <h3 className="text-lg font-medium text-neutral-700 mb-2">No transactions found</h3>
        <p className="text-neutral-500">The file was processed, but no transactions were extracted.</p>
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
    <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
      <div className="border-b border-neutral-200">
        <div className="flex overflow-x-auto custom-scrollbar">
          <button className="px-6 py-3 border-b-2 border-primary text-primary font-medium text-sm whitespace-nowrap">
            {data.originalFileName}
          </button>
        </div>
      </div>
      
      <div className="overflow-x-auto custom-scrollbar">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                account_number
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                account_name
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                currency
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                transaction_date
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                transaction_type
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                description
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                amount
              </th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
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
      
      <div className="p-4 bg-neutral-50 border-t border-neutral-200 flex justify-between items-center">
        <div className="text-sm text-neutral-600">
          Showing <span className="font-medium">{Math.min(itemsPerPage, transactions.length)}</span> of <span className="font-medium">{transactions.length}</span> transactions
        </div>
        
        {totalPages > 1 && (
          <div className="flex space-x-2">
            <button 
              className="p-2 rounded-md text-neutral-500 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-50 disabled:pointer-events-none"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <span className="material-icons text-sm">chevron_left</span>
            </button>
            
            {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
              // For simplicity, just show first 3 pages
              const pageNum = i + 1;
              return (
                <button 
                  key={pageNum}
                  className={`px-3 py-1 rounded-md text-sm ${
                    currentPage === pageNum 
                      ? 'bg-primary text-white font-medium' 
                      : 'text-neutral-600 hover:bg-neutral-200'
                  }`}
                  onClick={() => goToPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button 
              className="p-2 rounded-md text-neutral-500 hover:bg-neutral-200 hover:text-neutral-700 disabled:opacity-50 disabled:pointer-events-none"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <span className="material-icons text-sm">chevron_right</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
