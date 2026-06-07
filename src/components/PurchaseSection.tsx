import React, { useState } from 'react';
import { Vendor, PurchaseOrder, VendorInvoice, PaymentVoucher, Product, Branch, DocumentPrefix } from '../types';
import { Plus, ShoppingBag, Eye, FileSpreadsheet, Check, Wallet, CircleDollarSign, CheckSquare, Layers, Edit, Trash2, RefreshCw } from 'lucide-react';
import { initialVendors, initialPurchaseOrders, initialVendorInvoices, initialPaymentVouchers } from '../initialData';

interface PurchaseSectionProps {
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
  purchaseOrders: PurchaseOrder[];
  setPurchaseOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
  vendorInvoices: VendorInvoice[];
  setVendorInvoices: React.Dispatch<React.SetStateAction<VendorInvoice[]>>;
  paymentVouchers: PaymentVoucher[];
  setPaymentVouchers: React.Dispatch<React.SetStateAction<PaymentVoucher[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  branches: Branch[];
  activeBranchId: string;
  prefixes: DocumentPrefix[];
  addSyncLog: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  postJournalEntry: (branchId: string, desc: string, refDoc: string, lines: { accountId: string; debit: number; credit: number }[]) => void;
  onLocalResync?: (moduleName: string) => void;
}

export default function PurchaseSection({
  vendors,
  setVendors,
  purchaseOrders,
  setPurchaseOrders,
  vendorInvoices,
  setVendorInvoices,
  paymentVouchers,
  setPaymentVouchers,
  products,
  setProducts,
  branches,
  activeBranchId,
  prefixes,
  addSyncLog,
  postJournalEntry,
  onLocalResync
}: PurchaseSectionProps) {
  const [activeTab, setActiveTab] = useState<'vendors' | 'po' | 'invoices' | 'vouchers'>('vendors');

  const [isResyncing, setIsResyncing] = useState(false);

  const handleLocalResync = () => {
    setIsResyncing(true);
    if (onLocalResync) {
      setTimeout(() => {
        setIsResyncing(false);
        onLocalResync('suppliers');
      }, 300);
    } else {
      // 1. (ทุบ State) สั่งรีเซ็ตตัวแปร State ทั้งหมดบนหน้าจอให้กลายเป็นค่าว่างหรือ Array ว่างทันทีเด็ดขาด
      setVendors([]);
      setPurchaseOrders([]);
      setVendorInvoices([]);
      setPaymentVouchers([]);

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
      localStorage.setItem('_jp_force_supabase_pull', 'suppliers');
      
      setTimeout(() => {
        setIsResyncing(false);
      }, 450);
    }
  };

  // Modals / forms
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddPo, setShowAddPo] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [showAddVoucher, setShowAddVoucher] = useState(false);

