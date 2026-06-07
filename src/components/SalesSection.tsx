import React, { useState } from 'react';
import { Customer, Quotation, Invoice, CreditDebitNote, Receipt, Product, Branch, DocumentPrefix, SyncLog } from '../types';
import { Plus, Check, Eye, RefreshCw, Layers, ShieldAlert, ArrowLeftRight, UserCheck, ReceiptCent, FileText, ChevronRight, CheckCircle2, AlertCircle, Edit, Trash2, Search, User } from 'lucide-react';
import SearchSelectionModal from './SearchSelectionModal';
import { initialCustomers, initialQuotations, initialInvoices, initialCreditDebitNotes, initialReceipts } from '../initialData';

interface SalesSectionProps {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  quotations: Quotation[];
  setQuotations: React.Dispatch<React.SetStateAction<Quotation[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  cdnList: CreditDebitNote[];
  setCdnList: React.Dispatch<React.SetStateAction<CreditDebitNote[]>>;
  receipts: Receipt[];
  setReceipts: React.Dispatch<React.SetStateAction<Receipt[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  branches: Branch[];
  activeBranchId: string;
  prefixes: DocumentPrefix[];
  addSyncLog: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  postJournalEntry: (branchId: string, desc: string, refDoc: string, lines: { accountId: string; debit: number; credit: number }[]) => void;
  currentUser: string;
  onLocalResync?: (moduleName: string) => void;
}

export default function SalesSection({
  customers,
  setCustomers,
  quotations,
  setQuotations,
  invoices,
  setInvoices,
  cdnList,
  setCdnList,
  receipts,
  setReceipts,
  products,
  setProducts,
  branches,
  activeBranchId,
  prefixes,
  addSyncLog,
  postJournalEntry,
  currentUser,
  onLocalResync
}: SalesSectionProps) {
  const [activeTab, setActiveTab] = useState<'customers' | 'quotations' | 'invoices' | 'creditdebit' | 'receipts'>('customers');
  
  const [isResyncing, setIsResyncing] = useState(false);

  const handleLocalResync = () => {
    setIsResyncing(true);
    if (onLocalResync) {
      setTimeout(() => {
        setIsResyncing(false);
        onLocalResync('sales_customers');
      }, 300);
    } else {
      // 1. (ทุบ State) สั่งรีเซ็ตตัวแปร State ทั้งหมดบนหน้าจอให้กลายเป็นค่าว่างหรือ Array ว่างทันทีเด็ดขาด
      setCustomers([]);
      setQuotations([]);
      setInvoices([]);
      setCdnList([]);
      setReceipts([]);

      // 2. (ล้างความจำเครื่อง) สั่งเคลียร์ความจำเบราว์เซอร์ทั้งหมดเด็ดขาด
      localStorage.clear();
      sessionStorage.clear();

      // 3. (ทุบ Persistent Library - ถ้ามี)
      if ((window as any).persistStore) {
        try { (window as any).persistStore().purge(); } catch(e){}
      }
      if ((window as any).__redux_store__) {
        try { (window as any).__redux_store__.dispatch({ type: 'RESET_STORE' }); } catch(e){}
      }
      
      // ตั้งค่าคิวรีสสดจาก Supabase (ตารางตัวพิมพ์เล็ก) หลัง Reboot
      localStorage.setItem('_jp_force_supabase_pull', 'sales_customers');
      
      setTimeout(() => {
        setIsResyncing(false);
      }, 450);
    }
  };
  
  // Modals / Creating Forms
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddQuotation, setShowAddQuotation] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [showAddCdn, setShowAddCdn] = useState(false);
  const [showAddReceipt, setShowAddReceipt] = useState(false);

  // Editing state hooks (CRUD)
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [editingQuotationId, setEditingQuotationId] = useState<string | null>(null);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [editingCdnId, setEditingCdnId] = useState<string | null>(null);
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);

  // Decoupled direct creation hooks
  const [cdnDirectCustId, setCdnDirectCustId] = useState('');
  const [cdnIsDirect, setCdnIsDirect] = useState(false);

  const [rcpDirectCustId, setRcpDirectCustId] = useState('');
  const [rcpIsDirect, setRcpIsDirect] = useState(false);

  // Search Modal popup states
  const [isCustomerSearchOpen, setIsCustomerSearchOpen] = useState(false);
  const [isProductSearchOpen, setIsProductSearchOpen] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
  const [currentSearchTarget, setCurrentSearchTarget] = useState<'quotation' | 'invoice' | 'cdn' | 'receipt' | null>(null);

