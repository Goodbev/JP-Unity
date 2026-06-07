export interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  companyName?: string;
  taxId?: string;
  vatRate?: number;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'Admin' | 'Manager' | 'Staff';
  branchId: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  creditLimit: number;
  phone: string;
  address: string;
  taxId: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: 'FG' | 'RM'; // FG = Finished Goods, RM = Raw Materials
  barcode: string;
  unit: string;
  prices: { [branchId: string]: number }; // Price per branch
  stocks: { [branchId: string]: number }; // Stock qty per branch
  is_active?: boolean;
}

export interface BomIngredient {
  productId: string; // Must be category 'RM'
  quantity: number;
}

export interface BOM {
  id: string;
  fgProductId: string; // Must be category 'FG'
  name: string;
  ingredients: BomIngredient[];
  updatedAt?: string;
  is_active?: boolean;
}

export interface QuotationItem {
  productId: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Quotation {
  id: string;
  docNo: string;
  customerId: string;
  branchId: string;
  date: string;
  items: QuotationItem[];
  subTotal: number;
  tax: number;
  grandTotal: number;
  status: 'Draft' | 'Confirmed';
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ใบเสนอราคา';
}

export interface InvoiceItem {
  productId: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  docNo: string;
  quotationId?: string;
  customerId: string;
  branchId: string;
  date: string;
  items: InvoiceItem[];
  subTotal: number;
  tax: number;
  grandTotal: number;
  creator: string;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'บิลขาย';
}

export interface CreditDebitNoteItem {
  productId: string;
  qty: number;
  unitPrice: number;
}

export interface CreditDebitNote {
  id: string;
  docNo: string;
  invoiceId: string;
  type: 'Credit' | 'Debit';
  amount: number;
  reason: string;
  items: CreditDebitNoteItem[];
  branchId: string;
  date: string;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ใบลดหนี้และคืนสินค้า';
}

export interface Receipt {
  id: string;
  docNo: string;
  invoiceId: string;
  customerId: string;
  branchId: string;
  date: string;
  amountPaid: number;
  paymentMethod: 'Cash' | 'Transfer';
  bankName?: string;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ใบเสร็จรับเงิน';
}

export interface ProductionRecord {
  id: string;
  docNo: string;
  bomId: string;
  fgProductId: string;
  qtyToProduce: number;
  date: string;
  branchId: string;
  creator: string;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'บันทึกการผลิต';
}

export interface StockAdjustment {
  id: string;
  docNo: string;
  date: string;
  branchId: string;
  productId: string;
  type: 'Increase' | 'Decrease';
  qty: number;
  reason: string;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ปรับปรุงสต็อก';
}

export interface StockTakeProduct {
  productId: string;
  countedQty: number;
  systemQty: number;
  diffQty: number;
}

export interface StockTake {
  id: string;
  docNo: string;
  date: string;
  branchId: string;
  products: StockTakeProduct[];
  is_synced: boolean;
  synced_at?: string;
  tabName: 'บันทึกการตรวจนับสต็อก';
}

export interface InterBranchTransfer {
  id: string;
  docNo: string;
  date: string;
  fromBranchId: string;
  toBranchId: string;
  items: { productId: string; qty: number }[];
  status: 'Pending' | 'Shipped' | 'Received';
  is_synced: boolean;
  synced_at?: string;
  tabName: 'โอนย้ายสินค้าระหว่างสาขา';
}

export interface Vendor {
  id: string;
  code: string;
  name: string;
  phone: string;
  address: string;
  taxId: string;
}

export interface PurchaseOrderItem {
  productId: string;
  qty: number;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  docNo: string;
  date: string;
  vendorId: string;
  destinationBranchId: string;
  items: PurchaseOrderItem[];
  subTotal: number;
  tax: number;
  grandTotal: number;
  status: 'Draft' | 'Sent';
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ใบสั่งซื้อ';
}

export interface VendorInvoice {
  id: string;
  docNo: string; // Vendor's invoice number
  systemDocNo: string; // Internally generated (Guide number)
  poId?: string;
  vendorId: string;
  branchId: string;
  date: string;
  items: { productId: string; qty: number; unitPrice: number }[];
  subTotal: number;
  tax: number;
  grandTotal: number;
  is_synced: boolean;
  synced_at?: string;
  tabName: 'บิลเจ้าหนี้';
}

export interface PaymentVoucher {
  id: string;
  docNo: string;
  vendorInvoiceId: string;
  vendorId: string;
  branchId: string;
  date: string;
  amountPaid: number;
  paymentMethod: 'Cash' | 'Transfer';
  is_synced: boolean;
  synced_at?: string;
  tabName: 'ใบสำคัญจ่าย';
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
}

export interface JournalEntryLine {
  accountId: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  docNo: string;
  refDocNo?: string;
  date: string;
  branchId: string;
  description: string;
  lines: JournalEntryLine[];
  is_synced: boolean;
  synced_at?: string;
  tabName: 'สมุดรายวันทั่วไป';
}

export interface SyncLog {
  id: string;
  timestamp: string;
  docType: string;
  docNo: string;
  tabName: string;
  status: 'Success' | 'Failed';
  message: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  isConnected?: boolean;
}

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  credentialsJson?: string;
  syncIntervalMinutes?: number;
  spreadsheetUrl?: string;
  autoRefreshInterval?: number;
  isConnected?: boolean;
}

export interface DocumentPrefix {
  branchId: string;
  quotationPrefix: string;
  invoicePrefix: string;
  poPrefix: string;
  productionPrefix: string;
  journalPrefix: string;
}
