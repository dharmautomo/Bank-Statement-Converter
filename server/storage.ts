import { 
  users, type User, type InsertUser,
  bankStatements, type BankStatement, type InsertBankStatement,
  transactions, type Transaction, type InsertTransaction,
  type FileStatus
} from "@shared/schema";

// Storage interface
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Bank statement methods
  createBankStatement(statement: InsertBankStatement): Promise<BankStatement>;
  getBankStatement(id: number): Promise<BankStatement | undefined>;
  getBankStatements(): Promise<BankStatement[]>;
  updateBankStatementStatus(id: number, status: FileStatus, errorMessage?: string): Promise<BankStatement>;
  
  // Transaction methods
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactionsByBankStatementId(bankStatementId: number): Promise<Transaction[]>;
  deleteTransactionsByBankStatementId(bankStatementId: number): Promise<void>;
}

// In-memory implementation
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private bankStatements: Map<number, BankStatement>;
  private transactions: Map<number, Transaction>;
  
  private userIdCounter: number;
  private bankStatementIdCounter: number;
  private transactionIdCounter: number;

  constructor() {
    this.users = new Map();
    this.bankStatements = new Map();
    this.transactions = new Map();
    
    this.userIdCounter = 1;
    this.bankStatementIdCounter = 1;
    this.transactionIdCounter = 1;
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  
  // Bank statement methods
  async createBankStatement(statement: InsertBankStatement): Promise<BankStatement> {
    const id = this.bankStatementIdCounter++;
    const now = new Date();
    
    const bankStatement: BankStatement = {
      ...statement,
      id,
      createdAt: now,
      processedAt: null
    };
    
    this.bankStatements.set(id, bankStatement);
    return bankStatement;
  }
  
  async getBankStatement(id: number): Promise<BankStatement | undefined> {
    return this.bankStatements.get(id);
  }
  
  async getBankStatements(): Promise<BankStatement[]> {
    return Array.from(this.bankStatements.values());
  }
  
  async updateBankStatementStatus(
    id: number, 
    status: FileStatus, 
    errorMessage?: string
  ): Promise<BankStatement> {
    const statement = this.bankStatements.get(id);
    
    if (!statement) {
      throw new Error(`Bank statement with id ${id} not found`);
    }
    
    const updatedStatement: BankStatement = {
      ...statement,
      status,
      errorMessage: errorMessage || statement.errorMessage,
      processedAt: status === 'completed' || status === 'failed' ? new Date() : statement.processedAt
    };
    
    this.bankStatements.set(id, updatedStatement);
    return updatedStatement;
  }
  
  // Transaction methods
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const id = this.transactionIdCounter++;
    const now = new Date();
    
    const newTransaction: Transaction = {
      ...transaction,
      id,
      createdAt: now
    };
    
    this.transactions.set(id, newTransaction);
    return newTransaction;
  }
  
  async getTransactionsByBankStatementId(bankStatementId: number): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).filter(
      transaction => transaction.bankStatementId === bankStatementId
    );
  }
  
  async deleteTransactionsByBankStatementId(bankStatementId: number): Promise<void> {
    for (const [id, transaction] of this.transactions.entries()) {
      if (transaction.bankStatementId === bankStatementId) {
        this.transactions.delete(id);
      }
    }
  }
}

// Export the storage instance
export const storage = new MemStorage();
