import {
  Branch,
  User,
  Customer,
  Product,
  BOM,
  Account,
  DocumentPrefix,
  Quotation,
  Invoice,
  CreditDebitNote,
  Receipt,
  ProductionRecord,
  StockAdjustment,
  StockTake,
  InterBranchTransfer,
  Vendor,
  PurchaseOrder,
  VendorInvoice,
  PaymentVoucher,
  JournalEntry,
  SyncLog,
  SupabaseConfig,
  GoogleSheetsConfig
} from './types';

export const initialBranches: Branch[] = [
  {
    id: 'BB01',
    code: 'HQ',
    name: 'สำนักงานใหญ่ (กรุงเทพฯ)',
    address: '123/45 ถนนสีลม แขวงสุริยวงศ์ เขตบางรัก กรุงเทพมหานคร 10500',
    phone: '02-123-4567',
    companyName: 'บริษัท คู๊ด เบฟเวอเรจ จำกัด',
    taxId: '0105563000123',
    vatRate: 7
  },
  {
    id: 'BB02',
    code: 'CM',
    name: 'สาขาเชียงใหม่',
    address: '88/1 ถนนห้วยแก้ว ตำบลสุเทพ อำเภอเมืองเชียงใหม่ จังหวัดเชียงใหม่ 50200',
    phone: '053-987-654',
    companyName: 'บริษัท คู๊ด เบฟเวอเรจ จำกัด (สาขาเชียงใหม่)',
    taxId: '0105563000123',
    vatRate: 7
  },
  {
    id: 'BB03',
    code: 'KK',
    name: 'สาขาขอนแก่น',
    address: '999/99 ถนนมิตรภาพ ตำบลในเมือง อำเภอเมืองขอนแก่น จังหวัดขอนแก่น 40000',
    phone: '043-321-456',
    companyName: 'บริษัท คู๊ด เบฟเวอเรจ จำกัด (สาขาขอนแก่น)',
    taxId: '0105563000123',
    vatRate: 7
  }
];

export const initialUsers: User[] = [
  { id: 'usr-1', username: 'admin', name: 'คุณสมชาย ใจดี', role: 'Admin', branchId: 'BB01' },
  { id: 'usr-2', username: 'wipa', name: 'คุณวิภา แสนสุข', role: 'Manager', branchId: 'BB02' },
  { id: 'usr-3', username: 'kiat', name: 'คุณเกียรติศักดิ์ มั่นคง', role: 'Staff', branchId: 'BB03' }
];

export const initialCustomers: Customer[] = [
  {
    id: 'cust-1',
    code: 'CUST001',
    name: 'บริษัท มั่งมี ค้าขาย จำกัด',
    creditLimit: 500000,
    phone: '02-333-4444',
    address: '456 ถนนพหลโยธิน แขวงสามเสนใน เขตพญาไท กรุงเทพฯ 10400',
    taxId: '0105562001111'
  },
  {
    id: 'cust-2',
    code: 'CUST002',
    name: 'ร้าน วันดี ซุปเปอร์มาร์เก็ต',
    creditLimit: 100000,
    phone: '081-333-5555',
    address: '12/3 ถนนห้วยแก้ว ตำบลช้างเผือก อำเภอเมืองเชียงใหม่ เชียงใหม่ 50300',
    taxId: '1100223344551'
  },
  {
    id: 'cust-3',
    code: 'CUST003',
    name: 'หจก. อุดมทรัพย์ ทรวดทรง',
    creditLimit: 200000,
    phone: '038-112-233',
    address: '77 หมู่ 4 ตำบลแสนสุข อำเภอเมืองชลบุรี ชลบุรี 20130',
    taxId: '0205563004433'
  }
];

