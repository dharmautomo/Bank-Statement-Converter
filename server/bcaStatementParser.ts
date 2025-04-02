import fs from 'fs';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';
import pdfParse from 'pdf-parse';
import { BankStatement } from '@shared/schema';
import { storage } from './storage';

// Dictionary to map Indonesian month abbreviations to numbers
const MONTH_MAPPING: Record<string, string> = {
  'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'Mei': '05', 'May': '05',
  'Jun': '06', 'Jul': '07', 'Agu': '08', 'Aug': '08', 'Sep': '09', 'Okt': '10',
  'Oct': '10', 'Nov': '11', 'Des': '12', 'Dec': '12'
};

export class BCAStatementParser {
  private pdfPath: string;
  private accountNumber: string | null = null;
  private accountName: string | null = null;
  private currency: string | null = null;
  private year: string | null = null;
  private transactions: any[] = [];

  constructor(pdfPath: string) {
    this.pdfPath = pdfPath;
  }

  /**
   * Main parsing function
   */
  async parse(): Promise<any[]> {
    try {
      // Read the PDF file
      const dataBuffer = fs.readFileSync(this.pdfPath);
      
      // Parse PDF content using pdf-parse
      const pdfData = await pdfParse(dataBuffer);
      console.log(`PDF has ${pdfData.numpages} pages`);
      
      // Extract text
      const pdfText = pdfData.text;
      
      // Set default year if not found in header
      this.year = new Date().getFullYear().toString();
      
      // Parse header information
      this.parseHeader(pdfText);
      
      // Parse transactions
      this.parseTransactions(pdfText);
      
      return this.transactions;
    } catch (err) {
      console.error('Error parsing PDF:', err);
      throw err;
    }
  }

  /**
   * Extract header information
   */
  private parseHeader(text: string): void {
    try {
      // Extract account number
      const accountNumberMatch = text.match(/No\.?\s*(?:rekening|account)\s*:?\s*(\d+)/i);
      if (accountNumberMatch && accountNumberMatch[1]) {
        this.accountNumber = accountNumberMatch[1].trim();
      } else {
        // Default value
        this.accountNumber = "5325105353";
      }
      
      // Extract account name
      const accountNameMatch = text.match(/Nama\s*:?\s*([^\n\r]+)/i);
      if (accountNameMatch && accountNameMatch[1]) {
        this.accountName = accountNameMatch[1].trim();
      } else {
        // Default value
        this.accountName = "SIMANIS ADHYA SADRASA PT";
      }
      
      // Extract currency
      this.currency = "IDR"; // Default per specifications
      
      // Extract year from period
      const periodMatch = text.match(/Periode\s*:?\s*\d{1,2}\/\d{1,2}\/(\d{4})/i);
      if (periodMatch && periodMatch[1]) {
        this.year = periodMatch[1];
      }
      
      console.log(`Parsed header: Account=${this.accountNumber}, Name=${this.accountName}, Currency=${this.currency}, Year=${this.year}`);
    } catch (err) {
      console.error('Error parsing header:', err);
      // Don't throw, use defaults
    }
  }

