import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { fileURLToPath } from "url";
import { PDFDocument } from "pdf-lib";
import { createObjectCsvWriter } from "csv-writer";
import { nanoid } from "nanoid";
import { 
  fileStatus, 
  insertBankStatementSchema, 
  insertTransactionSchema, 
  type Transaction, 
  type BankStatement 
} from "@shared/schema";
import { z } from "zod";
import pdfParse from "pdf-parse";

// Define multer file type for TypeScript
// Define Express types for file uploads
interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
  buffer?: Buffer;
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.resolve(os.tmpdir(), "bank-statement-uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      // Generate unique filename
      const uniqueId = nanoid();
      const extension = path.extname(file.originalname);
      cb(null, `${uniqueId}${extension}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    // Only accept PDFs
    if (file.mimetype !== "application/pdf") {
      cb(new Error("Only PDF files are allowed"));
      return;
    }
    cb(null, true);
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

// Initialize PDF.js - no need to set worker in Node.js environment
// We'll use the built-in workerPort

// Process BCA bank statement PDF and extract transactions
async function processBankStatement(filePath: string, bankStatementId: number): Promise<void> {
  try {
    // Update status to processing immediately
    await storage.updateBankStatementStatus(bankStatementId, "processing");
    
    console.log(`Processing bank statement at ${filePath}`);
    
    // Check if file exists before processing
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found at path: ${filePath}`);
    }
    
    // Get file info to use for metadata
    const fileInfo = path.parse(filePath);
    const fileStats = fs.statSync(filePath);
    
    // Log file details for debugging
    console.log(`File details: ${fileInfo.base}, size: ${fileStats.size} bytes`);
    
    // Read the PDF file as buffer
    const dataBuffer = fs.readFileSync(filePath);
    
    // Parse PDF content using pdf-parse
    console.log("Parsing PDF content...");
    const pdfData = await pdfParse(dataBuffer);
    console.log(`PDF has ${pdfData.numpages} pages`);
    console.log("PDF metadata:", pdfData.info);
    
    // Extract the text content
    const pdfText = pdfData.text;
    console.log("PDF text extracted, content length:", pdfText.length);
    
    // Extract account information from PDF text
    // This is a simplified example - in production, you would use regex patterns
    // specific to BCA statements or other banks
    
    // Initial account info with default values
    const accountInfo = {
      accountNumber: "",
      accountName: "",
      currency: "IDR", // Default for BCA
      accountType: "Checking", // Default type
      bankName: "BCA", // Default for BCA statements
    };
    
    // Extract account number and name using regex patterns
    // Note: These patterns should be adjusted based on the actual BCA statement format
    const accountNumberMatch = pdfText.match(/Account\s*Number\s*:?\s*(\d+)/i) || 
                                pdfText.match(/No\s*Rekening\s*:?\s*(\d+)/i) ||
                                pdfText.match(/(\d{10,})/); // Look for 10+ digit number patterns
    
    if (accountNumberMatch && accountNumberMatch[1]) {
      accountInfo.accountNumber = accountNumberMatch[1].trim();
    } else {
      // If no account number found, generate a placeholder
      accountInfo.accountNumber = `7${Math.floor(10000000 + Math.random() * 90000000)}`;
    }
    
    const accountNameMatch = pdfText.match(/Account\s*Name\s*:?\s*([^\n\r]+)/i) || 
                              pdfText.match(/Nama\s*:?\s*([^\n\r]+)/i);
    
    if (accountNameMatch && accountNameMatch[1]) {
      accountInfo.accountName = accountNameMatch[1].trim();
    } else {
      // If no account name found, use a placeholder based on the filename
      accountInfo.accountName = `${fileInfo.name.substring(0, 8)} Account`;
    }
    
    console.log("Extracted account info:", accountInfo);
    
    // Parse transactions from the text content
    // We'll look for patterns of dates, descriptions, and amounts
    
    // Split the text into lines for processing
    const lines = pdfText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    console.log(`Found ${lines.length} lines of text`);
    
    const transactions = [];
    let currentBalance = "";
    
    // Regular expressions for transaction data
    // These patterns need to be adjusted based on the actual BCA statement format
    const datePattern = /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/; // Matches date patterns like 01/03 or 01/03/2023
    const amountPattern = /([\d,.]+\.\d{2})/; // Matches monetary amounts like 1,000.00
    
    // These keywords help identify transaction types
    const creditKeywords = ["SETORAN", "TRANSFER DARI", "CR", "CREDIT", "DEPOSIT", "SETOR"];
    const debitKeywords = ["TARIKAN", "TRANSFER KE", "PEMBAYARAN", "TARIK", "DB", "DEBIT", "PAYMENT", "BIAYA"];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Skip lines that are too short or don't contain transaction data
      if (line.length < 5) continue;
      
      // Look for date patterns as an indicator of transaction lines
      const dateMatch = line.match(datePattern);
      if (!dateMatch) continue;
      
      let transactionDate = dateMatch[1];
      let description = "";
      let amount = "";
      let balance = "";
      let transactionType = "";
      
      // Extract description - typically follows the date
      // This is simplified and would need refinement for actual statements
      description = line.replace(dateMatch[0], "").trim();
      
      // Look for amount in the current line or next few lines
      let amountLine = line;
      let j = 0;
      while (!amount && j < 3 && i + j < lines.length) {
        const nextLine = lines[i + j];
        const amountMatch = nextLine.match(amountPattern);
        if (amountMatch) {
          amount = amountMatch[1];
          // If we found the amount in a different line, adjust the description
          if (j > 0) {
            description = description || nextLine.replace(amountMatch[0], "").trim();
          }
          break;
        }
        j++;
      }
      
      // If no amount found, skip this potential transaction
      if (!amount) continue;
      
      // Determine transaction type based on keywords or patterns
      // This is simplified and would need refinement for actual statements
      if (line.includes("SALDO") || line.includes("BALANCE")) {
        // This might be a balance line, not a transaction
        currentBalance = amount;
        continue;
      }
      
      // Check for credit/debit indicators
      const isCredit = creditKeywords.some(keyword => line.toUpperCase().includes(keyword));
      const isDebit = debitKeywords.some(keyword => line.toUpperCase().includes(keyword));
      
      if (isCredit) {
        transactionType = "CREDIT";
      } else if (isDebit) {
        transactionType = "DEBIT";
      } else {
        // Default to DEBIT if unclear
        transactionType = "DEBIT";
      }
      
      // For balance, we'd need to find it in the statement
      // This is simplified - in real statements, balance might be in a separate column
      balance = currentBalance;
      
      // Clean up the description (remove amount and other noise)
      description = description.replace(amountPattern, "").trim();
      
      // Some statements might have description spanning multiple lines
      // This is a simple approach - more complex parsing might be needed
      if (description.length < 3 && i + 1 < lines.length) {
        description = lines[i + 1].trim();
      }
      
      // Skip if we don't have enough data
      if (!transactionDate || !amount) continue;
      
      // Create a transaction object
      const transaction = {
        bankStatementId,
        accountNumber: accountInfo.accountNumber,
        accountName: accountInfo.accountName,
        currency: accountInfo.currency,
        accountType: accountInfo.accountType,
        bankName: accountInfo.bankName,
        transactionDate,
        transactionType,
        description: description || "Unknown transaction",
        amount: amount.replace(/[+]/g, ""),
        balance,
        rawData: { 
          info: "Transaction extracted from PDF file",
          lineText: line,
          timestamp: new Date().toISOString()
        }
      };
      
      transactions.push(transaction);
    }
    
    // If no transactions were parsed, fallback to extracting by common patterns
    if (transactions.length === 0) {
      console.log("No transactions found with primary method, trying alternative approach");
      
      // Look for blocks of text that might contain transaction data
      const transactionBlocks = pdfText.match(/(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)[^\n\r]*[\d,.]+\.\d{2}/g) || [];
      
      for (const block of transactionBlocks) {
        const dateMatch = block.match(datePattern);
        const amountMatch = block.match(amountPattern);
        
        if (dateMatch && amountMatch) {
          const transactionDate = dateMatch[1];
          const amount = amountMatch[1];
          
          // Extract description between date and amount
          let description = block
            .substring(dateMatch.index! + dateMatch[0].length, amountMatch.index)
            .trim();
            
          // If description is empty or too short, use a default
          if (description.length < 3) {
            description = "Transaction";
          }
          
          // Determine transaction type based on keywords or patterns
          const isCredit = creditKeywords.some(keyword => block.toUpperCase().includes(keyword));
          const transactionType = isCredit ? "CREDIT" : "DEBIT";
          
          // Create a transaction object
          const transaction = {
            bankStatementId,
            accountNumber: accountInfo.accountNumber,
            accountName: accountInfo.accountName,
            currency: accountInfo.currency,
            accountType: accountInfo.accountType,
            bankName: accountInfo.bankName,
            transactionDate,
            transactionType,
            description,
            amount: amount.replace(/[+]/g, ""),
            balance: "",
            rawData: { 
              info: "Transaction extracted using alternative method",
              blockText: block,
              timestamp: new Date().toISOString()
            }
          };
          
          transactions.push(transaction);
        }
      }
    }
    
    console.log(`Extracted ${transactions.length} transactions for bank statement ${bankStatementId}`);
    
    // If still no transactions found, add a note transaction
    if (transactions.length === 0) {
      console.log("No transactions could be extracted, adding note transaction");
      
      const transaction = {
        bankStatementId,
        accountNumber: accountInfo.accountNumber,
        accountName: accountInfo.accountName,
        currency: accountInfo.currency,
        accountType: accountInfo.accountType,
        bankName: accountInfo.bankName,
        transactionDate: new Date().toLocaleDateString(),
        transactionType: "NOTE",
        description: "No transactions could be automatically extracted from this statement",
        amount: "0.00",
        balance: "0.00",
        rawData: { 
          info: "No transactions found in PDF",
          timestamp: new Date().toISOString()
        }
      };
      
      transactions.push(transaction);
    }
    
    // Clear any existing transactions for this statement (in case of reprocessing)
    await storage.deleteTransactionsByBankStatementId(bankStatementId);
    
    // Save each transaction to storage
    for (const transaction of transactions) {
      try {
        // Validate before saving
        const validatedTransaction = insertTransactionSchema.parse(transaction);
        await storage.createTransaction(validatedTransaction);
      } catch (err) {
        console.error(`Error validating transaction for bank statement ${bankStatementId}:`, err);
        // Continue with other transactions even if one fails
      }
    }
    
    console.log(`Processing completed for bank statement ${bankStatementId}`);
    // Update status to completed
    await storage.updateBankStatementStatus(bankStatementId, "completed");
    
  } catch (error) {
    console.error(`Error processing bank statement ${bankStatementId}:`, error);
    // Ensure we update the status to failed with the error message
    await storage.updateBankStatementStatus(
      bankStatementId, 
      "failed", 
      error instanceof Error ? error.message : "Unknown error processing PDF"
    );
  }
}