  // Vendor Form
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [vCode, setVCode] = useState('');
  const [vName, setVName] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vAddress, setVAddress] = useState('');
  const [vTaxId, setVTaxId] = useState('');

  // PO Form
  const [poVendorId, setPoVendorId] = useState('');
  const [poItems, setPoItems] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: '', qty: 10, price: 0 }]);

  // Vendor Invoice Form (adds RM stocks!)
  const [viFromPoId, setViFromPoId] = useState('');
  const [viVendorId, setViVendorId] = useState('');
  const [viItems, setViItems] = useState<{ productId: string; qty: number; price: number }[]>([{ productId: '', qty: 10, price: 0 }]);
  const [viVendorBillNo, setViVendorBillNo] = useState(''); // Bill invoice number from vendor (custom input)

  // Voucher Form
  const [pvInvoiceId, setPvInvoiceId] = useState('');
  const [pvAmount, setPvAmount] = useState(0);
  const [pvMethod, setPvMethod] = useState<'Cash' | 'Transfer'>('Transfer');

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];
  const activeBranchPrefixes = prefixes.find(p => p.branchId === activeBranchId) || prefixes[0];

  const clearVendorForm = () => {
    setEditingVendorId(null);
    setVCode('');
    setVName('');
    setVPhone('');
    setVAddress('');
    setVTaxId('');
  };

  const startEditVendor = (v: Vendor) => {
    setEditingVendorId(v.id);
    setVCode(v.code);
    setVName(v.name);
    setVPhone(v.phone || '');
    setVAddress(v.address || '');
    setVTaxId(v.taxId || '');
    setShowAddVendor(true);
  };

  const handleDeleteVendor = (v: Vendor) => {
    // Foreign key check for Module 5
    const isReferencedInPo = purchaseOrders.some(po => po.vendorId === v.id);
    const isReferencedInVi = vendorInvoices.some(vi => vi.vendorId === v.id);

    if (isReferencedInPo || isReferencedInVi) {
      alert(`กฎเหล็กสากลทางบัญชี: ไม่สามารถลบข้อมูลซัพพลายเออร์ "${v.name}" (${v.code}) ได้ เนื่องจากรายชื่อซัพพลายเออร์นี้ ได้รับการอ้างอิงทำสัญญาจัดซื้อในระบบไปเรียบร้อยแล้ว (Foreign Key Constraint) เพื่อรักษาเสถียรภาพงบดุล`);
      return;
    }

    if (confirm(`คุณต้องการลบข้อมูลซัพพลายเออร์ "${v.name}" (${v.code}) หรือไม่? ดำเนินการคู่ขนานไปยัง Google Sheets`)) {
      setVendors(prev => prev.filter(item => item.id !== v.id));
      addSyncLog(
        'ซัพพลายเออร์คู่ค้า',
        v.code,
        'ทะเบียนซัพพลายเออร์',
        'Success',
        `ลบทำลายข้อมูลบัญชีเจ้าหนี้การค้าผู้จำหน่าย "${v.name}" เรียบร้อยแล้ว`
      );
    }
  };

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vCode || !vName) return;

    if (editingVendorId) {
      setVendors(prev => prev.map(v => v.id === editingVendorId ? {
        ...v,
        code: vCode,
        name: vName,
        phone: vPhone,
        address: vAddress,
        taxId: vTaxId
      } : v));

      addSyncLog(
        'ซัพพลายเออร์คู่ค้า',
        vCode,
        'ทะเบียนซัพพลายเออร์',
        'Success',
        `อัปเดตข้อมูลคู่ค้าเสร็จสิ้น: ${vName}`
      );

      setShowAddVendor(false);
      clearVendorForm();
      return;
    }

    const newV: Vendor = {
      id: `vend-${Date.now()}`,
      code: vCode,
      name: vName,
      phone: vPhone,
      address: vAddress,
      taxId: vTaxId
    };

    setVendors(prev => [...prev, newV]);
    setShowAddVendor(false);
    clearVendorForm();
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!poVendorId) return;
    const validItems = poItems.filter(i => i.productId && i.qty > 0);
    if (validItems.length === 0) return;

    const itemsTotal = validItems.reduce((acc, c) => acc + (c.qty * c.price), 0);
    const tax = Math.round(itemsTotal * 0.07 * 100) / 100;
    const grand = itemsTotal + tax;

    const branchPoCount = purchaseOrders.filter(p => p.destinationBranchId === activeBranchId).length;
    const docNo = `${activeBranchPrefixes.poPrefix}${String(branchPoCount + 1).padStart(3, '0')}`;

    const newPo: PurchaseOrder = {
      id: `po-${Date.now()}`,
      docNo,
      date: new Date().toISOString().split('T')[0],
      vendorId: poVendorId,
      destinationBranchId: activeBranchId,
      items: validItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price })),
      subTotal: itemsTotal,
      tax,
      grandTotal: grand,
      status: 'Draft',
      is_synced: false,
      tabName: 'ใบสั่งซื้อ'
    };

    setPurchaseOrders(prev => [...prev, newPo]);
    setShowAddPo(false);

    addSyncLog(
      'ใบสั่งซื้อ',
      docNo,
      'ใบสั่งซื้อ',
      'Success',
      `ร่างใบสั่งซื้อ (PO) รหัสบันทึก ${docNo} สำเร็จ`
    );

    setPoVendorId('');
    setPoItems([{ productId: '', qty: 10, price: 0 }]);
  };

  const sendPo = (po: PurchaseOrder) => {
    setPurchaseOrders(prev => prev.map(p => p.id === po.id ? { ...p, status: 'Sent', is_synced: true, synced_at: new Date().toISOString() } : p));
    addSyncLog(
      'ใบสั่งซื้อ',
      po.docNo,
      'ใบสั่งซื้อ',
      'Success',
      `ส่งออกคำสั่งซื้อใบ PO เลขที่ ${po.docNo} จัดขึ้นที่ Google Sheets ระบบบัญชีเจ้าหนี้ออนไลน์`
    );
  };

  const handleCreateVendorInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    let finalVendorId = viVendorId;
    let finalItems = viItems.filter(i => i.productId && i.qty > 0);

    if (viFromPoId) {
      const po = purchaseOrders.find(p => p.id === viFromPoId);
      if (po) {
        finalVendorId = po.vendorId;
        finalItems = po.items.map(i => ({ productId: i.productId, qty: i.qty, price: i.unitPrice }));
      }
    }

    if (!finalVendorId || finalItems.length === 0 || !viVendorBillNo.trim()) {
      alert('กรุณากรอกข้อมูลบิลให้ครบถ้วน');
      return;
    }

    // IMPORTANT: Adds Raw Material (RM) stock to branch!
    setProducts(prevProducts => prevProducts.map(p => {
      const addedItem = finalItems.find(vi => vi.productId === p.id && p.category === 'RM');
      if (addedItem) {
        const currStock = p.stocks[activeBranchId] || 0;
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [activeBranchId]: currStock + addedItem.qty
          }
        };
      }
      return p;
    }));

    const itemsTotal = finalItems.reduce((acc, c) => acc + (c.qty * c.price), 0);
    const tax = Math.round(itemsTotal * 0.07 * 100) / 100;
    const grand = itemsTotal + tax;

    const branchInvoicesCount = vendorInvoices.filter(vi => vi.branchId === activeBranchId).length;
    const systemDocNo = `AP-BIL-${activeBranch.code}-${String(branchInvoicesCount + 1).padStart(3, '0')}`;

    const newVi: VendorInvoice = {
      id: `vi-${Date.now()}`,
      docNo: viVendorBillNo.trim(),
      systemDocNo,
      poId: viFromPoId || undefined,
      vendorId: finalVendorId,
      branchId: activeBranchId,
      date: new Date().toISOString().split('T')[0],
      items: finalItems.map(i => ({ productId: i.productId, qty: i.qty, unitPrice: i.price })),
      subTotal: itemsTotal,
      tax,
      grandTotal: grand,
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'บิลเจ้าหนี้'
    };

    setVendorInvoices(prev => [...prev, newVi]);

    // Financial ledger post for receiving RAW MATERIALS (RM):
    // Dr. 115200 Raw Materials Inventory = SubTotal
    // Dr. 214000 Input VAT = Tax
    // Cr. 211100 Accounts Payable = GrandTotal
    postJournalEntry(activeBranchId, `รับสินค้าวัตถุดิบและตั้งหนี้สะสม เลขที่บิลผู้จำหน่าย ${viVendorBillNo}`, systemDocNo, [
      { accountId: '115200', debit: itemsTotal, credit: 0 },
      { accountId: '214000', debit: tax, credit: 0 },
      { accountId: '211100', debit: 0, credit: grand }
    ]);

    addSyncLog(
      'บิลเจ้าหนี้/ใบรับของ',
      systemDocNo,
      'บิลเจ้าหนี้',
      'Success',
      `เพิ่มสต็อกวัตถุดิบ RM ทั่วหล้าของสาขาสำเร็จ + ตั้งหนี้เจ้าหนี้การค้าสำเร็จแล้ว`
    );

    if (viFromPoId) {
      setPurchaseOrders(prev => prev.map(p => p.id === viFromPoId ? { ...p, status: 'Sent' } : p));
    }

    setShowAddInvoice(false);
    setViFromPoId('');
    setViVendorId('');
    setViItems([{ productId: '', qty: 10, price: 0 }]);
    setViVendorBillNo('');
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pvInvoiceId || pvAmount <= 0) return;

    const vi = vendorInvoices.find(v => v.id === pvInvoiceId);
    if (!vi) return;

    const docNo = `PV-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
    const newPv: PaymentVoucher = {
      id: `pv-${Date.now()}`,
      docNo,
      vendorInvoiceId: pvInvoiceId,
      vendorId: vi.vendorId,
      branchId: activeBranchId,
      date: new Date().toISOString().split('T')[0],
      amountPaid: pvAmount,
      paymentMethod: pvMethod,
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'ใบสำคัญจ่าย'
    };

    setPaymentVouchers(prev => [...prev, newPv]);

    // Financial ledger post:
    // Dr. 211100 Accounts Payable = pvAmount
    // Cr. Cash 111100 or Bank 111200 = pvAmount
    const creditAccount = pvMethod === 'Cash' ? '111100' : '111200';
    postJournalEntry(activeBranchId, `จ่ายเงินสั่งล้างหนี้เจ้าหนี้ ใบสำคัญจ่าย ${docNo} / อ้างอิงบิลบัตเตอร์ ${vi.docNo}`, docNo, [
      { accountId: '211100', debit: pvAmount, credit: 0 },
      { accountId: creditAccount, debit: 0, credit: pvAmount }
    ]);

    addSyncLog(
      'ใบสำคัญจ่าย',
      docNo,
      'ใบสำคัญจ่าย',
      'Success',
      `ตัดบัญชีผู้ขาย ดำเนินล้างเจ้าหนี้ค้าขายเรียบร้อย ซิงค์กูเกิ้ลชีตแล้ว`
    );

    setShowAddVoucher(false);
    setPvInvoiceId('');
    setPvAmount(0);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <ShoppingBag size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            Purchasing & Liabilities
          </span>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold font-sans text-white">ระบบจัดซื้อสินค้าและเจ้าหนี้</h2>
              <p className="text-slate-400 text-xs max-w-xl leading-relaxed mt-1">
                บริหารจัดการความสัมพันธ์ของคุณกับซัพพลายเออร์ วัตถุดิบในการชงน้ำเก๊กฮวย กระเจี๊ยบ 
                ออกใบสั่งเสนอซื้อ (PO) และบันทึกรอบใบแจ้งหนี้รับของข้ามระบบ 
                ที่จะทำการสะสมระดับวัตถุดิบ (RM) และตั้งหนี้เจ้าหนี้ทางการเงินให้ทันทีที่รับเข้าบิล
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

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200">
        <button
          onClick={() => setActiveTab('vendors')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'vendors'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          4.1 ข้อมูลผู้ขาย
        </button>
        <button
          onClick={() => setActiveTab('po')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'po'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          4.2 ใบสั่งซื้อ (PO)
        </button>
        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'invoices'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          4.3 ใบแจ้งหนี้ผู้ขาย (เพิ่มวัตถุดิบ RM)
        </button>
        <button
          onClick={() => setActiveTab('vouchers')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'vouchers'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          4.4 ใบสำคัญจ่าย
        </button>
      </div>

      {/* TAB 4.1 VENDORS */}
      {activeTab === 'vendors' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">รายชื่อผู้ขายและผู้ผลิตวัตถุดิบ</h3>
              <p className="text-xs text-slate-500">ซัพพลายเออร์หลักในการซื้อขวดแก้วและดอกไม้แห้งเกรดออร์แกนิก</p>
            </div>
            <button
              onClick={() => setShowAddVendor(true)}
              className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เพิ่มข้อมูลซัพพลายเออร์
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">รหัสผู้ขาย</th>
                  <th className="p-3">ชื่อบริษัทซัพพลายเออร์</th>
                  <th className="p-3">เลขผู้เสียภาษี</th>
                  <th className="p-3">เบอร์ติดต่อ</th>
                  <th className="p-3">ที่อยู่จัดซื้อ</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-mono font-medium text-slate-900">{v.code}</td>
                    <td className="p-3 text-slate-900 font-semibold">{v.name}</td>
                    <td className="p-3 font-mono text-xs">{v.taxId || '-'}</td>
                    <td className="p-3 font-medium">{v.phone || '-'}</td>
                    <td className="p-3 text-xs text-slate-500 max-w-sm truncate">{v.address || '-'}</td>
                    <td className="p-3 text-center space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => startEditVendor(v)}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-700 p-1 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-amber-200 font-semibold"
                      >
                        <Edit size={12} /> แก้ไข
                      </button>
                      <button
                        onClick={() => handleDeleteVendor(v)}
                        className="bg-red-50 hover:bg-red-100 text-red-600 p-1 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-red-200 font-semibold"
                      >
                        <Trash2 size={12} /> ลบ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4.2 PURCHASE ORDERS (POs) */}
      {activeTab === 'po' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบสั่งซื้อสินค้าและวัตถุดิบ (Purchase Orders)</h3>
              <p className="text-xs text-slate-500">
                บันทึกการวางใบ PO ปลายทางจัดส่งไป: <span className="font-semibold text-cyan-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => setShowAddPo(true)}
              className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกใบสั่งซื้อ PO ใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่ PO</th>
                  <th className="p-3">วันที่เริ่มอนุมัติ</th>
                  <th className="p-3">ผู้สั่งผู้ขาย</th>
                  <th className="p-3 text-right">ยอดรวมจัดสั่ง</th>
                  <th className="p-3">การจัดซื้อ</th>
                  <th className="p-3">สถานะซิงค์</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {purchaseOrders
                  .filter(po => po.destinationBranchId === activeBranchId)
                  .map((po) => {
                    const v = vendors.find(vend => vend.id === po.vendorId);
                    return (
                      <tr key={po.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono font-semibold text-slate-900">{po.docNo}</td>
                        <td className="p-3 text-xs">{po.date}</td>
                        <td className="p-3 font-semibold text-slate-800">{v?.name}</td>
                        <td className="p-3 text-right font-bold text-slate-800">
                          ฿{po.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            po.status === 'Sent' ? 'bg-cyan-50 text-cyan-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {po.status === 'Sent' ? 'ส่งแล้ว (เซ็นเจ้าหนี้)' : 'แบบร่างรอส่ง'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 text-xs ${po.is_synced ? 'text-emerald-600' : 'text-amber-600'}`}>
                            <span className={`h-2 w-2 rounded-full ${po.is_synced ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                            {po.is_synced ? 'Sync สำเร็จ' : 'รอจัดคิว'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {po.status !== 'Sent' && (
                            <button
                              onClick={() => sendPo(po)}
                              className="bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg p-1.5 text-xs cursor-pointer font-bold transition-colors"
                            >
                              ส่งใบสั่งซื้อ (ซิงค์)
                            </button>
                          )}
                          {po.status === 'Sent' && (
                            <span className="text-xs text-slate-400">ส่งสำเร็จแล้ว</span>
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

      {/* TAB 4.3 VENDOR INVOICES */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบแจ้งหนี้จากผู้ขาย (Vendor Bills)</h3>
              <p className="text-xs text-slate-500">
                เมื่อบันทึกรับบิลเข้าระบบ ระบบจะทำการ **เพิ่มระดับวัตถุดิบ (RM)** เข้าในสาขา {activeBranch.name} อัตโนมัติร่วมกัน
              </p>
            </div>
            <button
              onClick={() => setShowAddInvoice(true)}
              className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              บันทึกใบรับหนี้/ใบรับของ
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขบิลเจ้าหนี้จริง</th>
                  <th className="p-3">เลขอ้างอิงภายใน</th>
                  <th className="p-3">วันที่เริ่มรับหนี้</th>
                  <th className="p-3">เจ้าหนี้ผู้จำหน่าย</th>
                  <th className="p-3 text-right">ยอดรวมบิลผู้จำหน่าย</th>
                  <th className="p-3">คลังชิ้นส่วน</th>
                  <th className="p-3">สถานะซิงค์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {vendorInvoices
                  .filter(v => v.branchId === activeBranchId)
                  .map((vi) => {
                    const vend = vendors.find(v => v.id === vi.vendorId);
                    return (
                      <tr key={vi.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900">{vi.docNo}</td>
                        <td className="p-3 font-mono text-xs text-slate-400">{vi.systemDocNo}</td>
                        <td className="p-3 text-xs">{vi.date}</td>
                        <td className="p-3 text-slate-900 font-semibold">{vend?.name}</td>
                        <td className="p-3 text-right font-bold text-indigo-700">
                          ฿{vi.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-4">
                          <span className="bg-emerald-50 text-emerald-800 text-[10px] font-bold py-1 px-2.5 rounded-full">
                            เพิ่มสต็อกวัตถุดิบแล้ว
                          </span>
                        </td>
                        <td className="p-3 text-emerald-600 font-semibold text-xs">ซิงค์แล้ว</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4.4 PAYMENT VOUCHERS */}
      {activeTab === 'vouchers' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ใบสำคัญจ่ายชำระเจ้าหนี้ (Payment Vouchers - PV)</h3>
              <p className="text-xs text-slate-500">บันทึกขั้นตอนทางการเงินเพื่อล้างเจ้าหนี้การค้า</p>
            </div>
            <button
              onClick={() => setShowAddVoucher(true)}
              className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกใบสำคัญจ่าย PV
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขใบ PV</th>
                  <th className="p-3">วันที่จ่ายล้าง</th>
                  <th className="p-3">อ้างอิงบิลใบแจ้ง</th>
                  <th className="p-3 text-right">ยอดล้างเงินสดตัด</th>
                  <th className="p-3">วิธีการจ่าย</th>
                  <th className="p-3">สถานะซิงค์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {paymentVouchers
                  .filter(p => p.branchId === activeBranchId)
                  .map((pv) => {
                    const vi = vendorInvoices.find(v => v.id === pv.vendorInvoiceId);
                    return (
                      <tr key={pv.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono font-semibold text-slate-900">{pv.docNo}</td>
                        <td className="p-3 text-xs">{pv.date}</td>
                        <td className="p-3 font-mono text-xs">{vi?.docNo || '-'}</td>
                        <td className="p-3 text-right font-bold text-emerald-600">
                          ฿{pv.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-xs font-semibold">
                          {pv.paymentMethod === 'Cash' ? 'เงินสดประจำสาขา' : 'เงินฝากธนาคารกระแส'}
                        </td>
                        <td className="p-3 text-emerald-600 font-semibold text-xs">ซิงค์แล้ว</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD VENDOR */}
      {showAddVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">
                {editingVendorId ? 'แก้ไขรายละเอียดบัญชีซัพพลายเออร์/คู่ค้า' : 'เพิ่มรายละเอียดผู้จำหน่าย/ซัพพลายเออร์'}
              </h4>
              <button
                onClick={() => {
                  setShowAddVendor(false);
                  clearVendorForm();
                }}
                className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddVendor} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">รหัสผู้จัดหา *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น VEND004"
                    value={vCode}
                    onChange={(e) => setVCode(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-cyan-500 font-mono font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อเรียกผู้ขายคู่ค้า *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น บริษัท นำขวดแก้วอินเตอร์ จำกัด"
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เบอร์ผู้จัดตั้ง</label>
                  <input
                    type="tel"
                    placeholder="เช่น 02-XXX-XXXX"
                    value={vPhone}
                    onChange={(e) => setVPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลขผู้จัดตั้งภาษี (13 หลัก)</label>
                  <input
                    type="text"
                    placeholder="เช่น 0505562002222"
                    maxLength={13}
                    value={vTaxId}
                    onChange={(e) => setVTaxId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ที่อยู่จัดส่งใบและสินค้า</label>
                <textarea
                  rows={2}
                  placeholder="กรอกรายละเอียดขัดสรรบิลงวด..."
                  value={vAddress}
                  onChange={(e) => setVAddress(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-cyan-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddVendor(false);
                    clearVendorForm();
                  }}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  {editingVendorId ? 'บันทึกแก้ไขคู่ค้า' : 'บันทึกซัพพลายเออร์ใหม่'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD PO */}
      {showAddPo && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">สร้างใบคำสั่งซื้อวัตถุดิบการชง (Purchase Order - PO)</h4>
              <button onClick={() => setShowAddPo(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreatePo} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">หน่วยส่งมอบสาขา</label>
                  <input
                    type="text"
                    disabled
                    value={activeBranch.name}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกผู้ขายคู่ค้า *</label>
                  <select
                    required
                    value={poVendorId}
                    onChange={(e) => setPoVendorId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- กรุณาเลือก --</option>
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items Dynamic Rows */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">รายการวัตถุดิบและราคาซื้อหลัก</span>
                  <button
                    type="button"
                    onClick={() => setPoItems(prev => [...prev, { productId: '', qty: 10, price: 0 }])}
                    className="text-xs text-cyan-600 hover:text-cyan-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มสินค้าซื้อ
                  </button>
                </div>

                <div className="space-y-2 border-t pt-2 border-slate-50">
                  {poItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => {
                            const prodId = e.target.value;
                            const prd = products.find(p => p.id === prodId);
                            // default price from branch cost or proxy
                            const costPrice = prd ? (prd.prices[activeBranchId] * 0.8 || 10) : 10;
                            const newItems = [...poItems];
                            newItems[index] = { ...newItems[index], productId: prodId, price: costPrice };
                            setPoItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                        >
                          <option value="">-- เลือกวัตถุดิบ (RM) --</option>
                          {products.filter(p => p.category === 'RM').map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          required
                          min={1}
                          placeholder="จำนวน"
                          value={item.qty === 0 ? '' : item.qty}
                          onChange={(e) => {
                            const newItems = [...poItems];
                            newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                            setPoItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center font-bold"
                        />
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          required
                          placeholder="ราคาทุน"
                          value={item.price === 0 ? '' : item.price}
                          onChange={(e) => {
                            const newItems = [...poItems];
                            newItems[index].price = e.target.value === '' ? 0 : Number(e.target.value);
                            setPoItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                        />
                      </div>
                      <div>
                        {poItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setPoItems(prev => prev.filter((_, i) => i !== index))}
                            className="text-red-500 hover:text-red-700 font-bold px-2 text-md cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddPo(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  บันทึกข้อเสนอจัดจ่ายร่างใบ PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD VENDOR INVOICE (RECEIVE RAW MATERIALS) */}
      {showAddInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-lg">บันทึกรับบิลเจ้าหนี้และตั้งหนี้คงค้าง</h4>
                <p className="text-xs text-slate-400">เมื่อบันทึกรับบิล วัตถุดิบ RM จะเติมเข้าสาขาคู่ขนานปรกติ</p>
              </div>
              <button onClick={() => setShowAddInvoice(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateVendorInvoice} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">นำเข้าจากใบ PO เดิม</label>
                  <select
                    value={viFromPoId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setViFromPoId(id);
                      if (id) {
                        const po = purchaseOrders.find(p => p.id === id);
                        if (po) {
                          setViVendorId(po.vendorId);
                          setViItems(po.items.map(it => ({ productId: it.productId, qty: it.qty, price: it.unitPrice })));
                        }
                      } else {
                        setViVendorId('');
                        setViItems([{ productId: '', qty: 10, price: 0 }]);
                      }
                    }}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- บันทึกรับแบบคีย์มือหมด --</option>
                    {purchaseOrders
                      .filter(po => po.destinationBranchId === activeBranchId && po.status === 'Sent')
                      .map(p => (
                        <option key={p.id} value={p.id}>{p.docNo} - ซื้อหนี้ {vendors.find(v => v.id === p.vendorId)?.name}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">กรอกใบนำเจ้าหนี้ (เลขบิลจริงคู่ค้า) *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น AP-BILL-4433"
                    value={viVendorBillNo}
                    onChange={(e) => setViVendorBillNo(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono font-bold focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              {!viFromPoId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกผู้จำหน่ายต้นทาง *</label>
                  <select
                    required
                    value={viVendorId}
                    onChange={(e) => setViVendorId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- เลือกซัพพลายเออร์ผู้จัดส่ง --</option>
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Items for non-PO receipt */}
              {!viFromPoId && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700">ระบุไอเท็มวัตถุดิบและปริมาณจัดจ่าย *</span>
                    <button
                      type="button"
                      onClick={() => setViItems(prev => [...prev, { productId: '', qty: 10, price: 0 }])}
                      className="text-xs text-cyan-600 hover:text-cyan-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      + เพิ่มรายการวัตถุดิบ
                    </button>
                  </div>

                  <div className="space-y-2 border-t pt-2 border-slate-50">
                    {viItems.map((item, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <div className="flex-1">
                          <select
                            required
                            value={item.productId}
                            onChange={(e) => {
                              const newItems = [...viItems];
                              newItems[index].productId = e.target.value;
                              setViItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                          >
                            <option value="">-- เลือกวัตถุดิบ (RAW) --</option>
                            {products.filter(p => p.category === 'RM').map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-32">
                          <input
                            type="number"
                            required
                            min={1}
                            placeholder="จำนวน"
                            value={item.qty === 0 ? '' : item.qty}
                            onChange={(e) => {
                              const newItems = [...viItems];
                              newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                              setViItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center font-bold"
                          />
                        </div>
                        <div className="w-32">
                          <input
                            type="number"
                            required
                            placeholder="ราคาทุนจริง"
                            value={item.price === 0 ? '' : item.price}
                            onChange={(e) => {
                              const newItems = [...viItems];
                              newItems[index].price = e.target.value === '' ? 0 : Number(e.target.value);
                              setViItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-sm font-semibold"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viFromPoId && (
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-700">รายการที่จะนำเข้าผ่าน PO เป็นวัตถุดิบจริง:</p>
                  <ul className="text-xs space-y-1 text-slate-500">
                    {viItems.map((v, i) => {
                      const p = products.find(prod => prod.id === v.productId);
                      return (
                        <li key={i} className="flex justify-between border-b pb-1">
                          <span>{p?.name} x {v.qty} {p?.unit}</span>
                          <span className="font-semibold text-slate-800">฿{(v.qty * v.price).toLocaleString()}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddInvoice(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  บันทึกรับของเพิ่มสต็อก RM ทันที
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD VOUCHER */}
      {showAddVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">ออกใบสำคัญจ่าย PV เพื่อตัดล้างหนี้เจ้าหนี้คู่ค้า</h4>
              <button onClick={() => setShowAddVoucher(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateVoucher} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกบิลเจ้าหนี้ค้างชำระของสาขา *</label>
                <select
                  required
                  value={pvInvoiceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPvInvoiceId(id);
                    const vi = vendorInvoices.find(v => v.id === id);
                    if (vi) {
                      setPvAmount(vi.grandTotal);
                    }
                  }}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white font-mono"
                >
                  <option value="">-- เลือกบิลที่ส่งมาจากผู้ผลิต --</option>
                  {vendorInvoices
                    .filter(v => v.branchId === activeBranchId)
                    .map(vi => {
                      const payed = paymentVouchers.find(p => p.vendorInvoiceId === vi.id);
                      return (
                        <option key={vi.id} value={vi.id} disabled={!!payed}>
                          เลขที่บิล {vi.docNo} - เจ้าหนี้ {vendors.find(vd => vd.id === vi.vendorId)?.name} (฿{vi.grandTotal.toLocaleString()}){payed ? ' [เคลียร์แล้ว]' : ''}
                        </option>
                      );
                    })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ยอดเงินตกลงจ่ายชำระจริง (฿) *</label>
                  <input
                    type="number"
                    required
                    value={pvAmount === 0 ? '' : pvAmount}
                    onChange={(e) => setPvAmount(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-md font-bold text-red-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">วิธีการตัดจ่าย</label>
                  <select
                    value={pvMethod}
                    onChange={(e) => setPvMethod(e.target.value as 'Cash' | 'Transfer')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="Transfer">ดึงเงินโอนฝากธนาคารแนะนำ</option>
                    <option value="Cash">หยิบเงินสดสำนักงานย่อมจ่าย</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddVoucher(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  อนุมัติจ่ายตัดหนี้
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