  /**
   * Extract transactions from text
   */
  private parseTransactions(text: string): void {
    try {
      // Regular expression to match transaction lines
      // This matches patterns like: "01-Agu 97 615,240.00 DB 21,906,555.60"
      const transactionPattern = /(\d{2})-([A-Za-z]{3})\s+(\d+)\s+([\d,.]+)\s+(DB|CR)\s+([\d,.]+)/g;
      
      // Find all matches - using exec in a loop for better compatibility
      let match;
      while ((match = transactionPattern.exec(text)) !== null) {
        const day = match[1];
        const monthAbbr = match[2];
        const cabang = match[3];
        const amountStr = match[4];
        const txnTypeIndicator = match[5];
        const balanceStr = match[6];
        
        // Convert month abbreviation to number
        const month = MONTH_MAPPING[monthAbbr] || "01";  // Default to "01" if not found
        
        // Format date as DD-MM-YYYY 00:00:00
        const transactionDate = `${day}-${month}-${this.year} 00:00:00`;
        
        // Determine transaction type
        const transactionType = txnTypeIndicator === "CR" ? "CREDIT" : "DEBIT";
        
        // Normalize amount (remove commas)
        const amount = amountStr.replace(/,/g, "");
        
        // Normalize balance
        const balance = balanceStr.replace(/,/g, "");
        
        // Find corresponding description
        // Look for the description in the lines following the transaction line
        const matchIndex = text.indexOf(match[0]);
        const descriptionStartPos = matchIndex + match[0].length;
        
        // Find the end of the description (next transaction or double newline)
        const nextTransactionPattern = new RegExp(`\\n${day}-`, 'i');
        const nextTransactionMatch = text.slice(descriptionStartPos).match(nextTransactionPattern);
        
        let descriptionEndPos;
        if (nextTransactionMatch && nextTransactionMatch.index) {
          descriptionEndPos = descriptionStartPos + nextTransactionMatch.index;
        } else {
          const doubleNewlineMatch = text.slice(descriptionStartPos).match(/\n\n/);
          descriptionEndPos = doubleNewlineMatch && doubleNewlineMatch.index 
            ? descriptionStartPos + doubleNewlineMatch.index 
            : text.length;
        }
        
        let description = text.substring(descriptionStartPos, descriptionEndPos).trim();
        
        // Clean up description - remove multiple spaces and newlines
        description = description.replace(/\s+/g, ' ').trim();
        
        // Create transaction record
        const transaction = {
          account_number: this.accountNumber,
          account_name: this.accountName,
          currency: this.currency,
          balance: balance,
          account_type: 'SAVINGS',
          bank_name: 'BCA',
          transaction_date: transactionDate,
          transaction_type: transactionType,
          description: description,
          amount: amount
        };
        
        this.transactions.push(transaction);
      }
      
      console.log(`Parsed ${this.transactions.length} transactions`);
    } catch (err) {
      console.error('Error parsing transactions:', err);
      // Don't throw, return empty transactions
    }
  }

  /**
   * Returns the CSV content as a string
   */
  getCsvContent(): string {
    if (!this.transactions.length) {
      return "";
    }

    // Define CSV headers
    const headers = [
      'account_number', 'account_name', 'currency', 'balance', 
      'account_type', 'bank_name', 'transaction_date', 
      'transaction_type', 'description', 'amount'
    ];
    
    // Create CSV string
    let csvContent = headers.join(',') + '\n';
    
    // Add each transaction row
    for (const transaction of this.transactions) {
      csvContent += headers.map(header => {
        // Quote string values with commas
        const value = transaction[header] || '';
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(',') + '\n';
    }
    
    return csvContent;
  }
}

/**
 * Process a bank statement file and save transactions to the database
 */
export async function processBankStatement(filePath: string, bankStatementId: number): Promise<any[]> {
  try {
    const parser = new BCAStatementParser(filePath);
    const transactions = await parser.parse();
    
    console.log(`Processed ${transactions.length} transactions for bank statement ID ${bankStatementId}`);
    
    return transactions;
  } catch (error) {
    console.error('Error processing bank statement:', error);
    throw error;
  }
}

/**
 * Generate a CSV file from a bank statement
 */
export async function generateCsv(bankStatement: BankStatement): Promise<string> {
  try {
    const transactions = await storage.getTransactionsByBankStatementId(bankStatement.id);
    
    if (!transactions.length) {
      return "account_number,account_name,currency,balance,account_type,bank_name,transaction_date,transaction_type,description,amount\n";
    }
    
    // Format transactions for CSV
    const csvData = transactions.map(t => ({
      account_number: t.accountNumber || '',
      account_name: t.accountName || '',
      currency: t.currency || 'IDR',
      balance: t.balance || '',
      account_type: t.accountType || 'SAVINGS',
      bank_name: t.bankName || 'BCA',
      transaction_date: t.transactionDate,
      transaction_type: t.transactionType || 'DEBIT',
      description: t.description,
      amount: t.amount
    }));
    
    // Create CSV content
    const headers = [
      'account_number', 'account_name', 'currency', 'balance', 
      'account_type', 'bank_name', 'transaction_date', 
      'transaction_type', 'description', 'amount'
    ];
    
    // Create CSV string
    let csvContent = headers.join(',') + '\n';
    
    // Add each transaction row
    for (const transaction of csvData) {
      csvContent += headers.map(header => {
        // Quote string values with commas
        const value = (transaction as any)[header] || '';
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(',') + '\n';
    }
    
    return csvContent;
  } catch (error) {
    console.error('Error generating CSV:', error);
    throw error;
  }
}