export const initialProducts: Product[] = [
  // Finished Goods (FG)
  {
    id: 'prod-1',
    code: 'PROD01',
    name: 'น้ำสมุนไพรออร์แกนิกเก๊กฮวยขวด (350ml)',
    category: 'FG',
    barcode: '8850123450011',
    unit: 'ขวด',
    prices: { BB01: 25, BB02: 27, BB03: 26 },
    stocks: { BB01: 500, BB02: 300, BB03: 250 }
  },
  {
    id: 'prod-2',
    code: 'PROD02',
    name: 'น้ำมะตูมแท้สูตรโบราณขวด (350ml)',
    category: 'FG',
    barcode: '8850123450022',
    unit: 'ขวด',
    prices: { BB01: 30, BB02: 32, BB03: 31 },
    stocks: { BB01: 400, BB02: 250, BB03: 200 }
  },
  {
    id: 'prod-3',
    code: 'PROD03',
    name: 'เครื่องดื่มกระเจี๊ยบผสมน้ำผึ้ง (350ml)',
    category: 'FG',
    barcode: '8850123450039',
    unit: 'ขวด',
    prices: { BB01: 28, BB02: 30, BB03: 29 },
    stocks: { BB01: 350, BB02: 200, BB03: 180 }
  },
  // Raw Materials (RM)
  {
    id: 'raw-1',
    code: 'RAW01',
    name: 'ดอกเก๊กฮวยแห้งเกรด A',
    category: 'RM',
    barcode: '8850123451018',
    unit: 'กิโลกรัม',
    prices: { BB01: 150, BB02: 155, BB03: 152 },
    stocks: { BB01: 50, BB02: 20, BB03: 15 }
  },
  {
    id: 'raw-2',
    code: 'RAW02',
    name: 'มะตูมแห้งแผ่นเกรดคัดสรร',
    category: 'RM',
    barcode: '8850123451025',
    unit: 'กิโลกรัม',
    prices: { BB01: 180, BB02: 185, BB03: 182 },
    stocks: { BB01: 40, BB02: 15, BB03: 10 }
  },
  {
    id: 'raw-3',
    code: 'RAW03',
    name: 'ดอกกระเจี๊ยบแห้งอินทรีย์',
    category: 'RM',
    barcode: '8850123451032',
    unit: 'กิโลกรัม',
    prices: { BB01: 160, BB02: 165, BB03: 162 },
    stocks: { BB01: 30, BB02: 15, BB03: 12 }
  },
  {
    id: 'raw-4',
    code: 'RAW04',
    name: 'น้ำตาลทรายขาวบริสุทธิ์',
    category: 'RM',
    barcode: '8850123451049',
    unit: 'กิโลกรัม',
    prices: { BB01: 25, BB02: 26, BB03: 25.5 },
    stocks: { BB01: 150, BB02: 80, BB03: 60 }
  },
  {
    id: 'raw-5',
    code: 'RAW05',
    name: 'น้ำผึ้งป่าแท้ธรรมชาติ',
    category: 'RM',
    barcode: '8850123451056',
    unit: 'ลิตร',
    prices: { BB01: 250, BB02: 260, BB03: 255 },
    stocks: { BB01: 20, BB02: 10, BB03: 8 }
  },
  {
    id: 'raw-6',
    code: 'RAW06',
    name: 'ขวดเปล่าพร้อมฝา 350ml',
    category: 'RM',
    barcode: '8850123451063',
    unit: 'ชิ้น',
    prices: { BB01: 2, BB02: 2.1, BB03: 2.05 },
    stocks: { BB01: 1000, BB02: 500, BB03: 400 }
  }
];

export const initialBoms: BOM[] = [
  {
    id: 'bom-1',
    fgProductId: 'prod-1', // เก๊กฮวย
    name: 'สูตรผลิตน้ำเก๊กฮวยขวดมาตรฐาน',
    ingredients: [
      { productId: 'raw-1', quantity: 0.01 }, // 10g
      { productId: 'raw-4', quantity: 0.05 }, // 50g
      { productId: 'raw-6', quantity: 1 }      // 1ขวด
    ]
  },
  {
    id: 'bom-2',
    fgProductId: 'prod-2', // มะตูม
    name: 'สูตรผลิตน้ำมะตูมสูตรต้นตำรับ',
    ingredients: [
      { productId: 'raw-2', quantity: 0.015 }, // 15g
      { productId: 'raw-4', quantity: 0.04 },  // 40g
      { productId: 'raw-6', quantity: 1 }
    ]
  },
  {
    id: 'bom-3',
    fgProductId: 'prod-3', // กระเจี๊ยบน้ำผึ้ง
    name: 'สูตรผลิตน้ำกระเจี๊ยบผสมน้ำผึ้งธรรมชาติ',
    ingredients: [
      { productId: 'raw-3', quantity: 0.012 }, // 12g
      { productId: 'raw-5', quantity: 0.02 },  // 20ml
      { productId: 'raw-4', quantity: 0.02 },  // 20g
      { productId: 'raw-6', quantity: 1 }
    ]
  }
];

