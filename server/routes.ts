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
    
    // Extract account information from PDF text - improved for BCA bank statements
    
    // Initial account info with default values
    const accountInfo = {
      accountNumber: "",
      accountName: "",
      currency: "IDR", // Default for BCA
      accountType: "Checking", // Default type
      bankName: "BCA", // Default for BCA statements
    };
    
    // Extract account number using improved regex patterns for BCA statements
    // Try multiple patterns to be more robust
    const accountNumberPatterns = [
      /BANK CENTRAL ASIA\s+TBK[\s\S]*?(\d{6,12})/i,
      /No\s*(?:Rekening|Account)\s*:?\s*(\d{6,12})/i,
      /(?:Account|Rekening)\s*(?:Number|No)\s*:?\s*(\d{6,12})/i,
      /Number\s*:?\s*(\d{6,12})/i,
      /Nomor\s*(?:Rekening)?\s*:?\s*(\d{6,12})/i,
      /(\d{10})/ // Last resort - look for 10 digit numbers
    ];
    
    for (const pattern of accountNumberPatterns) {
      const match = pdfText.match(pattern);
      if (match && match[1]) {
        accountInfo.accountNumber = match[1].trim();
        break;
      }
    }
    
    // If we still don't have an account number, try extracting from filename
    if (!accountInfo.accountNumber) {
      const filenameNumMatch = fileInfo.name.match(/\d{6,12}/);
      if (filenameNumMatch) {
        accountInfo.accountNumber = filenameNumMatch[0];
      }
    }
    
    // Extract account name - multiple patterns for BCA statements
    const accountNamePatterns = [
      /Name\s*:?\s*([^\n\r]+)/i,
      /Nama\s*:?\s*([^\n\r]+)/i,
      /Customer\s*:?\s*([^\n\r]+)/i,
      /Nama\s*Nasabah\s*:?\s*([^\n\r]+)/i,
      /Account\s*Holder\s*:?\s*([^\n\r]+)/i
    ];
    
    for (const pattern of accountNamePatterns) {
      const match = pdfText.match(pattern);
      if (match && match[1]) {
        // Clean up the account name - remove any numeric prefixes or excess spaces
        accountInfo.accountName = match[1].trim().replace(/^\d+\s*/, '');
        break;
      }
    }
    
    // If still no account name, use a cleaned version of the filename
    if (!accountInfo.accountName || accountInfo.accountName.length < 2) {
      accountInfo.accountName = fileInfo.name.replace(/[^a-zA-Z ]/g, ' ').trim();
      if (accountInfo.accountName.length < 2) {
        accountInfo.accountName = "BCA Account Holder";
      }
    }
    
    console.log("Extracted account info:", accountInfo);
    
    // Improved transaction parsing for BCA bank statements
    const transactions = [];
    
    // Split the text into lines for processing
    const lines = pdfText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    console.log(`Found ${lines.length} lines of text`);
    
    // More comprehensive patterns for BCA statements
    const datePattern = /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/; // Matches date patterns like 01/03 or 01/03/2023
    
    // BCA uses comma as thousands separator and period for decimals in IDR
    // Example: 1,000.00 or 1.000,00 depending on locale
    const amountPatterns = [
      /([\d,]+\.\d{2})/, // Format: 1,000.00
      /([\d.]+,\d{2})/, // Format: 1.000,00
      /([\d,]+)(?:\s*IDR)?/ // Format without decimals: 1,000 or 1,000 IDR
    ];
    
    // Enhanced keywords for BCA transaction types
    const creditKeywords = [
      "SETORAN", "TRANSFER DARI", "TRANSFER CR", "CR", "CREDIT", "DEPOSIT", "SETOR",
      "INCOMING", "MASUK", "FROM", "DARI", "TRF DARI", "BY", "RTL E-BANKING CR",
      "SWITCHING CR", "KLIKPAY CR", "VA CR", "GIRO CR"
    ];
    
    const debitKeywords = [
      "TARIKAN", "TRANSFER KE", "TRANSFER DB", "PEMBAYARAN", "TARIK", "DB", "DEBIT",
      "PAYMENT", "BIAYA", "KELUAR", "TO", "KE", "TRF KE", "RTGS DB", "RTL E-BANKING DB",
      "SWITCHING DB", "KLIKPAY DB", "VA DB", "GIRO DB", "BAYAR", "BELI"
    ];
    
    // Initialize variables to track transaction info across lines
    let currentDate = "";
    let currentBalance = "";
    let transactionBuffer = "";
    let inTransactionSection = false;
    
    // First pass: Identify the transaction section in the statement
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toUpperCase();
      
      // Look for transaction table headers (common in BCA statements)
      if (line.includes("TANGGAL") && (line.includes("KETERANGAN") || line.includes("DESCRIPTION")) && 
          (line.includes("JUMLAH") || line.includes("AMOUNT") || line.includes("MUTASI"))) {
        inTransactionSection = true;
        console.log("Found transaction section header at line:", i);
        continue;
      }
      
      // Check for end of transaction section
      if (inTransactionSection && 
          (line.includes("TOTAL MUTASI") || line.includes("TOTAL AMOUNT") || 
           line.includes("END OF STATEMENT") || line.includes("AKHIR LAPORAN"))) {
        inTransactionSection = false;
        console.log("End of transaction section at line:", i);
        continue;
      }
      
      // Only process lines in the transaction section or if we haven't found a transaction section yet
      if (!inTransactionSection && i > 50) continue;
      
      // Skip lines that are too short or don't look like transactions
      if (line.length < 5) continue;
      
      // Look for date patterns as an indicator of transaction lines
      const dateMatch = lines[i].match(datePattern);
      if (!dateMatch) continue;
      
      // When we find a date, process the potential transaction
      const transactionDate = dateMatch[1];
      currentDate = transactionDate;
      
      // Extract the whole line as transaction data
      let description = lines[i].replace(dateMatch[0], "").trim();
      let amount = "";
      let transactionType = "";
      
      // Look for amount in this line
      let amountFound = false;
      for (const amountPattern of amountPatterns) {
        const amountMatch = lines[i].match(amountPattern);
        if (amountMatch) {
          amount = amountMatch[1];
          description = description.replace(amountMatch[0], "").trim();
          amountFound = true;
          break;
        }
      }
      
      // If no amount on this line, check the next few lines
      if (!amountFound) {
        let j = 1;
        while (!amountFound && j < 3 && i + j < lines.length) {
          for (const amountPattern of amountPatterns) {
            const amountMatch = lines[i + j].match(amountPattern);
            if (amountMatch) {
              amount = amountMatch[1];
              // Append this line to the description
              description += " " + lines[i + j].replace(amountMatch[0], "").trim();
              amountFound = true;
              break;
            }
          }
          if (!amountFound) {
            // If no amount found, this line might be a continuation of the description
            description += " " + lines[i + j].trim();
          }
          j++;
        }
      }
      
      // Skip if we still don't have an amount
      if (!amount) continue;
      
      // Clean up description - remove multiple spaces and known noise patterns
      description = description
        .replace(/\s+/g, ' ')
        .replace(/BALANCE|SALDO|MUTASI|AMOUNT/gi, '')
        .trim();
      
      // Determine transaction type based on keywords or patterns
      const lineUpperCase = lines[i].toUpperCase();
      const descriptionUpperCase = description.toUpperCase();
      
      // Check for credit/debit indicators
      const isCredit = creditKeywords.some(keyword => lineUpperCase.includes(keyword) || descriptionUpperCase.includes(keyword));
      const isDebit = debitKeywords.some(keyword => lineUpperCase.includes(keyword) || descriptionUpperCase.includes(keyword));
      
      if (isCredit) {
        transactionType = "CREDIT";
      } else if (isDebit) {
        transactionType = "DEBIT";
      } else {
        // Try to infer from context
        if (description.toUpperCase().includes("DARI") || description.toUpperCase().includes("FROM")) {
          transactionType = "CREDIT";
        } else if (description.toUpperCase().includes("KE") || description.toUpperCase().includes("TO") || 
                  description.toUpperCase().includes("BAYAR") || description.toUpperCase().includes("PAYMENT")) {
          transactionType = "DEBIT";
        } else {
          // Default to DEBIT if unclear (more common in statements)
          transactionType = "DEBIT";
        }
      }
      
      // Clean up the amount - standardize format
      const cleanAmount = amount.replace(/[^\d,.]/g, '');
      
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
        description: description || "Transaction",
        amount: cleanAmount,
        balance: currentBalance,
        rawData: { 
          info: "Transaction extracted from PDF file",
          lineText: lines[i],
          timestamp: new Date().toISOString()
        }
      };
      
      transactions.push(transaction);
    }
    
    // If the first pass didn't find transactions, try the alternative block-based approach
    if (transactions.length === 0) {
      console.log("No transactions found with primary method, trying alternative approach");
      
      // Look for blocks of text that might contain transaction data
      const transactionBlocks = pdfText.match(/(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)[^\n\r]+((?:[\d,.]+\.?\d{0,2})|(?:[\d.]+,?\d{0,2}))/g) || [];
      
      for (const block of transactionBlocks) {
        const dateMatch = block.match(datePattern);
        let amount = "";
        
        // Try all amount patterns
        for (const amountPattern of amountPatterns) {
          const amountMatch = block.match(amountPattern);
          if (amountMatch) {
            amount = amountMatch[1];
            break;
          }
        }
        
        if (dateMatch && amount) {
          const transactionDate = dateMatch[1];
          
          // Extract description - everything between date and amount
          let description = block;
          
          // Remove the date
          if (dateMatch.index !== undefined) {
            description = description.substring(dateMatch.index + dateMatch[0].length).trim();
          }
          
          // Remove the amount
          description = description.replace(amount, "").trim();
          
          // Clean up description
          description = description
            .replace(/\s+/g, ' ')
            .replace(/BALANCE|SALDO|MUTASI|AMOUNT/gi, '')
            .trim();
          
          if (description.length < 3) {
            description = "Transaction";
          }
          
          // Determine transaction type
          const blockUpperCase = block.toUpperCase();
          const descriptionUpperCase = description.toUpperCase();
          
          const isCredit = creditKeywords.some(keyword => 
            blockUpperCase.includes(keyword) || descriptionUpperCase.includes(keyword)
          );
          
          const isDebit = debitKeywords.some(keyword => 
            blockUpperCase.includes(keyword) || descriptionUpperCase.includes(keyword)
          );
          
          let transactionType;
          if (isCredit) {
            transactionType = "CREDIT";
          } else if (isDebit) {
            transactionType = "DEBIT";
          } else {
            // Try to infer from context
            if (description.toUpperCase().includes("DARI") || description.toUpperCase().includes("FROM")) {
              transactionType = "CREDIT";
            } else if (description.toUpperCase().includes("KE") || description.toUpperCase().includes("TO") || 
                      description.toUpperCase().includes("BAYAR") || description.toUpperCase().includes("PAYMENT")) {
              transactionType = "DEBIT";
            } else {
              transactionType = "DEBIT"; // Default
            }
          }
          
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
            amount: amount.replace(/[^\d,.]/g, ''),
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