// Generate CSV for a bank statement
async function generateCsv(bankStatement: BankStatement): Promise<string> {
  const transactions = await storage.getTransactionsByBankStatementId(bankStatement.id);
  if (!transactions.length) {
    throw new Error("No transactions found for this bank statement");
  }
  
  // Create CSV file
  const csvDir = path.resolve(os.tmpdir(), "bank-statement-csv");
  if (!fs.existsSync(csvDir)) {
    fs.mkdirSync(csvDir, { recursive: true });
  }
  
  const csvFilePath = path.join(csvDir, `${bankStatement.fileName.replace('.pdf', '')}.csv`);
  
  const csvWriter = createObjectCsvWriter({
    path: csvFilePath,
    header: [
      { id: 'accountNumber', title: 'account_number' },
      { id: 'accountName', title: 'account_name' },
      { id: 'currency', title: 'currency' },
      { id: 'balance', title: 'balance' },
      { id: 'accountType', title: 'account_type' },
      { id: 'bankName', title: 'bank_name' },
      { id: 'transactionDate', title: 'transaction_date' },
      { id: 'transactionType', title: 'transaction_type' },
      { id: 'description', title: 'description' },
      { id: 'amount', title: 'amount' }
    ]
  });
  
  await csvWriter.writeRecords(transactions);
  return csvFilePath;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up API routes
  const apiRouter = app.route("/api");
  
  // Serve uploaded PDF files
  app.get("/uploads/:filename", async (req: Request, res: Response) => {
    try {
      const { filename } = req.params;
      if (!filename) {
        return res.status(400).json({ message: "Filename is required" });
      }
      
      // Security check to prevent directory traversal
      if (filename.includes('../') || filename.includes('..\\')) {
        return res.status(403).json({ message: "Invalid filename" });
      }
      
      const uploadDir = path.resolve(os.tmpdir(), "bank-statement-uploads");
      const filePath = path.join(uploadDir, filename);
      
      console.log(`Serving PDF from path: ${filePath}`);
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        console.error(`File not found at path: ${filePath}`);
        return res.status(404).json({ message: "File not found" });
      }
      
      // Get file stats
      const stats = fs.statSync(filePath);
      
      // Set appropriate headers for better browser handling and inline viewing
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', stats.size);
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`); // Changed to inline for in-app viewing
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Access-Control-Allow-Origin', '*');
      
      // Send the file
      const fileStream = fs.createReadStream(filePath);
      fileStream.on('error', (error) => {
        console.error(`Error streaming file: ${error.message}`);
        if (!res.headersSent) {
          res.status(500).json({ message: "Error streaming file" });
        }
      });
      
      fileStream.pipe(res);
      
    } catch (error) {
      console.error("Error serving PDF:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Upload PDF files
  app.post("/api/upload", upload.array("files"), async (req: any, res: Response) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }
      
      const uploadedFiles = req.files;
      const results = [];
      
      for (const file of uploadedFiles) {
        console.log(`Processing file: ${file.originalname}, size: ${file.size} bytes`);
        
        // Create bank statement record
        const bankStatement = await storage.createBankStatement({
          userId: null, // Anonymous upload
          fileName: file.filename,
          originalFileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          status: "pending",
          errorMessage: null
        });
        
        console.log(`Created bank statement with ID: ${bankStatement.id}`);
        
        // Start processing immediately but don't wait for completion
        // to respond to the client quickly
        (async () => {
          try {
            console.log(`Starting processing for statement ID: ${bankStatement.id}`);
            await processBankStatement(file.path, bankStatement.id);
            console.log(`Processing completed for statement ID: ${bankStatement.id}`);
          } catch (err) {
            console.error(`Error processing bank statement ${bankStatement.id}:`, err);
            await storage.updateBankStatementStatus(
              bankStatement.id, 
              "failed", 
              err instanceof Error ? err.message : "Unknown error"
            );
          }
        })();
        
        // Return basic info about the uploaded file
        results.push({
          id: bankStatement.id,
          fileName: bankStatement.fileName,
          originalFileName: bankStatement.originalFileName,
          status: bankStatement.status
        });
      }
      
      res.status(200).json(results);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Get all bank statements
  app.get("/api/bank-statements", async (req: Request, res: Response) => {
    try {
      const statements = await storage.getBankStatements();
      res.json(statements);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Get a specific bank statement with its transactions
  app.get("/api/bank-statements/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      
      const statement = await storage.getBankStatement(id);
      if (!statement) {
        return res.status(404).json({ message: "Bank statement not found" });
      }
      
      const transactions = await storage.getTransactionsByBankStatementId(id);
      
      res.json({
        ...statement,
        transactions
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Download a bank statement as CSV
  app.get("/api/bank-statements/:id/download", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }
      
      const statement = await storage.getBankStatement(id);
      if (!statement) {
        return res.status(404).json({ message: "Bank statement not found" });
      }
      
      if (statement.status !== "completed") {
        return res.status(400).json({ message: "Bank statement processing is not complete" });
      }
      
      const csvPath = await generateCsv(statement);
      
      // Send the file
      res.download(csvPath, `${statement.originalFileName.replace('.pdf', '')}.csv`, (err) => {
        if (err) {
          console.error("Download error:", err);
        }
        
        // Clean up the file after sending
        fs.unlink(csvPath, (unlinkErr) => {
          if (unlinkErr) {
            console.error("Error deleting CSV file:", unlinkErr);
          }
        });
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Download all bank statements as a single CSV
  app.get("/api/bank-statements/download/all", async (req: Request, res: Response) => {
    try {
      const statements = await storage.getBankStatements();
      if (statements.length === 0) {
        return res.status(404).json({ message: "No bank statements found" });
      }
      
      // Create a combined CSV
      const csvDir = path.resolve(os.tmpdir(), "bank-statement-csv");
      if (!fs.existsSync(csvDir)) {
        fs.mkdirSync(csvDir, { recursive: true });
      }
      
      const csvFilePath = path.join(csvDir, `combined-statements-${Date.now()}.csv`);
      
      // Get all transactions
      const allTransactions: Transaction[] = [];
      for (const statement of statements) {
        if (statement.status === "completed") {
          const transactions = await storage.getTransactionsByBankStatementId(statement.id);
          allTransactions.push(...transactions);
        }
      }
      
      if (allTransactions.length === 0) {
        return res.status(404).json({ message: "No completed transactions found" });
      }
      
      const csvWriter = createObjectCsvWriter({
        path: csvFilePath,
        header: [
          { id: 'accountNumber', title: 'account_number' },
          { id: 'accountName', title: 'account_name' },
          { id: 'currency', title: 'currency' },
          { id: 'balance', title: 'balance' },
          { id: 'accountType', title: 'account_type' },
          { id: 'bankName', title: 'bank_name' },
          { id: 'transactionDate', title: 'transaction_date' },
          { id: 'transactionType', title: 'transaction_type' },
          { id: 'description', title: 'description' },
          { id: 'amount', title: 'amount' }
        ]
      });
      
      await csvWriter.writeRecords(allTransactions);
      
      // Send the file
      res.download(csvFilePath, `combined-statements.csv`, (err) => {
        if (err) {
          console.error("Download error:", err);
        }
        
        // Clean up the file after sending
        fs.unlink(csvFilePath, (unlinkErr) => {
          if (unlinkErr) {
            console.error("Error deleting CSV file:", unlinkErr);
          }
        });
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Unknown error occurred" 
      });
    }
  });
  
  // Create an HTTP server
  const httpServer = createServer(app);
  
  return httpServer;
}