export const initialAccounts: Account[] = [
  { id: '111100', code: '111100', name: 'เงินสด', type: 'Asset' },
  { id: '111200', code: '111200', name: 'เงินฝากธนาคารกระแสรายวัน', type: 'Asset' },
  { id: '111300', code: '111300', name: 'ลูกหนี้การค้า', type: 'Asset' },
  { id: '115100', code: '115100', name: 'สินค้าสำเร็จรูปคงเหลือ', type: 'Asset' },
  { id: '115200', code: '115200', name: 'วัตถุดิบคงเหลือ', type: 'Asset' },
  { id: '211100', code: '211100', name: 'เจ้าหนี้การค้า', type: 'Liability' },
  { id: '213000', code: '213000', name: 'ภาษีขาย', type: 'Liability' },
  { id: '214000', code: '214000', name: 'ภาษีซื้อ', type: 'Liability' },
  { id: '311100', code: '311100', name: 'ทุนเรือนหุ้น', type: 'Equity' },
  { id: '411100', code: '411100', name: 'รายได้จากการขายสินค้า', type: 'Revenue' },
  { id: '511100', code: '511100', name: 'ต้นทุนขาย', type: 'Expense' },
  { id: '511200', code: '511200', name: 'ค่าใช้จ่ายวัตถุดิบทางตรง', type: 'Expense' }
];

export const initialVendors: Vendor[] = [
  {
    id: 'vend-1',
    code: 'VEND001',
    name: 'บริษัท สวนเกษตรสมุนไพรไทย จำกัด',
    phone: '053-111-222',
    address: '101 หมู่ 7 ตำบลฝาง อำเภอฝาง เชียงใหม่ 50110',
    taxId: '0505562002222'
  },
  {
    id: 'vend-2',
    code: 'VEND002',
    name: 'หจก. น้ำตาลตระกูลหวานรุ่งเรือง',
    phone: '02-777-8888',
    address: '88 ถนนพระราม 3 แขวงบางโพงพาง เขตยานนาวา กรุงเทพฯ 10120',
    taxId: '0105553009988'
  },
  {
    id: 'vend-3',
    code: 'VEND003',
    name: 'โรงงานขวดแก้วไทยแลนด์บรรจุภัณฑ์',
    phone: '034-444-555',
    address: '23/1 ถนนเพชรเกษม ตำบลอ้อมน้อย อำเภอกระทุ่มแบน สมุทรสาคร 74130',
    taxId: '0745561001155'
  }
];

export const initialDocumentPrefixes: DocumentPrefix[] = [
  {
    branchId: 'BB01',
    quotationPrefix: 'QT-HQ-',
    invoicePrefix: 'INV-HQ-',
    poPrefix: 'PO-HQ-',
    productionPrefix: 'PR-HQ-',
    journalPrefix: 'JV-HQ-'
  },
  {
    branchId: 'BB02',
    quotationPrefix: 'QT-CM-',
    invoicePrefix: 'INV-CM-',
    poPrefix: 'PO-CM-',
    productionPrefix: 'PR-CM-',
    journalPrefix: 'JV-CM-'
  },
  {
    branchId: 'BB03',
    quotationPrefix: 'QT-KK-',
    invoicePrefix: 'INV-KK-',
    poPrefix: 'PO-KK-',
    productionPrefix: 'PR-KK-',
    journalPrefix: 'JV-KK-'
  }
];

// Document instances seed
export const initialQuotations: Quotation[] = [
  {
    id: 'qt-1',
    docNo: 'QT-HQ-001',
    customerId: 'cust-1',
    branchId: 'BB01',
    date: '2026-06-01',
    items: [
      { productId: 'prod-1', qty: 100, unitPrice: 25, total: 2500 },
      { productId: 'prod-2', qty: 50, unitPrice: 30, total: 1500 }
    ],
    subTotal: 4000,
    tax: 280,
    grandTotal: 4280,
    status: 'Confirmed',
    is_synced: true,
    synced_at: '2026-06-01T10:00:00Z',
    tabName: 'ใบเสนอราคา'
  },
  {
    id: 'qt-2',
    docNo: 'QT-HQ-002',
    customerId: 'cust-2',
    branchId: 'BB01',
    date: '2026-06-02',
    items: [
      { productId: 'prod-3', qty: 200, unitPrice: 28, total: 5600 }
    ],
    subTotal: 5600,
    tax: 392,
    grandTotal: 5992,
    status: 'Draft',
    is_synced: false,
    tabName: 'ใบเสนอราคา'
  }
];

export const initialInvoices: Invoice[] = [
  {
    id: 'inv-1',
    docNo: 'INV-HQ-001',
    quotationId: 'qt-1',
    customerId: 'cust-1',
    branchId: 'BB01',
    date: '2026-06-01',
    items: [
      { productId: 'prod-1', qty: 100, unitPrice: 25, total: 2500 },
      { productId: 'prod-2', qty: 50, unitPrice: 30, total: 1500 }
    ],
    subTotal: 4000,
    tax: 280,
    grandTotal: 4280,
    creator: 'คุณสมชาย ใจดี',
    is_synced: true,
    synced_at: '2026-06-01T10:02:00Z',
    tabName: 'บิลขาย'
  }
];

