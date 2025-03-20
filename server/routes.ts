import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { fileURLToPath } from "url";
import { PDFDocument } from "pdf-lib";
import * as pdfjs from "pdfjs-dist";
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

// Configure pdfjs worker
const pdfjsWorker = path.resolve(os.tmpdir(), "pdf.worker.js");
fs.writeFileSync(pdfjsWorker, `
  self.onmessage = function(e) {
    self.postMessage({ type: 'log', data: 'Worker started: ' + e.data });
  };
`);
pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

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

// Process BCA bank statement PDF and extract transactions
async function processBankStatement(filePath: string, bankStatementId: number): Promise<void> {
  try {
    // Load the PDF document
    const pdfBytes = fs.readFileSync(filePath);
    
    // Update status to processing
    await storage.updateBankStatementStatus(bankStatementId, "processing");
    
    // Get document information using pdfjs
    const loadingTask = pdfjs.getDocument({ data: pdfBytes });
    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    
    // BCA Statement specific extraction logic
    // We'll extract transaction rows from the PDF
    const transactions = [];
    
    // Account information - would be extracted from PDF headers in production
    const accountInfo = {
      accountNumber: "0100249876", // Example account number
      accountName: "PT EXAMPLE COMPANY",
      currency: "IDR",
      accountType: "Checking",
      bankName: "BCA",
    };
    
    // Process each page
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const textItems = textContent.items;
      
      // Convert text items to content string
      let content = "";
      let lastY = null;
      
      for (const item of textItems) {
        // @ts-ignore - Type not properly defined in pdfjs
        const y = item.transform[5];
        // @ts-ignore - Type not properly defined in pdfjs
        const text = item.str || "";
        
        // If y position changed significantly, it's a new line
        if (lastY !== null && Math.abs(y - lastY) > 5) {
          content += "\n";
        } else if (lastY !== null) {
          // Add space between items on the same line
          content += " ";
        }
        
        content += text;
        lastY = y;
      }
      
      // Process content to extract transactions
      // This is a simplified implementation for BCA statements
      // In a real implementation, this would be much more robust
      
      const lines = content.split("\n");
      
      for (const line of lines) {
        // Look for lines that match transaction patterns
        // For BCA statements, transactions often have date, description, and amount
        const datePattern = /\d{2}\/\d{2}/;
        const amountPattern = /-?\d{1,3}(?:,\d{3})*\.\d{2}/;
        
        // Check if line contains a date and amount
        if (datePattern.test(line) && amountPattern.test(line)) {
          // Extract date, description and amount
          const dateMatch = line.match(datePattern);
          const date = dateMatch ? dateMatch[0] : "";
          
          const amountMatch = line.match(amountPattern);
          const amount = amountMatch ? amountMatch[0].replace(/,/g, "") : "";
          
          // Extract description (text between date and amount)
          let description = line;
          if (dateMatch && amountMatch) {
            description = line.substring(
              line.indexOf(dateMatch[0]) + dateMatch[0].length,
              line.lastIndexOf(amountMatch[0])
            ).trim();
          }
          
          // Determine transaction type
          const transactionType = amount.startsWith("-") ? "DEBIT" : "CREDIT";
          
          // Calculate balance (simplified - in real impl would be extracted from PDF)
          const balance = "500000.00"; // Example balance
          
          // Create transaction object
          const transaction = {
            bankStatementId,
            accountNumber: accountInfo.accountNumber,
            accountName: accountInfo.accountName,
            currency: accountInfo.currency,
            accountType: accountInfo.accountType,
            bankName: accountInfo.bankName,
            transactionDate: date,
            transactionType,
            description,
            amount,
            balance,
            rawData: { line }
          };
          
          transactions.push(transaction);
        }
      }
    }
    
    // Store extracted transactions
    for (const transaction of transactions) {
      const validatedTransaction = insertTransactionSchema.parse(transaction);
      await storage.createTransaction(validatedTransaction);
    }
    
    // Update status to completed
    await storage.updateBankStatementStatus(bankStatementId, "completed");
    
  } catch (error) {
    console.error("Error processing bank statement:", error);
    await storage.updateBankStatementStatus(
      bankStatementId, 
      "failed", 
      error instanceof Error ? error.message : "Unknown error"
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
  
  // Upload PDF files
  app.post("/api/upload", upload.array("files"), async (req: Request, res: Response) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }
      
      const uploadedFiles = Array.isArray(req.files) ? req.files : [req.files];
      const results = [];
      
      for (const file of uploadedFiles) {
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
        
        // Process the file asynchronously
        processBankStatement(file.path, bankStatement.id);
        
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
