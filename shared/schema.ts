import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User model
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

// Bank Statement file model
export const bankStatements = pgTable("bank_statements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  fileName: text("file_name").notNull(),
  originalFileName: text("original_file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  status: text("status").notNull(), // 'pending', 'processing', 'completed', 'failed'
  errorMessage: text("error_message"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBankStatementSchema = createInsertSchema(bankStatements).omit({
  id: true,
  processedAt: true,
  createdAt: true,
});

// Transaction model to store extracted data
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  bankStatementId: integer("bank_statement_id").notNull(),
  accountNumber: text("account_number"),
  accountName: text("account_name"),
  currency: text("currency"),
  balance: text("balance"),
  accountType: text("account_type"),
  bankName: text("bank_name"),
  transactionDate: text("transaction_date").notNull(),
  transactionType: text("transaction_type"),
  description: text("description").notNull(),
  amount: text("amount").notNull(),
  rawData: jsonb("raw_data"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertBankStatement = z.infer<typeof insertBankStatementSchema>;
export type BankStatement = typeof bankStatements.$inferSelect;

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

// File upload status for tracking uploads
export const fileStatus = z.enum(['ready', 'uploading', 'processing', 'completed', 'failed']);
export type FileStatus = z.infer<typeof fileStatus>;

// File upload with progress information
export const uploadingFileSchema = z.object({
  id: z.string(),
  file: z.instanceof(File),
  status: fileStatus,
  progress: z.number().min(0).max(100),
  error: z.string().optional(),
});
export type UploadingFile = z.infer<typeof uploadingFileSchema>;

// Transaction data schema for API responses
export const transactionDataSchema = z.object({
  id: z.number().optional(),
  accountNumber: z.string().optional(),
  accountName: z.string().optional(),
  currency: z.string().optional(),
  balance: z.string().optional(),
  accountType: z.string().optional(),
  bankName: z.string().optional(),
  transactionDate: z.string(),
  transactionType: z.string().optional(),
  description: z.string(),
  amount: z.string(),
});
export type TransactionData = z.infer<typeof transactionDataSchema>;

// Bank statement result schema for API responses
export const bankStatementResultSchema = z.object({
  id: z.number(),
  fileName: z.string(),
  originalFileName: z.string(),
  status: fileStatus,
  transactions: z.array(transactionDataSchema).optional(),
  errorMessage: z.string().optional(),
  processedAt: z.string().optional(),
});
export type BankStatementResult = z.infer<typeof bankStatementResultSchema>;