export const initialCreditDebitNotes: CreditDebitNote[] = [
  {
    id: 'cdn-1',
    docNo: 'CDN-HQ-001',
    invoiceId: 'inv-1',
    type: 'Credit',
    amount: 535, // 500 + 7% vat
    reason: 'พบสินค้าสมุนไพรเก๊กฮวยชำรุดเสียหาย ชวดมีรอยรั่วซึมจำนวน 20 ขวด คืนของเข้าคลัง',
    items: [
      { productId: 'prod-1', qty: 20, unitPrice: 25 }
    ],
    branchId: 'BB01',
    date: '2026-06-03',
    is_synced: true,
    synced_at: '2026-06-03T09:12:00Z',
    tabName: 'ใบลดหนี้และคืนสินค้า'
  }
];

export const initialReceipts: Receipt[] = [
  {
    id: 'rcp-1',
    docNo: 'RE-HQ-001',
    invoiceId: 'inv-1',
    customerId: 'cust-1',
    branchId: 'BB01',
    date: '2026-06-02',
    amountPaid: 4280,
    paymentMethod: 'Transfer',
    bankName: 'ธนาคารกสิกรไทย (KBANK)',
    is_synced: true,
    synced_at: '2026-06-02T13:45:00Z',
    tabName: 'ใบเสร็จรับเงิน'
  }
];

export const initialProductionRecords: ProductionRecord[] = [
  {
    id: 'pr-1',
    docNo: 'PR-HQ-001',
    bomId: 'bom-1',
    fgProductId: 'prod-1',
    qtyToProduce: 100,
    date: '2026-05-28',
    branchId: 'BB01',
    creator: 'คุณสมชาย ใจดี',
    is_synced: true,
    synced_at: '2026-05-28T08:30:00Z',
    tabName: 'บันทึกการผลิต'
  }
];

export const initialStockAdjustments: StockAdjustment[] = [
  {
    id: 'sa-1',
    docNo: 'ADJ-HQ-001',
    date: '2026-05-29',
    branchId: 'BB01',
    productId: 'raw-4', // Sugar
    type: 'Increase',
    qty: 20,
    reason: 'รับโอนแถมน้ำตาลจากโปรโมชั่นร้านคู่ค้าภายนอกคลัง',
    is_synced: true,
    synced_at: '2026-05-29T11:00:00Z',
    tabName: 'ปรับปรุงสต็อก'
  }
];

export const initialStockTakes: StockTake[] = [
  {
    id: 'st-1',
    docNo: 'ST-HQ-001',
    date: '2026-05-30',
    branchId: 'BB01',
    products: [
      { productId: 'prod-1', countedQty: 500, systemQty: 500, diffQty: 0 },
      { productId: 'raw-1', countedQty: 48, systemQty: 50, diffQty: -2 }
    ],
    is_synced: true,
    synced_at: '2026-05-30T17:00:00Z',
    tabName: 'บันทึกการตรวจนับสต็อก'
  }
];

export const initialTransfers: InterBranchTransfer[] = [
  {
    id: 'tf-1',
    docNo: 'TR-001',
    date: '2026-06-02',
    fromBranchId: 'BB01',
    toBranchId: 'BB02',
    items: [
      { productId: 'prod-1', qty: 50 },
      { productId: 'raw-6', qty: 100 }
    ],
    status: 'Received',
    is_synced: true,
    synced_at: '2026-06-02T16:20:00Z',
    tabName: 'โอนย้ายสินค้าระหว่างสาขา'
  }
];

export const initialPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'po-1',
    docNo: 'PO-HQ-001',
    date: '2026-05-25',
    vendorId: 'vend-1',
    destinationBranchId: 'BB01',
    items: [
      { productId: 'raw-1', qty: 30, unitPrice: 150 }
    ],
    subTotal: 4500,
    tax: 315,
    grandTotal: 4815,
    status: 'Sent',
    is_synced: true,
    synced_at: '2026-05-25T14:00:00Z',
    tabName: 'ใบสั่งซื้อ'
  }
];

export const initialVendorInvoices: VendorInvoice[] = [
  {
    id: 'vi-1',
    docNo: 'AP-INV-9988', // Vendor invoice no.
    systemDocNo: 'AP-HQ-001',
    poId: 'po-1',
    vendorId: 'vend-1',
    branchId: 'BB01',
    date: '2026-05-26',
    items: [
      { productId: 'raw-1', qty: 30, unitPrice: 150 }
    ],
    subTotal: 4500,
    tax: 315,
    grandTotal: 4815,
    is_synced: true,
    synced_at: '2026-05-26T10:15:00Z',
    tabName: 'บิลเจ้าหนี้'
  }
];