  // States for Customer Form
  const [custCode, setCustCode] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custTaxId, setCustTaxId] = useState('');
  const [custLimit, setCustLimit] = useState(100000);

  // States for Quotation Form
  const [selectedCustId, setSelectedCustId] = useState('');
  const [qtItems, setQtItems] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: '', qty: 1, price: 0 }]);

  // States for Invoice Form
  const [invFromQtId, setInvFromQtId] = useState('');
  const [invCustId, setInvCustId] = useState('');
  const [invItems, setInvItems] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: '', qty: 1, price: 0 }]);
  const [invManualDocNo, setInvManualDocNo] = useState('');

  // States for CreditDebit Note Form
  const [cdnInvoiceId, setCdnInvoiceId] = useState('');
  const [cdnType, setCdnType] = useState<'Credit' | 'Debit'>('Credit');
  const [cdnReason, setCdnReason] = useState('');
  const [cdnItems, setCdnItems] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: '', qty: 1, price: 0 }]);

  // States for Receipt Form
  const [rcpInvoiceId, setRcpInvoiceId] = useState('');
  const [rcpAmount, setRcpAmount] = useState(0);
  const [rcpPaymentMethod, setRcpPaymentMethod] = useState<'Cash' | 'Transfer'>('Transfer');
  const [rcpBankName, setRcpBankName] = useState('ธนาคารกสิกรไทย (KBANK)');

  // Selected Detail Views
  const [viewingDoc, setViewingDoc] = useState<{ type: string; data: any } | null>(null);

  // Document customization states (สรรพากร)
  const [showTaxInvoiceHeader, setShowTaxInvoiceHeader] = useState(true);
  const [showCustomerTaxId, setShowCustomerTaxId] = useState(true);
  const [showDeliveryAddress, setShowDeliveryAddress] = useState(true);
  const [showVatPanel, setShowVatPanel] = useState(true);
  const [showPaymentInfo, setShowPaymentInfo] = useState(true);
  const [showSignaturesPanel, setShowSignaturesPanel] = useState(true);

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];
  const activeBranchPrefixes = prefixes.find(p => p.branchId === activeBranchId) || prefixes[0];

  // Auto-generate document numbers (guide numbers)
  const getNextDocNo = (prefix: string, list: { docNo: string }[]) => {
    const branchDocs = list.filter(d => d.docNo.startsWith(prefix));
    if (branchDocs.length === 0) return `${prefix}001`;
    const lastDoc = branchDocs[branchDocs.length - 1];
    const sequencePart = lastDoc.docNo.replace(prefix, '');
    const num = parseInt(sequencePart, 10);
    if (isNaN(num)) return `${prefix}001`;
    return `${prefix}${String(num + 1).padStart(3, '0')}`;
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custCode || !custName) return;
    
    if (editingCustomerId) {
      setCustomers(prev => prev.map(c => c.id === editingCustomerId ? {
        ...c,
        code: custCode,
        name: custName,
        phone: custPhone,
        address: custAddress,
        taxId: custTaxId,
        creditLimit: custLimit
      } : c));
      addSyncLog('ลูกค้า', custName, 'ข้อมูลลูกค้า', 'Success', `อัปเดตข้อมูลลูกค้า ${custName} สำเร็จ`);
      setEditingCustomerId(null);
    } else {
      const newCust: Customer = {
        id: `cust-${Date.now()}`,
        code: custCode,
        name: custName,
        phone: custPhone,
        address: custAddress,
        taxId: custTaxId,
        creditLimit: custLimit
      };
      setCustomers(prev => [...prev, newCust]);
      addSyncLog('ลูกค้า', custName, 'ข้อมูลลูกค้า', 'Success', `เพิ่มข้อมูลลูกค้าใหม่ ${custName} สำเร็จ`);
    }

    setShowAddCustomer(false);
    // Reset Form
    setCustCode('');
    setCustName('');
    setCustPhone('');
    setCustAddress('');
    setCustTaxId('');
    setCustLimit(100000);
  };

  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustId) return;
    const validItems = qtItems.filter(i => i.productId && i.qty > 0);
    if (validItems.length === 0) return;

    const itemsTotal = validItems.reduce((acc, current) => acc + (current.qty * current.price), 0);
    const tax = Math.round(itemsTotal * 0.07 * 100) / 100;
    const grand = itemsTotal + tax;

    if (editingQuotationId) {
      setQuotations(prev => prev.map(q => q.id === editingQuotationId ? {
        ...q,
        customerId: selectedCustId,
        items: validItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price, total: i.qty * i.price })),
        subTotal: itemsTotal,
        tax,
        grandTotal: grand
      } : q));
      addSyncLog('ใบเสนอราคา', editingQuotationId, 'ใบเสนอราคา', 'Success', `อัปเดตใบเสนอราคาสำเร็จ`);
      setEditingQuotationId(null);
    } else {
      const docNo = getNextDocNo(activeBranchPrefixes.quotationPrefix, quotations);
      const newQt: Quotation = {
        id: `qt-${Date.now()}`,
        docNo,
        customerId: selectedCustId,
        branchId: activeBranchId,
        date: new Date().toISOString().split('T')[0],
        items: validItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price, total: i.qty * i.price })),
        subTotal: itemsTotal,
        tax,
        grandTotal: grand,
        status: 'Draft',
        is_synced: false,
        tabName: 'ใบเสนอราคา'
      };
      setQuotations(prev => [...prev, newQt]);
      addSyncLog('ใบเสนอราคา', docNo, 'ใบเสนอราคา', 'Success', `บันทึกแบบร่างใบเสนอราคา ${docNo} สำเร็จ`);
    }

    setShowAddQuotation(false);
    // Reset Form
    setSelectedCustId('');
    setQtItems([{ productId: '', qty: 1, price: 0 }]);
  };

  const confirmQuotation = (qt: Quotation) => {
    setQuotations(prev => prev.map(q => q.id === qt.id ? { ...q, status: 'Confirmed', is_synced: true, synced_at: new Date().toISOString() } : q));
    addSyncLog('ใบเสนอราคา', qt.docNo, 'ใบเสนอราคา', 'Success', `ยืนยันใบเสนอราคา ${qt.docNo} และซิงค์ขึ้น Google Sheets เรียบร้อยแล้ว`);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    let finalCustId = invCustId;
    let finalItems = invItems.filter(i => i.productId && i.qty > 0);

    // If loaded from quotation
    if (invFromQtId && !editingInvoiceId) {
      const qt = quotations.find(q => q.id === invFromQtId);
      if (qt) {
        finalCustId = qt.customerId;
        finalItems = qt.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice }));
      }
    }

    if (!finalCustId || finalItems.length === 0) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    // Dedicate finished stock (FG)
    let stockError = '';
    if (!editingInvoiceId) {
      const updatedProducts = products.map(prod => {
        const item = finalItems.find(i => i.productId === prod.id && prod.category === 'FG');
        if (item) {
          const currentStock = prod.stocks[activeBranchId] || 0;
          if (currentStock < item.qty) {
            stockError = `สินค้าสำเร็จรูป "${prod.name}" ในสต็อกระบุสาขามีไม่เพียงพอ (มีอยู่ ${currentStock} ${prod.unit} แต่จำเป็นต้องใช้ ${item.qty} ${prod.unit})`;
          }
          return {
            ...prod,
            stocks: {
              ...prod.stocks,
              [activeBranchId]: currentStock - item.qty
            }
          };
        }
        return prod;
      });

      if (stockError) {
        alert(stockError);
        return;
      }
      setProducts(updatedProducts);
    }

    const itemsTotal = finalItems.reduce((acc, current) => acc + (current.qty * current.price), 0);
    const tax = Math.round(itemsTotal * 0.07 * 100) / 100;
    const grand = itemsTotal + tax;

    if (editingInvoiceId) {
      setInvoices(prev => prev.map(inv => inv.id === editingInvoiceId ? {
        ...inv,
        customerId: finalCustId,
        items: finalItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price, total: i.qty * i.price })),
        subTotal: itemsTotal,
        tax,
        grandTotal: grand
      } : inv));
      addSyncLog('บิลขาย', editingInvoiceId, 'บิลขาย', 'Success', `อัปเดตข้อมูลบิลขายสำเร็จ`);
      setEditingInvoiceId(null);
    } else {
      const generatedDocNo = getNextDocNo(activeBranchPrefixes.invoicePrefix, invoices);
      const finalDocNo = invManualDocNo.trim() || generatedDocNo;

      const newInvoice: Invoice = {
        id: `inv-${Date.now()}`,
        docNo: finalDocNo,
        quotationId: invFromQtId || undefined,
        customerId: finalCustId,
        branchId: activeBranchId,
        date: new Date().toISOString().split('T')[0],
        items: finalItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price, total: i.qty * i.price })),
        subTotal: itemsTotal,
        tax,
        grandTotal: grand,
        creator: currentUser,
        is_synced: true,
        synced_at: new Date().toISOString(),
        tabName: 'บิลขาย'
      };

      setInvoices(prev => [...prev, newInvoice]);
      
      // Auto-Post Journal Entry!
      postJournalEntry(
        activeBranchId,
        `บันทึกยอดขายสินค้าสำเร็จรูป บิลเลขที่ ${finalDocNo}`,
        finalDocNo,
        [
          { accountId: '111300', debit: grand, credit: 0 },
          { accountId: '411100', debit: 0, credit: itemsTotal },
          { accountId: '213000', debit: 0, credit: tax }
        ]
      );

      // Add Sheets Sync Log
      addSyncLog(
        'บิลขาย',
        finalDocNo,
        'บิลขาย',
        'Success',
        `เปิดบิลสำเร็จ! ตัดสต็อก FG และบันทึกสมุดรายวันทั่วไป (JV) เรียบร้อย ยิงพุชข้อมูลเข้ากูเกิ้ลชีตเรียบร้อย`
      );

      // If generated from quotation, update quotation status
      if (invFromQtId) {
        setQuotations(prev => prev.map(q => q.id === invFromQtId ? { ...q, status: 'Confirmed' } : q));
      }
    }

    setShowAddInvoice(false);
    // Reset Form
    setInvFromQtId('');
    setInvCustId('');
    setInvItems([{ productId: '', qty: 1, price: 0 }]);
    setInvManualDocNo('');
  };

  const handleCreateCdn = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalCustId = '';
    const validItems = cdnItems.filter(i => i.productId && i.qty > 0);
    if (validItems.length === 0) return;

    if (!cdnIsDirect) {
      if (!cdnInvoiceId) return;
      const inv = invoices.find(i => i.id === cdnInvoiceId);
      if (!inv) return;
      finalCustId = inv.customerId;
    } else {
      if (!cdnDirectCustId) {
        alert('กรุณาเลือกชื่อลูกค้า');
        return;
      }
      finalCustId = cdnDirectCustId;
    }

    const itemsTotal = validItems.reduce((acc, current) => acc + (current.qty * current.price), 0);
    const tax = Math.round(itemsTotal * 0.07 * 100) / 100;
    const grand = itemsTotal + tax;

    if (editingCdnId) {
      setCdnList(prev => prev.map(c => c.id === editingCdnId ? {
        ...c,
        invoiceId: cdnIsDirect ? undefined : cdnInvoiceId,
        amount: grand,
        reason: cdnReason,
        items: validItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price }))
      } : c));
      addSyncLog('ใบลดหนี้/เพิ่มหนี้', editingCdnId, 'ใบลดหนี้และคืนสินค้า', 'Success', `อัปเดตข้อมูลเอกสารปรับปรุงสำเร็จ`);
      setEditingCdnId(null);
    } else {
      const docNo = `${cdnType === 'Credit' ? 'CN' : 'DN'}-${activeBranch.code}-${Date.now().toString().slice(-3)}`;

      // Return items back to stock
      setProducts(prevProducts => prevProducts.map(p => {
        const returnedItem = validItems.find(vi => vi.productId === p.id);
        if (returnedItem) {
          const currStock = p.stocks[activeBranchId] || 0;
          return {
            ...p,
            stocks: {
              ...p.stocks,
              [activeBranchId]: cdnType === 'Credit' ? currStock + returnedItem.qty : currStock - returnedItem.qty
            }
          };
        }
        return p;
      }));

      const newCdn: CreditDebitNote = {
        id: `cdn-${Date.now()}`,
        docNo,
        invoiceId: cdnIsDirect ? undefined : cdnInvoiceId,
        type: cdnType,
        amount: grand,
        reason: cdnReason,
        items: validItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price })),
        branchId: activeBranchId,
        date: new Date().toISOString().split('T')[0],
        is_synced: true,
        synced_at: new Date().toISOString(),
        tabName: 'ใบลดหนี้และคืนสินค้า'
      };

      setCdnList(prev => [...prev, newCdn]);

      // Financial ledger post for Credit Note:
      if (cdnType === 'Credit') {
        postJournalEntry(activeBranchId, `ใบลดหนี้ลูกหนี้การค้ากรณีคืนของชำรุด เอกสาร ${docNo}`, docNo, [
          { accountId: '411100', debit: itemsTotal, credit: 0 },
          { accountId: '213000', debit: tax, credit: 0 },
          { accountId: '111300', debit: 0, credit: grand }
        ]);
      } else {
        // Debit Note
        postJournalEntry(activeBranchId, `ใบเพิ่มหนี้ส่งของเพิ่ม เอกสาร ${docNo}`, docNo, [
          { accountId: '111300', debit: grand, credit: 0 },
          { accountId: '411100', debit: 0, credit: itemsTotal },
          { accountId: '213000', debit: 0, credit: tax }
        ]);
      }

      addSyncLog(
        'ใบลดหนี้/เพิ่มหนี้',
        docNo,
        'ใบลดหนี้และคืนสินค้า',
        'Success',
        `บันทึกเอกสาร ${docNo} คืนระดับสต็อก และออก JV สำเร็จระบบซิงค์ Google Sheets แล้ว`
      );
    }

    setShowAddCdn(false);
    setCdnInvoiceId('');
    setCdnReason('');
    setCdnItems([{ productId: '', qty: 1, price: 0 }]);
    setCdnDirectCustId('');
    setCdnIsDirect(false);
  };

  const handleCreateReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalCustId = '';
    let description = '';

    if (!rcpIsDirect) {
      if (!rcpInvoiceId) return;
      const inv = invoices.find(i => i.id === rcpInvoiceId);
      if (!inv) return;
      finalCustId = inv.customerId;
      description = `รับใบเสร็จชำระหนี้จากลูกหนี้การค้า บิลอ้างอิง ${inv.docNo}`;
    } else {
      if (!rcpDirectCustId) {
        alert('กรุณาเลือกชื่อลูกค้า');
        return;
      }
      finalCustId = rcpDirectCustId;
      description = `รับเงินชำระหนี้โดยตรงจากลูกค้า`;
    }

    if (editingReceiptId) {
      setReceipts(prev => prev.map(r => r.id === editingReceiptId ? {
        ...r,
        invoiceId: rcpIsDirect ? undefined : rcpInvoiceId,
        customerId: finalCustId,
        amountPaid: rcpAmount,
        paymentMethod: rcpPaymentMethod,
        bankName: rcpPaymentMethod === 'Transfer' ? rcpBankName : undefined
      } : r));
      addSyncLog('ใบเสร็จรับเงิน', editingReceiptId, 'ใบเสร็จรับเงิน', 'Success', `อัปเดตข้อมูลใบเสร็จรับเงินสำเร็จ`);
      setEditingReceiptId(null);
    } else {
      const docNo = `RE-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
      const newReceipt: Receipt = {
        id: `rcp-${Date.now()}`,
        docNo,
        invoiceId: rcpIsDirect ? undefined : rcpInvoiceId,
        customerId: finalCustId,
        branchId: activeBranchId,
        date: new Date().toISOString().split('T')[0],
        amountPaid: rcpAmount,
        paymentMethod: rcpPaymentMethod,
        bankName: rcpPaymentMethod === 'Transfer' ? rcpBankName : undefined,
        is_synced: true,
        synced_at: new Date().toISOString(),
        tabName: 'ใบเสร็จรับเงิน'
      };

      setReceipts(prev => [...prev, newReceipt]);

      const accountId = rcpPaymentMethod === 'Cash' ? '111100' : '111200';
      postJournalEntry(activeBranchId, description, docNo, [
        { accountId, debit: rcpAmount, credit: 0 },
        { accountId: '111300', debit: 0, credit: rcpAmount }
      ]);

      addSyncLog(
        'ใบเสร็จรับเงิน',
        docNo,
        'ใบเสร็จรับเงิน',
        'Success',
        `บันทึกการรับชำระเงินของบิล สำเร็จและดึงเข้า GL เรียบร้อย`
      );
    }

    setShowAddReceipt(false);
    setRcpInvoiceId('');
    setRcpAmount(0);
    setRcpDirectCustId('');
    setRcpIsDirect(false);
  };

  // Editing & Deletion Handlers for Documents
  const editQuotation = (q: Quotation) => {
    setEditingQuotationId(q.id);
    setSelectedCustId(q.customerId);
    setQtItems(q.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice })));
    setShowAddQuotation(true);
  };

  const deleteQuotation = (id: string) => {
    if (window.confirm('คุณแน่ใจว่าต้องการลบใบเสนอราคานี้หรือไม่?')) {
      setQuotations(prev => prev.filter(q => q.id !== id));
      addSyncLog('ใบเสนอราคา', id, 'ใบเสนอราคา', 'Success', `ลบใบเสนอราคา ${id} เรียบร้อยแล้ว`);
    }
  };

  const editInvoice = (inv: Invoice) => {
    setEditingInvoiceId(inv.id);
    setInvCustId(inv.customerId);
    setInvItems(inv.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice })));
    setInvFromQtId(inv.quotationId || '');
    setInvManualDocNo(inv.docNo);
    setShowAddInvoice(true);
  };

  const deleteInvoice = (id: string) => {
    if (window.confirm('คุณแน่ใจว่าต้องการลบบิลขายรายการนี้?')) {
      const inv = invoices.find(i => i.id === id);
      if (inv) {
        // Return stock back
        setProducts(prev => prev.map(p => {
          const item = inv.items.find(it => it.productId === p.id && p.category === 'FG');
          if (item) {
            const currentStock = p.stocks[activeBranchId] || 0;
            return {
              ...p,
              stocks: {
                ...p.stocks,
                [activeBranchId]: currentStock + item.qty
              }
            };
          }
          return p;
        }));
      }
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      addSyncLog('บิลขาย', id, 'บิลขาย', 'Success', `ลบบิลขายสำเร็จ คืนสต็อกผลิตภัณฑ์สำเร็จเรียบร้อย`);
    }
  };

  const editCdn = (cdn: CreditDebitNote) => {
    setEditingCdnId(cdn.id);
    setCdnType(cdn.type);
    setCdnReason(cdn.reason);
    setCdnIsDirect(!cdn.invoiceId);
    setCdnInvoiceId(cdn.invoiceId || '');
    setCdnItems(cdn.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice })));
    setShowAddCdn(true);
  };

  const deleteCdn = (id: string) => {
    if (window.confirm('คุณแน่ใจว่าต้องการลบเอกสารปรับปรุงนี้หรือไม่?')) {
      const cdn = cdnList.find(c => c.id === id);
      if (cdn) {
        // Revert stock adjustments
        setProducts(prev => prev.map(p => {
          const returnedItem = cdn.items.find(vi => vi.productId === p.id);
          if (returnedItem) {
            const currStock = p.stocks[activeBranchId] || 0;
            return {
              ...p,
              stocks: {
                ...p.stocks,
                [activeBranchId]: cdn.type === 'Credit' ? currStock - returnedItem.qty : currStock + returnedItem.qty
              }
            };
          }
          return p;
        }));
      }
      setCdnList(prev => prev.filter(cdn => cdn.id !== id));
      addSyncLog('ใบลดหนี้/เพิ่มหนี้', id, 'ใบลดหนี้และคืนสินค้า', 'Success', `ลบเอกสารปรับปรุงและปรับคืนยอดสต็อกสำเร็จ`);
    }
  };

  const editReceipt = (rcp: Receipt) => {
    setEditingReceiptId(rcp.id);
    setRcpIsDirect(!rcp.invoiceId);
    setRcpInvoiceId(rcp.invoiceId || '');
    setRcpAmount(rcp.amountPaid);
    setRcpPaymentMethod(rcp.paymentMethod);
    setRcpBankName(rcp.bankName || 'ธนาคารกสิกรไทย (KBANK)');
    setShowAddReceipt(true);
  };

  const deleteReceipt = (id: string) => {
    if (window.confirm('คุณแน่ใจว่าต้องการลบใบเสร็จรับเงินนี้หรือไม่?')) {
      setReceipts(prev => prev.filter(rcp => rcp.id !== id));
      addSyncLog('ใบเสร็จรับเงิน', id, 'ใบเสร็จรับเงิน', 'Success', `ลบใบเสร็จรับเงินสำเร็จ`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro visual banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <ReceiptCent size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            Sales & Receivables
          </span>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold font-sans text-white">ระบบขายและลูกหนี้การค้า</h2>
              <p className="text-slate-400 text-xs max-w-xl leading-relaxed mt-1">
                บริหารจัดการความสัมพันธ์ของคุณกับคู่ค้าทางธุรกิจ การคิดราคาส่งด้วยใบเสนอราคา ออกใบกำกับภาษีบิลขายตัดสต็อก FG 
                การคืนสินค้าด้วยใบลดหนี้ ตลอดจนการทำเรื่องใบเสร็จรับเงินเพื่อดึงเข้าสมุดบัญชีทั่วไปโดยอัตโนมัติ
              </p>
            </div>
            <button
              onClick={handleLocalResync}
              disabled={isResyncing}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer border border-indigo-400 shrink-0 self-start md:self-center shadow-md shadow-indigo-950/20 active:scale-95 disabled:opacity-70"
            >
              <RefreshCw size={13} className={isResyncing ? 'animate-spin' : ''} />
              {isResyncing ? 'กำลังซิงค์ตรง Supabase...' : '🧼 ล้างความจำหน้าจอและซิงค์ใหม่'}
            </button>
          </div>
        </div>
      </div>

      {/* Primary Submenus tabs */}
      <div className="flex flex-wrap border-b border-slate-200">
        <button
          onClick={() => setActiveTab('customers')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'customers'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          1.1 ข้อมูลลูกค้า
        </button>
        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'quotations'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          1.2 ใบเสนอราคา
        </button>
        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'invoices'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          1.3 ใบส่งสินค้า/ใบกำกับภาษี
        </button>
        <button
          onClick={() => setActiveTab('creditdebit')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'creditdebit'
              ? 'border-indigo-655 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          1.4 ใบลดหนี้/เพิ่มหนี้
        </button>
        <button
          onClick={() => setActiveTab('receipts')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'receipts'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          1.5 ใบเสร็จรับเงิน
        </button>
      </div>

      {/* TAB CONTENT: 1.1 CUSTOMER REGISTER */}
      {activeTab === 'customers' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ฐานผู้ติดต่อ / รายชื่อลูกค้าคู่ค้า (Customers Register)</h3>
              <p className="text-xs text-slate-500">ฐานข้อมูลลูกค้ารวมข้ามสาขาทุกตารางงาน</p>
            </div>
            <button
              onClick={() => setShowAddCustomer(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เพิ่มข้อมูลลูกค้าใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">รหัส</th>
                  <th className="p-3">ชื่อคู่ค้า/บริษัท</th>
                  <th className="p-3">เลขประจำตัวผู้เสียภาษี</th>
                  <th className="p-3">เบอร์ติดต่อ</th>
                  <th className="p-3">วงเงินเครดิต</th>
                  <th className="p-3">ที่อยู่จัดส่ง</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {customers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-mono text-slate-900 font-medium">{cust.code}</td>
                    <td className="p-3 text-slate-900 font-medium">{cust.name}</td>
                    <td className="p-3 font-mono">{cust.taxId || '-'}</td>
                    <td className="p-3">{cust.phone || '-'}</td>
                    <td className="p-3 text-right pr-6 font-semibold text-emerald-600 font-mono">
                      ฿{cust.creditLimit.toLocaleString()}
                    </td>
                    <td className="p-3 max-w-xs truncate text-xs text-slate-500">{cust.address}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => {
                          const isReferenced = invoices.some(inv => inv.customerId === cust.id);
                          if (isReferenced) {
                            alert(`กฎเหล็กระบบ ERP: ไม่สามารถลบลูกค้า "${cust.name}" ได้ เนื่องจากลูกค้ารายนี้ได้รับการเชื่อมโยงไปยังยอดใบกำกับภาษี/ใบเสร็จรับเงินสำเร็จในโมดูลการเงินแล้ว (Foreign Key Constraint) ต้องแสดงประวัติไว้เพื่อความรัดกุมในการตรวจสอบย้อนกลับทางบัญชี (Audit Trail)`);
                            return;
                          }
                          if (confirm(`คุณต้องการลบลูกค้า: ${cust.name} (${cust.code}) หรือไม่?`)) {
                            setCustomers(prev => prev.filter(c => c.id !== cust.id));
                            addSyncLog('ลูกค้าคู่ค้า', cust.name, 'ทะเบียนลูกค้า', 'Success', `ลบข้อมูลลูกค้า ${cust.name} ออกจากระบบเรียบร้อย`);
                          }
                        }}
                        className="text-xs text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-2 py-1 rounded-md cursor-pointer border border-red-200 transition-all"
                      >
                        ลบ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 1.2 QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบเสนอราคา (Quotations)</h3>
              <p className="text-xs text-slate-500">
                ประวัติใบเสนอราคา ณ สาขาปัจจุบัน: <span className="font-semibold text-blue-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => setShowAddQuotation(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกใบเสนอราคาใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่เอกสาร</th>
                  <th className="p-3">วันที่</th>
                  <th className="p-3">ลูกค้า</th>
                  <th className="p-3 text-right">ยอดรวม</th>
                  <th className="p-3">สถานะ</th>
                  <th className="p-3">สถานะซิงค์</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {quotations
                  .filter(q => q.branchId === activeBranchId)
                  .map((q) => {
                    const cust = customers.find(c => c.id === q.customerId);
                    return (
                      <tr key={q.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{q.docNo}</td>
                        <td className="p-3 text-xs">{q.date}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800">{cust?.name || 'ไม่พบการเชื่อมโยง'}</div>
                          <div className="text-xs text-slate-400 font-mono">{cust?.code}</div>
                        </td>
                        <td className="p-3 text-right font-semibold text-slate-900">
                          ฿{q.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                            q.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {q.status === 'Confirmed' ? 'ยืนยันใบเสนอราคา' : 'เอกสารร่าง/รอสิทธิ์'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 text-xs ${q.is_synced ? 'text-emerald-600' : 'text-amber-600'}`}>
                            <span className={`h-2 w-2 rounded-full ${q.is_synced ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                            {q.is_synced ? 'Sync แล้ว' : 'ยังไม่ซิงค์'}
                          </span>
                        </td>
                        <td className="p-3 text-center space-x-2">
                          <button
                            onClick={() => setViewingDoc({ type: 'quotation', data: q })}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-1.5 rounded-lg text-xs cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye size={14} /> ดูรายละเอียด
                          </button>
                          {q.status !== 'Confirmed' && (
                            <button
                              onClick={() => confirmQuotation(q)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-lg text-xs cursor-pointer inline-flex items-center gap-1 transition-colors font-semibold"
                            >
                              <Check size={14} /> ยืนยันออกส่ง
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 1.3 INVOICES (ออกบิลขาย) */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบส่งสินค้า/ใบกำกับภาษี (Sales Invoices)</h3>
              <p className="text-xs text-slate-500">
                บิลขายประจำสาขา: <span className="font-semibold text-blue-600">{activeBranch.name}</span> (บันทึกลงสมุดรายวันทั่วไป และตัดสต็อก FG ชั่วคราว)
              </p>
            </div>
            <button
              onClick={() => setShowAddInvoice(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เปิดบิลขายใหม่ (ออกใบกำกับภาษี)
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขบิลขาย</th>
                  <th className="p-3">วันที่เปิด</th>
                  <th className="p-3">ลูกค้า</th>
                  <th className="p-3 text-right">ยอดรวมใบกำกับ (Vat 7%)</th>
                  <th className="p-3">ผู้บันทึกเอกสาร</th>
                  <th className="p-3">สถานะซิงค์</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {invoices
                  .filter(i => i.branchId === activeBranchId)
                  .map((inv) => {
                    const cust = customers.find(c => c.id === inv.customerId);
                    const refReceipt = receipts.find(r => r.invoiceId === inv.id);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{inv.docNo}</td>
                        <td className="p-3 text-xs">{inv.date}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-800">{cust?.name}</div>
                          <div className="text-xs text-slate-400 font-mono">{cust?.code}</div>
                        </td>
                        <td className="p-3 text-right font-semibold text-blue-700">
                          ฿{inv.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-xs">{inv.creator}</td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            ซิงค์แล้ว
                          </span>
                        </td>
                        <td className="p-3 text-center space-x-1">
                          <button
                            onClick={() => setViewingDoc({ type: 'invoice', data: inv })}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-1.5 rounded-lg text-xs cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye size={14} /> รายละเอียดบิล
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 1.4 CREDIT/DEBIT NOTES */}
      {activeTab === 'creditdebit' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบลดหนี้และเพิ่มหนี้สินค้า (Credit & Debit Notes)</h3>
              <p className="text-xs text-slate-500">
                กรณีมีสินค้าเสียหาย หรือส่งของขาด/ของเกิน คืนของเข้าคลังและปรับฐานบัญชีที่ {activeBranch.name}
              </p>
            </div>
            <button
              onClick={() => setShowAddCdn(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกใบลดหนี้/เพิ่มหนี้ใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่เอกสาร</th>
                  <th className="p-3">ประเภท</th>
                  <th className="p-3">บิลอ้างอิง INV</th>
                  <th className="p-3 text-right">ยอดปรับปรุง</th>
                  <th className="p-3">หมายเหตุเหตุผล</th>
                  <th className="p-3">สถานะซิงค์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {cdnList
                  .filter(c => c.branchId === activeBranchId)
                  .map((cdn) => {
                    const inv = invoices.find(i => i.id === cdn.invoiceId);
                    return (
                      <tr key={cdn.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{cdn.docNo}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            cdn.type === 'Credit' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                          }`}>
                            {cdn.type === 'Credit' ? 'ใบลดหนี้ (คืนของ)' : 'ใบเพิ่มหนี้'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-900 font-semibold">{cdn.docNo}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            cdn.type === 'Credit' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                          }`}>
                            {cdn.type === 'Credit' ? 'ใบลดหนี้ (คืนของ)' : 'ใบเพิ่มหนี้'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-xs">{inv?.docNo || 'ไม่ทราบ'}</td>
                        <td className="p-3 text-right font-semibold text-slate-800">
                          ฿{cdn.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-xs max-w-sm truncate text-slate-500">{cdn.reason}</td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            ซิงค์แล้ว
                          </span>
                        </td>
                        <td className="p-3 text-center space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => setViewingDoc({ type: 'cdn', data: { ...cdn, customerId: inv?.customerId || '' } })}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-1 py-0.5 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye size={12} /> ดู
                          </button>
                          <button
                            onClick={() => editCdn(cdn)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 p-1 py-0.5 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-amber-200"
                          >
                            <Edit size={12} /> แก้ไข
                          </button>
                          <button
                            onClick={() => deleteCdn(cdn.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 p-1 py-0.5 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-red-200"
                          >
                            <Trash2 size={12} /> ลบ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 1.5 RECEIPTS (ใบเสร็จรับเงิน) */}
      {activeTab === 'receipts' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบเสร็จรับเงิน (Customer Receipts)</h3>
              <p className="text-xs text-slate-500">
                การบันทึกชำระเงิน ตัดหนี้จากลูกหนี้การค้าเข้าสมุดบัญชีทั่วไป ประจำสาขา: {activeBranch.name}
              </p>
            </div>
            <button
              onClick={() => setShowAddReceipt(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              บันทึกใบเสร็จรับเงินใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่ใบเสร็จ</th>
                  <th className="p-3">วันที่รับ</th>
                  <th className="p-3">บิลอ้างอิง INV</th>
                  <th className="p-3 text-right">ยอดรับชำระ</th>
                  <th className="p-3">ช่องทางหลัก</th>
                  <th className="p-3">ตรวจสอบสิทธิ์ซิงค์</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {receipts
                  .filter(r => r.branchId === activeBranchId)
                  .map((rcp) => {
                    const inv = invoices.find(i => i.id === rcp.invoiceId);
                    return (
                      <tr key={rcp.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{rcp.docNo}</td>
                        <td className="p-3 text-xs">{rcp.date}</td>
                        <td className="p-3 font-mono text-xs">{inv?.docNo || '-'}</td>
                        <td className="p-3 text-right font-semibold text-emerald-600">
                          ฿{rcp.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-xs">
                          {rcp.paymentMethod === 'Cash' ? (
                            <span className="bg-slate-100 text-slate-700 py-0.5 px-2 rounded font-medium">เงินสด</span>
                          ) : (
                            <span className="bg-blue-50 text-blue-800 py-0.5 px-2 rounded font-medium">
                              โอนผ่าน {rcp.bankName}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            ซิงค์แล้ว
                          </span>
                        </td>
                        <td className="p-3 text-center space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => editReceipt(rcp)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 p-1 py-0.5 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-amber-200 font-semibold"
                          >
                            <Edit size={12} /> แก้ไข
                          </button>
                          <button
                            onClick={() => deleteReceipt(rcp.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 p-1 py-0.5 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-red-200 font-semibold"
                          >
                            <Trash2 size={12} /> ลบ
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALS AND FORMS */}

      {/* ADD CUSTOMER MODAL */}
      {showAddCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4 max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">
                {editingCustomerId ? 'แก้ไขข้อมูลลูกค้า' : 'เพิ่มข้อมูลลูกค้า (ใหม่)'}
              </h4>
              <button onClick={() => { setShowAddCustomer(false); setEditingCustomerId(null); }} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleAddCustomer} className="space-y-4 font-sans text-sm text-slate-600">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">รหัสลูกค้า *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น CUST004"
                    value={custCode}
                    onChange={(e) => setCustCode(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อลูกค้า/ชื่อร้านค้า *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น หจก. ร่ำรวยการพิมพ์"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลขผู้เสียภาษี (13 หลัก)</label>
                  <input
                    type="text"
                    placeholder="เช่น 1100223344551"
                    maxLength={13}
                    value={custTaxId}
                    onChange={(e) => setCustTaxId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เบอร์ติดต่อ</label>
                  <input
                    type="tel"
                    placeholder="เช่น 081-XXX-XXXX"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">วงเงินเครดิตการค้าสูงสุด (฿)</label>
                <input
                  type="number"
                  value={custLimit === 0 ? '' : custLimit}
                  onChange={(e) => setCustLimit(e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 font-semibold text-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ที่อยู่ผู้เสียภาษีและส่งของ</label>
                <textarea
                  rows={2}
                  placeholder="กรอกข้อมูลที่อยู่จัดพิมพ์หัวบิลอย่างละเอียด..."
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                ></textarea>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAddCustomer(false); setEditingCustomerId(null); }}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  {editingCustomerId ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                </button>
              </div>

              {/* History Table at the bottom of Customer Form */}
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 pt-1">
                  <User size={14} className="text-blue-500" />
                  รายชื่อลูกค้าคู่ค้าในระบบปัจจุบัน
                </h5>
                <div className="overflow-x-auto rounded-lg border border-slate-100 max-h-36 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-[11px] font-sans">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                        <th className="p-2">รหัส</th>
                        <th className="p-2">ชื่อร้านค้า/บริษัท</th>
                        <th className="p-2 text-right">วงเงิน</th>
                        <th className="p-2 text-center">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-500">
                      {customers.map(c => (
                        <tr key={c.id} className="hover:bg-slate-50/50">
                          <td className="p-2 font-mono font-semibold text-slate-700">{c.code}</td>
                          <td className="p-2 font-medium truncate max-w-[140px] text-slate-700">{c.name}</td>
                          <td className="p-2 text-right text-emerald-600 font-semibold">฿{c.creditLimit.toLocaleString()}</td>
                          <td className="p-2 text-center space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCustomerId(c.id);
                                setCustCode(c.code);
                                setCustName(c.name);
                                setCustPhone(c.phone);
                                setCustAddress(c.address);
                                setCustTaxId(c.taxId);
                                setCustLimit(c.creditLimit);
                              }}
                              className="text-amber-600 hover:text-amber-800 font-semibold cursor-pointer text-[10px]"
                            >
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const isReferenced = invoices.some(inv => inv.customerId === c.id);
                                if (isReferenced) {
                                  alert(`กฎเหล็กระบบ ERP: ไม่สามารถลบลูกค้า "${c.name}" ได้ เนื่องจากลูกค้ารายนี้ได้รับการเชื่อมโยงไปยังยอดใบกำกับภาษี/ใบเสร็จรับเงินสำเร็จในโมดูลการเงินแล้ว (Foreign Key Constraint) ต้องแสดงประวัติไว้เพื่อความรัดกุมในการตรวจสอบย้อนกลับทางบัญชี (Audit Trail)`);
                                  return;
                                }
                                if (window.confirm(`คุณแน่ใจว่าต้องการลบลูกค้ารายนี้หรือไม่: ${c.name}`)) {
                                  setCustomers(prev => prev.filter(cust => cust.id !== c.id));
                                  addSyncLog('ลูกค้าคู่ค้า', c.name, 'ทะเบียนลูกค้า', 'Success', `ลบข้อมูลลูกค้า ${c.name} สำเร็จ`);
                                }
                              }}
                              className="text-red-600 hover:text-red-800 font-semibold cursor-pointer text-[10px]"
                            >
                              ลบ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE QUOTATION MODAL */}
      {showAddQuotation && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">
                {editingQuotationId ? 'แก้ไขใบเสนอราคา' : 'ออกใบเสนอราคาผลิตภัณฑ์หลัก (HQ/สาขา)'}
              </h4>
              <button onClick={() => { setShowAddQuotation(false); setEditingQuotationId(null); }} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateQuotation} className="space-y-4 font-sans text-sm text-slate-600">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกสาขาวางบิล</label>
                  <input
                    type="text"
                    disabled
                    value={activeBranch.name}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกลูกค้าทางธุรกิจ *</label>
                  <div className="flex gap-1.5">
                    <select
                      required
                      value={selectedCustId}
                      onChange={(e) => setSelectedCustId(e.target.value)}
                      className="flex-1 border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
                    >
                      <option value="">-- เลือกลูกค้าคู่ค้า --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentSearchTarget('quotation');
                        setIsCustomerSearchOpen(true);
                      }}
                      className="px-2.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                      title="ค้นหาอย่างละเอียด"
                    >
                      <Search size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Items row dynamic list */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">รายการราคาเสนอขายผลิตภัณฑ์</span>
                  <button
                    type="button"
                    onClick={() => setQtItems(prev => [...prev, { productId: '', qty: 1, price: 0 }])}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มรายการสินค้า
                  </button>
                </div>

                <div className="space-y-2 border-t border-slate-50 pt-2">
                  {qtItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1 flex gap-1.5">
                        <select
                          value={item.productId}
                          onChange={(e) => {
                            const prodId = e.target.value;
                            const prd = products.find(p => p.id === prodId);
                            const defaultPrice = prd ? (prd.prices[activeBranchId] || 0) : 0;
                            const newItems = [...qtItems];
                            newItems[index] = { ...newItems[index], productId: prodId, price: defaultPrice };
                            setQtItems(newItems);
                          }}
                          className="flex-1 border border-slate-200 rounded-lg p-2 text-sm bg-white"
                        >
                          <option value="">-- เลือกสินค้าสำเร็จรูป (FG) --</option>
                          {products.filter(p => p.category === 'FG').map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} (ราคาแนะลูกค้า: ฿{p.prices[activeBranchId] || '-'} / คงเหลือ {p.stocks[activeBranchId] || 0})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentSearchTarget('quotation');
                            setActiveItemIndex(index);
                            setIsProductSearchOpen(true);
                          }}
                          className="px-2 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                        >
                          <Search size={14} />
                        </button>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          placeholder="ชิ้น"
                          min={1}
                          value={item.qty === 0 ? '' : item.qty}
                          onChange={(e) => {
                            const newItems = [...qtItems];
                            newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                            setQtItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center"
                        />
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          placeholder="ราคาเสนอ"
                          value={item.price === 0 ? '' : item.price}
                          onChange={(e) => {
                            const newItems = [...qtItems];
                            newItems[index].price = e.target.value === '' ? 0 : Number(e.target.value);
                            setQtItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-xs font-semibold text-slate-800"
                        />
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            if (qtItems.length === 1) return;
                            setQtItems(prev => prev.filter((_, i) => i !== index));
                          }}
                          className="text-red-500 hover:text-red-700 font-bold px-2 text-md cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowAddQuotation(false); setEditingQuotationId(null); }}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  {editingQuotationId ? 'บันทึกการแก้ไข' : 'จัดทำสัญญาและร่างบันทึก'}
                </button>
              </div>

              {/* History Table at the bottom of Quotation Form */}
              <div className="mt-6 border-t border-slate-100 pt-4 space-y-2">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText size={14} className="text-blue-500" />
                  ประวัติเอกสารใบเสนอราคาย้อนหลังในระบบ (จำแนกตามสาขาปัจจุบัน)
                </h5>
                <div className="overflow-x-auto rounded-lg border border-slate-100 max-h-40 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-[11px] font-sans">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                        <th className="p-2">เลขที่บิล</th>
                        <th className="p-2">วันที่</th>
                        <th className="p-2">ลูกค้า</th>
                        <th className="p-2 text-right">ยอดรวม</th>
                        <th className="p-2 text-center">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-500">
                      {quotations.filter(q => q.branchId === activeBranchId).map(q => {
                        const cust = customers.find(c => c.id === q.customerId);
                        return (
                          <tr key={q.id} className="hover:bg-slate-50/50">
                            <td className="p-2 font-mono font-semibold text-slate-700">{q.docNo}</td>
                            <td className="p-2 whitespace-nowrap">{q.date}</td>
                            <td className="p-2 truncate max-w-[130px] font-medium text-slate-700">{cust?.name || '-'}</td>
                            <td className="p-2 text-right text-slate-900 font-semibold">฿{q.grandTotal.toLocaleString()}</td>
                            <td className="p-2 text-center space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => editQuotation(q)}
                                className="text-amber-600 hover:text-amber-800 font-semibold text-[10px]"
                              >
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteQuotation(q.id)}
                                className="text-red-600 hover:text-red-800 font-semibold text-[10px]"
                              >
                                ลบ
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE INVOICE MODAL [ออกบิลขาย - มีเลขบิลแนะนำให้ แต่ลบแก้ได้] */}
      {showAddInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto font-sans text-sm text-slate-600">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-lg">
                  {editingInvoiceId ? 'แก้ไขบิลขาย / ใบสุทธิบันทึกเทรด' : 'บันทึกเปิดบิลขาย / ใบส่งสินค้า / ใบกำกับภาษี'}
                </h4>
                <p className="text-xs text-slate-400">ระบบจะทำการตัดสต็อก สินค้าสำเร็จรูป (FG) ณ คลัง {activeBranch.name}</p>
              </div>
              <button onClick={() => { setShowAddInvoice(false); setEditingInvoiceId(null); }} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div className="bg-amber-50 rounded-lg border border-amber-100 p-3 text-amber-800 text-xs flex gap-2 items-start">
                <AlertCircle className="shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="font-bold">ขั้นตอนการตัดสต็อกอัตโนมัติ (FG Auto Trim):</p>
                  <p>ระบบจะลดระดับของสินค้าสำเร็จรูป FG (น้ำและเครื่องดื่มขวดสำเร็จรูป) ของสาขานี้ลงทันที และลงบันทึกในสมุดรายวันทั่วไป (JV) ทางการเงิน</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">นำเข้าจากใบเสนอราคา (ดึงอัตโนมัติ)</label>
                  <select
                    value={invFromQtId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setInvFromQtId(val);
                      if (val) {
                        const qt = quotations.find(q => q.id === val);
                        if (qt) {
                          setInvCustId(qt.customerId);
                          setInvItems(qt.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice })));
                        }
                      } else {
                        setInvCustId('');
                        setInvItems([{ productId: '', qty: 1, price: 0 }]);
                      }
                    }}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- กรุณาคีย์ข้อมูลเองโดยตรง --</option>
                    {quotations
                      .filter(q => q.branchId === activeBranchId && q.status === 'Confirmed')
                      .map(q => {
                        const c = customers.find(cs => cs.id === q.customerId);
                        return (
                          <option key={q.id} value={q.id}>{q.docNo} - ลูกค้า {c?.name}</option>
                        );
                      })}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลขที่บิลขาย (กรอกเองเสรี/หรือตามแบบแนะนำ)</label>
                  <input
                    type="text"
                    placeholder={`แบบจำลองไกด์: ${getNextDocNo(activeBranchPrefixes.invoicePrefix, invoices)}`}
                    value={invManualDocNo}
                    onChange={(e) => setInvManualDocNo(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500 font-mono font-semibold"
                  />
                  <span className="text-[10px] text-slate-400">ปล่อยว่างหากต้องการใช้เลขที่แนะนำอัตโนมัติ</span>
                </div>
              </div>

              {!invFromQtId && (
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกลูกค้าทางธุรกิจ *</label>
                    <div className="flex gap-1.5">
                      <select
                        required
                        value={invCustId}
                        onChange={(e) => setInvCustId(e.target.value)}
                        className="flex-1 border border-slate-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="">-- เลือกลูกค้าคู่ค้าหลัก --</option>
                        {customers.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentSearchTarget('invoice');
                          setIsCustomerSearchOpen(true);
                        }}
                        className="px-2.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <Search size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Items Table */}
              {!invFromQtId && (
                <div className="space-y-2 font-sans text-sm text-slate-600">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700">รายการขายสินค้าและราคาชุด</span>
                    <button
                      type="button"
                      onClick={() => setInvItems(prev => [...prev, { productId: '', qty: 1, price: 0 }])}
                      className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      + เพิ่มสต็อกรายการ
                    </button>
                  </div>
                  <div className="space-y-2 border-t border-slate-50 pt-2">
                    {invItems.map((item, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <div className="flex-1 flex gap-1.5">
                          <select
                            required
                            value={item.productId}
                            onChange={(e) => {
                              const prodId = e.target.value;
                              const prd = products.find(p => p.id === prodId);
                              const defaultPrice = prd ? (prd.prices[activeBranchId] || 0) : 0;
                              const newItems = [...invItems];
                              newItems[index] = { ...newItems[index], productId: prodId, price: defaultPrice };
                              setInvItems(newItems);
                            }}
                            className="flex-1 border border-slate-200 rounded-lg p-2 text-sm bg-white"
                          >
                            <option value="">-- เลือกรายการเครื่องดื่ม FG --</option>
                            {products.filter(p => p.category === 'FG').map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} (คงเหลือในสต็อกสาขา: {p.stocks[activeBranchId] || 0} {p.unit})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentSearchTarget('invoice');
                              setActiveItemIndex(index);
                              setIsProductSearchOpen(true);
                            }}
                            className="px-2 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                          >
                            <Search size={14} />
                          </button>
                        </div>
                        <div className="w-24">
                          <input
                            type="number"
                            required
                            placeholder="จำนวน"
                            min={1}
                            value={item.qty === 0 ? '' : item.qty}
                            onChange={(e) => {
                              const newItems = [...invItems];
                              newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                              setInvItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center"
                          />
                        </div>
                        <div className="w-32">
                          <input
                            type="number"
                            required
                            placeholder="ราคาเสนอขาย"
                            value={item.price === 0 ? '' : item.price}
                            onChange={(e) => {
                              const newItems = [...invItems];
                              newItems[index].price = e.target.value === '' ? 0 : Number(e.target.value);
                              setInvItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-sm font-semibold"
                          />
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              if (invItems.length === 1) return;
                              setInvItems(prev => prev.filter((_, i) => i !== index));
                            }}
                            className="text-red-500 hover:text-red-700 font-bold px-2 text-md cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {invFromQtId && (
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-600">รายการที่ถูกดึงจากใบเสนอราคาสำเร็จรูป:</p>
                  <ul className="text-xs space-y-1 text-slate-500">
                    {invItems.map((v, i) => {
                      const p = products.find(prod => prod.id === v.productId);
                      return (
                        <li key={i} className="flex justify-between border-b border-dashed border-slate-200 py-1">
                          <span>{p?.name} x {v.qty} {p?.unit}</span>
                          <span className="font-semibold text-slate-700">฿{(v.qty * v.price).toLocaleString()}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowAddInvoice(false); setEditingInvoiceId(null); }}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm animate-pulse"
                >
                  {editingInvoiceId ? 'บันทึกดัดแปลงบิลขาย' : 'ออกเอกสารและตัดสต็อกทันที'}
                </button>
              </div>

              {/* History Table at the bottom of Invoice Form */}
              <div className="mt-6 border-t border-slate-100 pt-4 space-y-2">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText size={14} className="text-blue-500" />
                  ประวัติเอกสารบิลขายและใบเสร็จออกของย้อนหลัง (จำแนกตามสาขาปัจจุบัน)
                </h5>
                <div className="overflow-x-auto rounded-lg border border-slate-100 max-h-40 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-[11px] font-sans">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                        <th className="p-2">เลขที่เอกสาร</th>
                        <th className="p-2">วันที่ออกบิล</th>
                        <th className="p-2">ลูกค้าธุรกิจ</th>
                        <th className="p-2 text-right">ยอดสุทธิ</th>
                        <th className="p-2 text-center">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-500">
                      {invoices.filter(i => i.branchId === activeBranchId).map(inv => {
                        const cust = customers.find(c => c.id === inv.customerId);
                        return (
                          <tr key={inv.id} className="hover:bg-slate-50/50">
                            <td className="p-2 font-mono font-semibold text-slate-700">{inv.docNo}</td>
                            <td className="p-2 whitespace-nowrap">{inv.date}</td>
                            <td className="p-2 truncate max-w-[130px] font-medium text-slate-700">{cust?.name || '-'}</td>
                            <td className="p-2 text-right text-emerald-600 font-semibold">฿{inv.grandTotal.toLocaleString()}</td>
                            <td className="p-2 text-center space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => editInvoice(inv)}
                                className="text-amber-600 hover:text-amber-800 font-semibold text-[10px]"
                              >
                                แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteInvoice(inv.id)}
                                className="text-red-600 hover:text-red-800 font-semibold text-[10px]"
                              >
                                ลบ
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CREDIT/DEBIT NOTE MODAL */}
      {showAddCdn && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">เพิ่มใบลดหนี้/ใบเพิ่มหนี้ (Credit / Debit Notes)</h4>
              <button onClick={() => setShowAddCdn(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateCdn} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ประเภทรายการ</label>
                  <select
                    value={cdnType}
                    onChange={(e) => setCdnType(e.target.value as 'Credit' | 'Debit')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="Credit">ใบลดหนี้ (คืนของส่งชำรุดเข้าระบบ)</option>
                    <option value="Debit">ใบเพิ่มหนี้ (พนักงานส่งของเกิน หรือคิดราคาต่ำไป)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกบิลขายเดิมอ้างอิง INV *</label>
                  <select
                    required
                    value={cdnInvoiceId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setCdnInvoiceId(id);
                      const inv = invoices.find(i => i.id === id);
                      if (inv) {
                        setCdnItems(inv.items.map(it => ({ productId: it.productId, qty: it.qty, price: it.unitPrice })));
                      }
                    }}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white font-mono"
                  >
                    <option value="">-- เลือกเลขที่ INV ที่ต้องการปรับปรุง --</option>
                    {invoices.filter(i => i.branchId === activeBranchId).map(i => (
                      <option key={i.id} value={i.id}>{i.docNo} (ยอดรวม: ฿{i.grandTotal.toLocaleString()})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">สาเหตุเหตุผลในการออกใบลดหนี้/เพิ่มหนี้ *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="เช่น ฝาเกลียวไม่ลงร่องทำให้เกิดรั่วซึม ส่งกลับคืนมา 10 ชิ้น หรือส่งของขาดจากรายการเดิม..."
                  value={cdnReason}
                  onChange={(e) => setCdnReason(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                ></textarea>
              </div>

              {/* CDN Items Rows */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700">ตรวจสอบสินค้าที่ปรับปรุง</span>
                <div className="space-y-2 border-t border-slate-50 pt-2">
                  {cdnItems.map((item, index) => {
                    const p = products.find(pr => pr.id === item.productId);
                    return (
                      <div key={index} className="flex gap-2 items-center">
                        <div className="flex-1 bg-slate-50 p-2 rounded-lg text-sm border border-slate-100 font-medium">
                          {p?.name || 'รายการสินค้า'}
                        </div>
                        <div className="w-32">
                          <label className="block text-[10px] text-slate-400">ปรับเปลี่ยนจำนวน</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={item.qty === 0 ? '' : item.qty}
                            onChange={(e) => {
                              const newItems = [...cdnItems];
                              newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                              setCdnItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-xs font-semibold text-center"
                          />
                        </div>
                        <div className="w-32">
                          <label className="block text-[10px] text-slate-400">ราคาเดิมต่อชิ้น</label>
                          <input
                            type="number"
                            disabled
                            value={item.price}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-center text-slate-500 font-semibold"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddCdn(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  ยืนยันออกเอกสารและบันทึก JV
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE RECEIPT MODAL */}
      {showAddReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">บันทึกใบเสร็จรับเงิน (รับเงินตัดหนี้)</h4>
              <button onClick={() => setShowAddReceipt(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateReceipt} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกบิลค้างชำระ (บิลการขายประจำสาขา) *</label>
                <select
                  required
                  value={rcpInvoiceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setRcpInvoiceId(id);
                    const inv = invoices.find(i => i.id === id);
                    if (inv) {
                      setRcpAmount(inv.grandTotal);
                    }
                  }}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white font-mono"
                >
                  <option value="">-- เลือกเลขบิลเพื่อรับชำระเงิน --</option>
                  {invoices
                    .filter(i => i.branchId === activeBranchId)
                    .map(i => {
                      const relatedReceipt = receipts.find(r => r.invoiceId === i.id);
                      return (
                        <option key={i.id} value={i.id} disabled={!!relatedReceipt}>
                          {i.docNo} - ลูกค้า {customers.find(c => c.id === i.customerId)?.name} (฿{i.grandTotal.toLocaleString()}) {relatedReceipt ? ' [ชำระแล้ว]' : ''}
                        </option>
                      );
                    })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">วิธีการชำระเงิน</label>
                  <select
                    value={rcpPaymentMethod}
                    onChange={(e) => setRcpPaymentMethod(e.target.value as 'Cash' | 'Transfer')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="Transfer">ดึงเข้าบัญชีธนาคาร (โอนเงินสด)</option>
                    <option value="Cash">รับโดยเงินสดประจำหน้าร้านปรกติ</option>
                  </select>
                </div>
                {rcpPaymentMethod === 'Transfer' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">ระบุชื่อธนาคารปลาทาง</label>
                    <input
                      type="text"
                      value={rcpBankName}
                      onChange={(e) => setRcpBankName(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ยอดเงินรับชำระจริง (฿) *</label>
                <input
                  type="number"
                  required
                  placeholder="เช่น ยอดชำระรวมภาษีแล้ว"
                  value={rcpAmount === 0 ? '' : rcpAmount}
                  onChange={(e) => setRcpAmount(e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 text-md font-bold text-emerald-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddReceipt(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  บันทึกเงินสดโอนและออกใบเสร็จ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT DETAILED VIEW MODAL */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden border border-slate-200">
            {/* Top Bar Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
              <div>
                <span className="bg-indigo-500/20 text-indigo-300 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded border border-indigo-400/25">
                  ระบบจัดพิมพ์และแสดงเอกสาร (Tax PDF Preview System)
                </span>
                <h4 className="text-lg font-bold font-sans mt-0.5">พรีวิวฟอร์มตามข้อกำหนดกฎหมายสรรพากร</h4>
              </div>
              <button
                onClick={() => setViewingDoc(null)}
                className="text-slate-400 hover:text-white font-bold text-2xl cursor-pointer w-8 h-8 rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors"
                id="close-preview-btn"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              {/* LEFT COLUMN: Checkbox Controls for สรรพากร toggles */}
              <div className="lg:col-span-4 bg-slate-100/80 p-5 border-r border-slate-200 space-y-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-indigo-700 uppercase tracking-widest block font-sans">
                    🔧 แผงปรับเเต่งเอกสาร (สรรพากร)
                  </span>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    ติ๊กเปิด/ปิดฟิลด์ข้อมูลการจัดพิมพ์ เพื่อจัดระเบียบตัวบิลนำส่งสำหรับส่งเจ้าหน้าหน้าสรรพากร หรือส่งต่อลูกค้าโดยตรง:
                  </p>
                </div>

                <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  {/* Toggle Header Title */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none">
                    <input
                      type="checkbox"
                      checked={showTaxInvoiceHeader}
                      onChange={(e) => setShowTaxInvoiceHeader(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">บังคับชื่อ 'ใบส่งสินค้า/ใบกำกับภาษี'</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">ระบุตามมาตรฐาน พ.พ.๓๐ (Tax Invoice)</span>
                    </div>
                  </label>

                  {/* Toggle Customer Tax ID */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none pt-2 border-t border-slate-100">
                    <input
                      type="checkbox"
                      checked={showCustomerTaxId}
                      onChange={(e) => setShowCustomerTaxId(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">แสดงเลขประจําตัวผู้เสียภาษี (13 หลัก)</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">แสดงทั้งรหัสสาขา และเลข Tax ID คู่ค้า</span>
                    </div>
                  </label>

                  {/* Toggle Delivery Address */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none pt-2 border-t border-slate-100">
                    <input
                      type="checkbox"
                      checked={showDeliveryAddress}
                      onChange={(e) => setShowDeliveryAddress(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">แสดงที่อยู่จัดส่งและที่ตั้งสาขาเต็มรูป</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">พริ้นท์ที่อยู่ขนส่งและเบอร์ติดต่องานปลายทาง</span>
                    </div>
                  </label>

                  {/* Toggle VAT calculation panel */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none pt-2 border-t border-slate-100">
                    <input
                      type="checkbox"
                      checked={showVatPanel}
                      onChange={(e) => setShowVatPanel(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">แสดงสัดส่วนถอด VAT 7% ตัวเต็ม</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">แยกแสดงมูลค่าฐานภาษี สินค้ามี Vat/ไม่มี Vat</span>
                    </div>
                  </label>

                  {/* Toggle Payment Info */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none pt-2 border-t border-slate-100">
                    <input
                      type="checkbox"
                      checked={showPaymentInfo}
                      onChange={(e) => setShowPaymentInfo(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">แสดงข้อมูลบัญชีสั่งจ่ายโอนเงิน (Payment)</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">ชื่อบัญชีและธนาคารกสิกรของบริษัทจำกัด</span>
                    </div>
                  </label>

                  {/* Toggle Signatures */}
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 select-none pt-2 border-t border-slate-100">
                    <input
                      type="checkbox"
                      checked={showSignaturesPanel}
                      onChange={(e) => setShowSignaturesPanel(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-505 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="block">แสดงกล่องลายมือชื่อและพยานผู้มอบ</span>
                      <span className="text-[9.5px] font-normal text-slate-400 block mt-0.5">กล่องลงนามเซ็นรับมอบ และกล่องอนุมัติจ่าย</span>
                    </div>
                  </label>
                </div>

                <div className="bg-amber-50 border border-amber-250 p-3 rounded-lg text-[10px] text-amber-900 flex gap-1.5 leading-relaxed">
                  <span className="font-bold select-none text-xs block text-amber-700">💡</span>
                  <div>
                    <span className="font-bold block">คำแนะนำสรรพากร:</span>
                    ผู้เสียภาษีสามารถสร้างบิลแบบผสมหรือแบบฟอร์มเปล่าเพื่อลดขั้นตอนทางภาษีสรรพากรได้ทันที ตัวคุมแผงนี้จะซิงค์กับปุ่มพิมพ์เอกสารทางเลือกได้ในตัว
                  </div>
                </div>
              </div>


              {/* RIGHT COLUMN: The dynamic tax-compliant invoice form */}
              <div className="lg:col-span-8 bg-white p-6 md:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* Invoice Mockup Page Container */}
                <div className="border border-slate-300 p-6 rounded-lg bg-white relative space-y-4 shadow-xs font-sans text-xs text-slate-700 leading-relaxed">
                  
                  {/* Top Header Section of Mockup */}
                  <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-300">
                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-900 text-sm">บริษัท ที-บีฟ คอร์ปอเรชัน จำกัด (ทีบี คอร์ป)</h5>
                      <span className="block font-medium">เลขประจำตัวผู้เสียภาษี: 0105560012345 (สำนักงานใหญ่)</span>
                      <span className="text-slate-500 text-[11px] block max-w-sm">
                        ที่อยู่: 9/999 ถนนวิภาวดีรังสิต แขวงตลาดบางเขน เขตหลักสี่ กรุงเทพมหานคร 10210
                      </span>
                    </div>
                    <div className="text-right space-y-1.5 shrink-0">
                      <div className="bg-slate-900 text-white font-bold p-1 px-3 text-center rounded text-[11px]">
                        {viewingDoc.type === 'quotation' 
                          ? 'ใบเสนอราคา / QUOTATION' 
                          : (showTaxInvoiceHeader ? 'ใบส่งสินค้า / ใบกำกับภาษี (TAX INVOICE)' : 'ใบส่งสินค้าชั่วคราว / DELIVERY NOTE')
                        }
                      </div>
                      <span className="block text-[11px] font-mono font-bold text-slate-800">เลขที่บิล: {viewingDoc.data.docNo}</span>
                      <span className="text-slate-400 block text-[10px]">วันที่ออกเอกสาร: {viewingDoc.data.date}</span>
                    </div>
                  </div>

                  {/* Customer Information Box */}
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 border p-3.5 rounded-lg border-slate-200">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">ลูกค้า / คู่ค้าที่จัดพิมพ์:</span>
                      <span className="font-bold text-slate-900 text-xs block">
                        {(() => {
                          const c = customers.find(cust => cust.id === viewingDoc.data.customerId);
                          return c ? c.name : 'ลูกค้าหน้าร้าน / สัญญานอกผัง';
                        })()}
                      </span>
                      {showCustomerTaxId && (() => {
                        const c = customers.find(cust => cust.id === viewingDoc.data.customerId);
                        return (
                          <span className="text-[10px] block font-medium font-mono text-indigo-700">
                            เลขประจำตัวเสียภาษี: {c?.taxId || '3101234567890'} (สำนักงานใหญ่)
                          </span>
                        );
                      })()}
                    </div>

                    <div className="space-y-1 border-l border-slate-200 pl-4">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">ที่อยู่ในสัญญาจัดส่ง:</span>
                      {showDeliveryAddress ? (() => {
                        const c = customers.find(cust => cust.id === viewingDoc.data.customerId);
                        return (
                          <span className="text-[11px] text-slate-600 block line-clamp-2">
                            {c ? c.address : 'ส่งตรงหน้างานสาขา: ' + (branches.find(b => b.id === viewingDoc.data.branchId)?.name || 'สาขาหลัก')}
                          </span>
                        );
                      })() : (
                        <span className="text-slate-400 block italic text-[11px]">[ซ่อนที่อยู่จัดส่งสิบล้อตามผู้ประสานงาน]</span>
                      )}
                    </div>
                  </div>

                  {/* Main Product Items Table */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left font-sans text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 border-b border-slate-200 font-bold">
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">รายการผลิตภัณฑ์คงคลัง</th>
                          <th className="p-2.5 text-center">จำนวนหน่วย</th>
                          <th className="p-2.5 text-right">ราคาต่อหน่วย</th>
                          <th className="p-2.5 text-right">ยอดรวม (฿)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {viewingDoc.data.items.map((it: any, index: number) => {
                          const p = products.find(prod => prod.id === it.productId);
                          return (
                            <tr key={index} className="hover:bg-slate-50/20">
                              <td className="p-2.5 text-slate-400 font-mono text-center">{index + 1}</td>
                              <td className="p-2.5 font-medium text-slate-900">
                                {p ? p.name : 'สินค้าทั่วไป'} ({p ? p.code : 'FG-001'})
                              </td>
                              <td className="p-2.5 text-center font-semibold font-mono">{it.qty} {p?.unit || 'ขวด'}</td>
                              <td className="p-2.5 text-right font-mono">฿{(it.unitPrice || it.price || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                              <td className="p-2.5 text-right font-semibold text-slate-900 font-mono">
                                ฿{((it.qty) * (it.unitPrice || it.price || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Breakdown / VAT section according to toggles */}
                  <div className="flex justify-between items-start gap-4 border-t pt-4 border-slate-200">
                    <div className="w-1/2 space-y-2">
                      {showPaymentInfo ? (
                        <div className="bg-slate-100/70 border rounded p-2.5 space-y-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">💰 รายละเอียดการชำระบัญชีธนาคาร:</span>
                          <span className="text-[11px] font-medium block">ธนาคารกสิกรไทย (บัญชีกระแสรายวัน)</span>
                          <span className="text-xs font-bold text-indigo-700 font-mono block">123-1-56789-0</span>
                          <span className="text-[10px] text-slate-400 block">ชื่อบัญชี: บจก. ที-บีฟ คอร์ปอเรชัน (ประเทศไทย)</span>
                        </div>
                      ) : (
                        <div className="text-slate-350 text-[10px] italic">[ข้อมูลธนาคารปลายทางถูกยกยอดหรือจ่ายตรงหน้าร้าน]</div>
                      )}
                    </div>

                    <div className="w-5/12 space-y-1.5 text-right font-medium">
                      <div className="flex justify-between text-slate-500 text-[11px]">
                        <span>มูลค่าฐานราก (Subtotal):</span>
                        <span className="font-mono">฿{viewingDoc.data.subTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      
                      {showVatPanel ? (
                        <div className="flex justify-between text-indigo-650 text-[11px] font-semibold">
                          <span>ภาษีมูลค่าเพิ่ม (VAT 7%):</span>
                          <span className="font-mono">฿{viewingDoc.data.tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                      ) : (
                        <div className="flex justify-between text-slate-400 text-[10px] italic">
                          <span>ภาษีมูลค่าเพิ่ม:</span>
                          <span>[ยกเว้น/ไม่ยื่นในใบคำขอ]</span>
                        </div>
                      )}

                      <div className="flex justify-between text-slate-900 font-bold text-sm bg-slate-100 px-2 py-1.5 rounded">
                        <span>ยอดรวมทั้งสิ้น (Total):</span>
                        <span className="font-mono text-indigo-850">
                          ฿{(showVatPanel ? viewingDoc.data.grandTotal : viewingDoc.data.subTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Signatures Panel */}
                  {showSignaturesPanel && (
                    <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-200 mt-6 text-center text-[10px] font-medium text-slate-500">
                      <div className="space-y-6">
                        <span>ลงชื่อ .............................................................. ผู้รับสินค้า</span>
                        <span className="block text-slate-400 pt-1">วันที่รับของ: ..... / ..... / ..........</span>
                      </div>
                      <div className="space-y-6">
                        <span>ลงชื่อ .............................................................. ผู้มีอำนาจลงนาม</span>
                        <span className="block text-slate-400 pt-1">บจก. ที-บีฟ คอร์ปอเรชัน (ประทับตรา)</span>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>

            {/* Bottom Actions footer */}
            <div className="bg-white border-t border-slate-200 px-6 py-4 flex justify-between items-center">
              <span className="text-[11px] text-slate-400">
                ✔️ บันทึกและพิมพ์เอกสารฉบับทางการตามแบบกรมสรรพากรแห่งประเทศไทย
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => alert('ส่งข้อมูลคำสั่งเข้าเครื่องพิมพ์เลเซอร์สำเร็จ...')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition-colors shadow-xs"
                >
                  🔗 สั่งพิมพ์ใบขับออกพิมพ์ (Print LASER)
                </button>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="bg-slate-200 hover:bg-slate-350 text-slate-700 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition-colors"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