export const initialPaymentVouchers: PaymentVoucher[] = [
  {
    id: 'pv-1',
    docNo: 'PV-HQ-001',
    vendorInvoiceId: 'vi-1',
    vendorId: 'vend-1',
    branchId: 'BB01',
    date: '2026-05-27',
    amountPaid: 4815,
    paymentMethod: 'Transfer',
    is_synced: true,
    synced_at: '2026-05-27T15:30:00Z',
    tabName: 'ใบสำคัญจ่าย'
  }
];

export const initialJournalEntries: JournalEntry[] = [
  {
    id: 'jv-1',
    docNo: 'JV-HQ-001',
    refDocNo: 'INV-HQ-001',
    date: '2026-06-01',
    branchId: 'BB01',
    description: 'บันทึกการขายสินค้าตามใบกำกับภาษี INV-HQ-001 สาขา HQ',
    lines: [
      { accountId: '111300', debit: 4280, credit: 0 }, // ลูกหนี้การค้า dr
      { accountId: '411100', debit: 0, credit: 4000 }, // รายได้ cr
      { accountId: '213000', debit: 0, credit: 280 }   // ภาษีขาย cr
    ],
    is_synced: true,
    synced_at: '2026-06-01T10:02:00Z',
    tabName: 'สมุดรายวันทั่วไป'
  }
];

export const initialSyncLogs: SyncLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-06-04T12:00:00Z',
    docType: 'บิลขาย',
    docNo: 'INV-HQ-001',
    tabName: 'บิลขาย',
    status: 'Success',
    message: 'ส่งข้อมูลแถวที่ 1 สําเร็จ ไปยังแท็บ [บิลขาย] ข้อมูลลูกค้าคือกิลด์ มั่งมี'
  },
  {
    id: 'log-2',
    timestamp: '2026-06-04T12:15:00Z',
    docType: 'ใบเสร็จรับเงิน',
    docNo: 'RE-HQ-001',
    tabName: 'ใบเสร็จรับเงิน',
    status: 'Success',
    message: 'ส่งข้อมูลสํานักงานใหญ่ แถวที่ 1 สําเร็จ ไปยังแท็บ [ใบเสร็จรับเงิน] ยอดโอน 4,280.00 บาท'
  },
  {
    id: 'log-3',
    timestamp: '2026-06-04T12:30:00Z',
    docType: 'บันทึกการผลิต',
    docNo: 'PR-HQ-001',
    tabName: 'บันทึกการผลิต',
    status: 'Success',
    message: 'ส่งข้อมูลสูตรน้ำเก๊กฮวย แถวที่ 1 ไปยังแท็บ [บันทึกการผลิต] จํากัดโควตา Google สำเร็จ'
  },
  {
    id: 'log-4',
    timestamp: '2026-06-04T12:45:00Z',
    docType: 'บิลขาย',
    docNo: 'INV-CM-002',
    tabName: 'บิลขาย',
    status: 'Failed',
    message: 'Google Sheets API Error (403): Quota Exceeded or Invalid sheet permission'
  }
];

export const initialSupabaseConfig: SupabaseConfig = {
  url: 'https://xfxquhkgcchydwcnd2wd.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmeHF1aGtnY2NoeWR3Y25kMndkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5Njk4MDAsImV4cCI6MjA2NDU0NTgwMH0.anon_key_mock_example_129841892',
  serviceRoleKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmeHF1aGtnY2NoeWR3Y25kMndkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODk2OTgwMCwiZXhwIjoyMDY0NTQ1ODAwfQ.service_key_mock_example_38947192'
};

export const initialSheetsConfig: GoogleSheetsConfig = {
  spreadsheetId: '1BxiMVs0XRA5nFMdKv1HgS3u1Z6vUbwU2r9X5c_T2M_o',
  credentialsJson: JSON.stringify({
    type: "service_account",
    project_id: "erp-sync-sheets-backend",
    private_key_id: "a7e6f8a2cc1214088a2bf6de090dd418a09f87c1",
    private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDEc+\n[... KEY RE-EDITED FOR ENCRYPTION SECURITY ...]\n-----END PRIVATE KEY-----\n",
    client_email: "sheets-api-syncer@erp-sync-sheets-backend.iam.gserviceaccount.com"
  }, null, 2),
  syncIntervalMinutes: 5
};
