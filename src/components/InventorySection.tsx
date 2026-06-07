import React, { useState } from 'react';
import { Product, StockAdjustment, StockTake, InterBranchTransfer, Branch } from '../types';
import { Plus, Package, RefreshCw, Eye, ClipboardCheck, ArrowLeftRight, Check, AlertCircle, ShoppingBag, ListCollapse, Edit, Trash2 } from 'lucide-react';
import { initialProducts, initialStockAdjustments, initialStockTakes, initialTransfers } from '../initialData';

interface InventorySectionProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  adjustments: StockAdjustment[];
  setAdjustments: React.Dispatch<React.SetStateAction<StockAdjustment[]>>;
  stockTakes: StockTake[];
  setStockTakes: React.Dispatch<React.SetStateAction<StockTake[]>>;
  transfers: InterBranchTransfer[];
  setTransfers: React.Dispatch<React.SetStateAction<InterBranchTransfer[]>>;
  branches: Branch[];
  activeBranchId: string;
  addSyncLog: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  postJournalEntry: (branchId: string, desc: string, refDoc: string, lines: { accountId: string; debit: number; credit: number }[]) => void;
  invoices?: any[];
  vendorInvoices?: any[];
  onLocalResync?: (moduleName: string) => void;
}

export default function InventorySection({
  products,
  setProducts,
  adjustments,
  setAdjustments,
  stockTakes,
  setStockTakes,
  transfers,
  setTransfers,
  branches,
  activeBranchId,
  addSyncLog,
  postJournalEntry,
  invoices = [],
  vendorInvoices = [],
  onLocalResync
}: InventorySectionProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'adjustments' | 'stocktake' | 'transfers'>('products');
  
  const [isResyncing, setIsResyncing] = useState(false);

  const handleLocalResync = () => {
    setIsResyncing(true);
    if (onLocalResync) {
      setTimeout(() => {
        setIsResyncing(false);
        onLocalResync('inventory');
      }, 300);
    } else {
      // 1. (ทุบ State) สั่งรีเซ็ตตัวแปร State ทั้งหมดบนหน้าจอให้กลายเป็นค่าว่างหรือ Array ว่างทันทีเด็ดขาด
      setProducts([]);
      setAdjustments([]);
      setStockTakes([]);
      setTransfers([]);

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
      localStorage.setItem('_jp_force_supabase_pull', 'inventory');
      
      setTimeout(() => {
        setIsResyncing(false);
      }, 450);
    }
  };
  
  // Modals
  const [showAddAdjust, setShowAddAdjust] = useState(false);
  const [showAddStockTake, setShowAddStockTake] = useState(false);
  const [showAddTransfer, setShowAddTransfer] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);

  // States for Product CRUD Form
  const [pCode, setPCode] = useState('');
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<'FG' | 'RM'>('FG');
  const [pBarcode, setPBarcode] = useState('');
  const [pUnit, setPUnit] = useState('ขวด');
  const [pPrice, setPPrice] = useState<number>(0);
  const [pStock, setPStock] = useState<number>(0);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // States for Adjust Form
  const [adjProductId, setAdjProductId] = useState('');
  const [adjType, setAdjType] = useState<'Increase' | 'Decrease'>('Increase');
  const [adjQty, setAdjQty] = useState(1);
  const [adjReason, setAdjReason] = useState('');

  // States for Stocktake Form
  const [takeItems, setTakeItems] = useState<{ productId: string; countedQty: number }[]>([{ productId: '', countedQty: 0 }]);

  // States for Transfer Form
  const [transferToBranchId, setTransferToBranchId] = useState('');
  const [transferItems, setTransferItems] = useState<{ productId: string; qty: number }[]>([{ productId: '', qty: 1 }]);

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];

  const clearProductForm = () => {
    setPCode('');
    setPName('');
    setPCategory('FG');
    setPBarcode('');
    setPUnit('ขวด');
    setPPrice(0);
    setPStock(0);
    setEditingProductId(null);
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPCode(p.code);
    setPName(p.name);
    setPCategory(p.category);
    setPBarcode(p.barcode || '');
    setPUnit(p.unit);
    setPPrice(p.prices[activeBranchId] || 0);
    setPStock(p.stocks[activeBranchId] || 0);
    setShowAddProduct(true);
  };

  const handleDeleteProduct = (p: Product) => {
    if (confirm(`คุณต้องการปิดใช้งานทะเบียนสินค้า "${p.name}" (${p.code}) (Soft Delete) หรือไม่?\n\nการปิดใช้งานจะซ่อนข้อมูลนี้จากหน้าจอใช้งานปกติ แต่ข้อมูลเดิมบนใบประวัติหรือใบกำกับเดิมจะไม่ได้รับความเสียหาย`)) {
      setProducts(prev => prev.map(prod => prod.id === p.id ? { ...prod, is_active: false } : prod));
      addSyncLog(
        'ทะเบียนสินค้า (inventory)',
        p.code,
        'ทะเบียนสินค้า/วัตถุดิบ',
        'Success',
        `ปิดใช้งานทะเบียนสินค้า (Soft Delete/is_active=false) รหัส "${p.name}" (${p.code}) เรียบร้อย`
      );
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pCode || !pName) return;

    if (editingProductId) {
      setProducts(prev => prev.map(p => p.id === editingProductId ? {
        ...p,
        code: pCode,
        name: pName,
        category: pCategory,
        barcode: pBarcode,
        unit: pUnit,
        prices: {
          ...p.prices,
          [activeBranchId]: pPrice
        },
        stocks: {
          ...p.stocks,
          [activeBranchId]: pStock
        }
      } : p));

      addSyncLog(
        'ทะเบียนสินค้า',
        pCode,
        'ทะเบียนสินค้า/วัตถุดิบ',
        'Success',
        `ปรับใช้การอัพเดตข้อมูลทะเบียนสินค้า ${pName} (${pCode}) ข้ามเครือข่ายสำเร็จ`
      );

      setShowAddProduct(false);
      clearProductForm();
      return;
    }

    const newId = `prod-${Date.now()}`;
    const newProduct: Product = {
      id: newId,
      code: pCode,
      name: pName,
      category: pCategory,
      barcode: pBarcode,
      unit: pUnit,
      prices: {
        [activeBranchId]: pPrice
      },
      stocks: {
        [activeBranchId]: pStock
      }
    };

    setProducts(prev => [...prev, newProduct]);

    addSyncLog(
      'ทะเบียนสินค้า',
      pCode,
      'ทะเบียนสินค้า/วัตถุดิบ',
      'Success',
      `สถาปนาเพิ่มทะเบียนสินค้าใหม่แกะกล่อง ${pName} (${pCode}) ดันเข้าระบบคู่ขนานสำเร็จ`
    );

    setShowAddProduct(false);
    clearProductForm();
  };

  const handleCreateAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId || adjQty <= 0) return;

    const prod = products.find(p => p.id === adjProductId);
    if (!prod) return;

    const newStock = adjType === 'Increase'
      ? (prod.stocks[activeBranchId] || 0) + adjQty
      : (prod.stocks[activeBranchId] || 0) - adjQty;

    // Mutate state
    setProducts(prev => prev.map(p => p.id === adjProductId ? {
      ...p,
      stocks: {
        ...p.stocks,
        [activeBranchId]: Math.max(0, newStock)
      }
    } : p));

    const docNo = `ADJ-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
    const newAdj: StockAdjustment = {
      id: `adj-${Date.now()}`,
      docNo,
      date: new Date().toISOString().split('T')[0],
      branchId: activeBranchId,
      productId: adjProductId,
      type: adjType,
      qty: adjQty,
      reason: adjReason,
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'ปรับปรุงสต็อก'
    };

    setAdjustments(prev => [...prev, newAdj]);

    // Financial ledger logging:
    // If RAW is adjusted (Asset 115200 or 115100 code) 
    // DR 511200 / CR 115200
    const accountId = prod.category === 'FG' ? '115100' : '115200';
    const amount = (prod.prices[activeBranchId] || 10) * adjQty;
    if (adjType === 'Increase') {
      postJournalEntry(activeBranchId, `ปรับปรุงสต็อกเพิ่มขึ้นด้วยตนเอง ${prod.name}`, docNo, [
        { accountId, debit: amount, credit: 0 },
        { accountId: '311100', debit: 0, credit: amount } // credit capital adjust proxy
      ]);
    } else {
      postJournalEntry(activeBranchId, `ปรับปรุงสต็อกลดลงกรณีชำรุดเสื่อมสภาพ ${prod.name}`, docNo, [
        { accountId: '511100', debit: amount, credit: 0 },
        { accountId, debit: 0, credit: amount }
      ]);
    }

    addSyncLog(
      'การปรับปรุงสต็อก',
      docNo,
      'ปรับปรุงสต็อก',
      'Success',
      `ปรับปรุงระดับสต็อกย่อยใบปรับเลขที่ ${docNo} สำเร็จเรียบร้อย`
    );

    setShowAddAdjust(false);
    setAdjProductId('');
    setAdjReason('');
    setAdjQty(1);
  };

  const handleCreateStockTake = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = takeItems.filter(it => it.productId);
    if (validItems.length === 0) return;

    const docNo = `STK-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
    const resultItems = validItems.map(item => {
      const p = products.find(prod => prod.id === item.productId);
      const systemQty = p ? (p.stocks[activeBranchId] || 0) : 0;
      const diffQty = item.countedQty - systemQty;
      return {
        productId: item.productId,
        countedQty: item.countedQty,
        systemQty,
        diffQty
      };
    });

    const newTake: StockTake = {
      id: `take-${Date.now()}`,
      docNo,
      date: new Date().toISOString().split('T')[0],
      branchId: activeBranchId,
      products: resultItems,
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'บันทึกการตรวจนับสต็อก'
    };

    setStockTakes(prev => [...prev, newTake]);

    // Force system stock update to counted values!
    setProducts(prevProducts => prevProducts.map(p => {
      const takeItem = resultItems.find(rit => rit.productId === p.id);
      if (takeItem) {
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [activeBranchId]: takeItem.countedQty
          }
        };
      }
      return p;
    }));

    addSyncLog(
      'บันทึกการตรวจนับสต็อก',
      docNo,
      'บันทึกการตรวจนับสต็อก',
      'Success',
      `ปรับสมดุลปรับปรุงคลังด้วยใบตรวจนับสต็อก ${docNo} สำเร็จ`
    );

    setShowAddStockTake(false);
    setTakeItems([{ productId: '', countedQty: 0 }]);
  };

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferToBranchId || transferToBranchId === activeBranchId) return;
    const validItems = transferItems.filter(i => i.productId && i.qty > 0);
    if (validItems.length === 0) return;

    // Direct shipment deduction from sender branch stock
    let stockError = '';
    const updatedProducts = products.map(p => {
      const tItem = validItems.find(vi => vi.productId === p.id);
      if (tItem) {
        const currSenderStock = p.stocks[activeBranchId] || 0;
        if (currSenderStock < tItem.qty) {
          stockError = `ไม่สามารถโอนย้ายได้: "${p.name}" คลังต้นทางมีเพียง ${currSenderStock} ${p.unit} (ขาดอีก ${tItem.qty - currSenderStock} ${p.unit})`;
        }
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [activeBranchId]: currSenderStock - tItem.qty
          }
        };
      }
      return p;
    });

    if (stockError) {
      alert(stockError);
      return;
    }

    setProducts(updatedProducts);

    const docNo = `XFER-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
    const newTrans: InterBranchTransfer = {
      id: `trans-${Date.now()}`,
      docNo,
      date: new Date().toISOString().split('T')[0],
      fromBranchId: activeBranchId,
      toBranchId: transferToBranchId,
      items: validItems.map(i => ({ productId: i.productId, qty: i.qty })),
      status: 'Shipped', // Starts shipped
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'โอนย้ายสินค้าระหว่างสาขา'
    };

    setTransfers(prev => [...prev, newTrans]);
    addSyncLog(
      'โอนย้ายสินค้าระหว่างสาขา',
      docNo,
      'โอนย้ายสินค้าระหว่างสาขา',
      'Success',
      `ส่งของออกเดินทางในเอกสารโอนย้ายคลังสาขาเรียบร้อยแล้ว`
    );

    setShowAddTransfer(false);
    setTransferToBranchId('');
    setTransferItems([{ productId: '', qty: 1 }]);
  };

  const receiveTransfer = (trans: InterBranchTransfer) => {
    // Increment receiver branch stock
    setProducts(prevProducts => prevProducts.map(p => {
      const matchItem = trans.items.find(ti => ti.productId === p.id);
      if (matchItem) {
        const currentRecvStock = p.stocks[trans.toBranchId] || 0;
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [trans.toBranchId]: currentRecvStock + matchItem.qty
          }
        };
      }
      return p;
    }));

    setTransfers(prev => prev.map(t => t.id === trans.id ? { ...t, status: 'Received' } : t));

    addSyncLog(
      'โอนย้ายสินค้าระหว่างสาขา',
      trans.docNo,
      'โอนย้ายสินค้าระหว่างสาขา',
      'Success',
      `สาขาปลายทางยลรับเอกสารโอนย้าย ${trans.docNo} และปรับเพิ่มคลังสินค้าสำเร็จรูป`
    );
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <Package size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            Inventory & Warehouses
          </span>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold font-sans text-white">ระบบคลังสินค้าอัจฉริยะ (WMS)</h2>
              <p className="text-slate-400 text-xs max-w-xl leading-relaxed mt-1">
                แชร์ฐานข้อมูลรหัสสินค้าระหว่างกันรวมทุกตาราง
                แต่แสดงปริมาณยอดสต็อกคงเหลือแยกรายสาขาอย่างแม่นยำ 
                รองรับใบปรับปรุงสินค้า ตรวจตรวจนับนวดเสถียร ตลอดจนใบโอนย้ายสินค้าข้ามสาขาตัดแต่งอัตโนมัติ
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
      <div className="flex flex-wrap border-b border-slate-200 font-sans">
        <button
          onClick={() => setActiveTab('products')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'products'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          3.1 ข้อมูลสินค้าแยกสาขา
        </button>
        <button
          onClick={() => setActiveTab('adjustments')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'adjustments'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          3.2 การปรับปรุงสต็อก
        </button>
        <button
          onClick={() => setActiveTab('stocktake')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'stocktake'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          3.3 การตรวจนับสต็อก
        </button>
        <button
          onClick={() => setActiveTab('transfers')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'transfers'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          3.4 การโอนย้ายระหว่างสาขา
        </button>
      </div>

      {/* 3.1 PRODUCT INFO GRID */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ดัชนีสินค้ารวมรายสาขา</h3>
              <p className="text-xs text-slate-500">
                แสดงผลยอดสต็อกคงคลัง ณ สาขา: <span className="font-semibold text-teal-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => {
                clearProductForm();
                setShowAddProduct(true);
              }}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เพิ่มสินค้า/วัตถุดิบใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">รหัสสินค้า</th>
                  <th className="p-3">ประเภท</th>
                  <th className="p-3">บาร์โค้ด</th>
                  <th className="p-3">ชื่อผลิตภัณฑ์ / วัตถุดิบ</th>
                  <th className="p-3 text-right">ราคาสาขานี้</th>
                  <th className="p-3 text-center">หน่วยนับ</th>
                  <th className="p-3 text-right">สต็อกสาขานี้</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {products.filter(p => p.is_active !== false).map((p) => {
                  const stock = p.stocks[activeBranchId] || 0;
                  const price = p.prices[activeBranchId] || 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3 font-mono text-slate-900 font-medium">{p.code}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.category === 'FG' ? 'bg-indigo-50 text-indigo-800' : 'bg-amber-50 text-amber-800'
                        }`}>
                          {p.category === 'FG' ? 'สำเร็จรูป (FG)' : 'วัตถุดิบ (RM)'}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-xs">{p.barcode || '-'}</td>
                      <td className="p-3 text-slate-900 font-medium">{p.name}</td>
                      <td className="p-3 text-right font-semibold text-slate-750 font-mono">
                        ฿{price.toLocaleString()}
                      </td>
                      <td className="p-3 text-center text-xs text-slate-500">{p.unit}</td>
                      <td className="p-3 text-right font-bold pr-4 font-mono">
                        <span className={stock > 10 ? 'text-slate-800' : 'text-red-500'}>
                          {stock.toLocaleString()}
                        </span>
                      </td>
                      <td className="p-3 text-center space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => startEditProduct(p)}
                          className="bg-amber-50 hover:bg-amber-100 text-amber-700 p-1 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-amber-200 font-semibold"
                        >
                          <Edit size={12} /> แก้ไข
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p)}
                          className="bg-red-50 hover:bg-red-100 text-red-600 p-1 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-red-200 font-semibold"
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

      {/* 3.2 STOCK ADJUSTMENT HISTORY */}
      {activeTab === 'adjustments' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">รายการปรับปรุงสต็อกหน้าร้าน (Manual Adjustments)</h3>
              <p className="text-xs text-slate-500">
                ประวัติใบปรับระดับคลัง ณ สาขา: <span className="font-semibold text-teal-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => setShowAddAdjust(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกใบปรับปรุงสต็อก
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขใบปรับ</th>
                  <th className="p-3">วันที่เริ่ม</th>
                  <th className="p-3">ผลิตภัณฑ์สินค้า</th>
                  <th className="p-3">ประเภท</th>
                  <th className="p-3 text-center">จำนวนปรับ</th>
                  <th className="p-3">เหตุผลรายละเอียด</th>
                  <th className="p-3">สถานะซิงค์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {adjustments
                  .filter(a => a.branchId === activeBranchId)
                  .map((adj) => {
                    const p = products.find(prod => prod.id === adj.productId);
                    return (
                      <tr key={adj.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{adj.docNo}</td>
                        <td className="p-3 text-xs">{adj.date}</td>
                        <td className="p-3 font-medium text-slate-800">{p?.name}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            adj.type === 'Increase' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                          }`}>
                            {adj.type === 'Increase' ? '+ เพิ่มสต็อก' : '- ลดสต็อก'}
                          </span>
                        </td>
                        <td className="p-3 text-center font-bold font-mono">
                          {adj.qty} {p?.unit}
                        </td>
                        <td className="p-3 text-xs text-slate-500 max-w-xs truncate">{adj.reason}</td>
                        <td className="p-3 text-emerald-600 text-xs">ซิงค์แล้ว</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.3 STOCK TAKES / COUNTING */}
      {activeTab === 'stocktake' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">บันทึกตรวจนับแผ่นงานคลังสินค้า (Stock Audit & Count)</h3>
              <p className="text-xs text-slate-500">
                ตรวจจริงและปรับสต็อกแผงวงสมนสมดุลอัตโนมัติ ณ: <span className="font-semibold text-teal-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => setShowAddStockTake(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <ClipboardCheck size={16} />
              เปิดใบตรวจนับสต็อกหน้างาน
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่ใบนับ</th>
                  <th className="p-3">วันที่เริ่มนับ</th>
                  <th className="p-3">จำนวนรายการสินค้านับ</th>
                  <th className="p-3">สถานะตรวจนับ</th>
                  <th className="p-3">หมายเหตุ Sheets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {stockTakes
                  .filter(st => st.branchId === activeBranchId)
                  .map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3 font-mono text-slate-900 font-semibold">{st.docNo}</td>
                      <td className="p-3 text-xs">{st.date}</td>
                      <td className="p-3 text-xs font-semibold">{st.products.length} รายการ</td>
                      <td className="p-3">
                        <span className="bg-emerald-50 text-emerald-800 text-xs font-bold py-1 px-2.5 rounded-full">
                          อนุมัติปรับยอดแล้ว
                        </span>
                      </td>
                      <td className="p-3 text-xs text-slate-400">เขียนทับระดับคงคลังเรียบร้อย</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.4 BRANCH TRANSFERS */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">โอนย้ายสินค้าระหว่างสาขา (Inter-branch Transfers)</h3>
              <p className="text-xs text-slate-500">
                บริหารและอนุมัติรับของที่ทำเรื่องส่งเข้ามาหรือพึ่งส่งไปสาขาอื่น
              </p>
            </div>
            <button
              onClick={() => setShowAddTransfer(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <ArrowLeftRight size={16} />
              เริ่มใบโอนสินค้าข้ามคลัง
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่ส่งโอน</th>
                  <th className="p-3">วันที่เริ่ม</th>
                  <th className="p-3">สาขาฝั่งส่งออก</th>
                  <th className="p-3">สาขาฝั่งตอบรับ</th>
                  <th className="p-3">สินค้าทั้งหมด</th>
                  <th className="p-3">สถานะจัดส่ง</th>
                  <th className="p-3 text-center">จัดการการโอน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {transfers
                  .filter(t => t.fromBranchId === activeBranchId || t.toBranchId === activeBranchId)
                  .map((trans) => {
                    const fromBr = branches.find(b => b.id === trans.fromBranchId);
                    const toBr = branches.find(b => b.id === trans.toBranchId);
                    
                    const isSender = trans.fromBranchId === activeBranchId;
                    
                    return (
                      <tr key={trans.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{trans.docNo}</td>
                        <td className="p-3 text-xs">{trans.date}</td>
                        <td className="p-3 text-xs font-semibold">{fromBr?.name}</td>
                        <td className="p-3 text-xs font-semibold">{toBr?.name}</td>
                        <td className="p-3 text-xs max-w-xs truncate">
                          {trans.items.map(it => {
                            const p = products.find(prod => prod.id === it.productId);
                            return `${p?.name} (${it.qty})`;
                          }).join(', ')}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            trans.status === 'Received' ? 'bg-emerald-50 text-emerald-800' : 'bg-blue-50 text-blue-800'
                          }`}>
                            {trans.status === 'Received' ? 'ปลายทางเซ็นรับสำเสร็จ' : 'กำลังจัดส่งกลางสัปดาห์'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {!isSender && trans.status === 'Shipped' && (
                            <button
                              onClick={() => receiveTransfer(trans)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white py-1 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check size={12} /> ยืนยันรับสินค้าเข้าระบบสต็อก
                            </button>
                          )}
                          {isSender && trans.status === 'Shipped' && (
                            <span className="text-[11px] text-slate-400">รอปลายทางยืนยันรับสต็อก</span>
                          )}
                          {trans.status === 'Received' && (
                            <span className="text-emerald-600 text-xs font-semibold">เรียบร้อยสมบูรณ์</span>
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

      {/* 3.2 MANUAL ADJUST FORM MODAL */}
      {showAddAdjust && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">บันทึกใบปรับปรุงสต็อกหน้าร้าน</h4>
              <button onClick={() => setShowAddAdjust(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateAdjust} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกสินค้าคงคลัง</label>
                  <select
                    required
                    value={adjProductId}
                    onChange={(e) => setAdjProductId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- เลือกรายการผลิตภัณฑ์ --</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} (ในสต็อก: {p.stocks[activeBranchId] || 0} {p.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ประเภทการปรับปรุง</label>
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value as 'Increase' | 'Decrease')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="Increase">ปรับเพิ่มสต็อก (+)</option>
                    <option value="Decrease">ปรับหักลบสต็อก (-)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">จำนวนหน่วยที่ใช้ปริมาณ *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={adjQty === 0 ? '' : adjQty}
                    onChange={(e) => setAdjQty(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-teal-500 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ระบุเหตุรายละเอียดการปรับ *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="เช่น ตรวจสอบพบขวดแตก หรือ มีสินค้าหมดอายุ หรือปรับเพิ่มจากของสมนาคุณคู่ค้า..."
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-teal-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddAdjust(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  บันทึกปรังปรุงสต็อก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.3 MANUAL STOCKTAKE MODAL */}
      {showAddStockTake && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">เปิดใบตรวจนับระดับสต็อกจริงหน้าร้านประจำสาขา</h4>
              <button onClick={() => setShowAddStockTake(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateStockTake} className="space-y-4">
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-blue-900 text-xs flex gap-2 items-start">
                <ClipboardCheck className="shrink-0 mt-0.5 text-blue-600" size={16} />
                <div>
                  <p className="font-bold">ระบบนับและลบล้างสต็อกอัตโนมัติ (Override Inventory):</p>
                  <p>เมื่อท่านคีย์จดบันทึกสต็อกจริงที่นับได้ ระบบจะเขียนทับระดับยอดระบบเก่านอกเขตเวลา และหาผลต่างกำไรสินค้าหักขาดในรายงานคลัง</p>
                </div>
              </div>

              {/* Items Rows */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">รายการตรวจสำรวจ</span>
                  <button
                    type="button"
                    onClick={() => setTakeItems(prev => [...prev, { productId: '', countedQty: 0 }])}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มรายชื่อตรวจนับ
                  </button>
                </div>

                <div className="space-y-2 border-t pt-2 max-h-[40vh] overflow-y-auto pr-1">
                  {takeItems.map((item, index) => {
                    const matchedP = products.find(p => p.id === item.productId);
                    const systemVal = matchedP ? (matchedP.stocks[activeBranchId] || 0) : 0;
                    return (
                      <div key={index} className="flex gap-2 items-end">
                        <div className="flex-1">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">เลือกสินค้าที่ต้องการตรวจนับ</label>
                          <select
                            required
                            value={item.productId}
                            onChange={(e) => {
                              const newItems = [...takeItems];
                              newItems[index].productId = e.target.value;
                              setTakeItems(newItems);
                            }}
                            className="w-full border border-slate-200 rounded-lg p-2 text-xs bg-white"
                          >
                            <option value="">-- กรุณาเลือก --</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-24">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">ในระบบคอมพ์</label>
                          <input
                            type="number"
                            disabled
                            value={systemVal}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-center font-bold text-slate-500"
                          />
                        </div>
                        <div className="w-28">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">นับได้จริง *</label>
                          <input
                            type="number"
                            required
                            min={0}
                            value={item.countedQty === 0 ? '0' : item.countedQty}
                            onChange={(e) => {
                              const newItems = [...takeItems];
                              newItems[index].countedQty = e.target.value === '' ? 0 : Number(e.target.value);
                              setTakeItems(newItems);
                            }}
                            className="w-full border border-teal-200 rounded-lg p-2 text-xs text-center font-bold text-slate-800"
                          />
                        </div>
                        <div>
                          {takeItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setTakeItems(prev => prev.filter((_, i) => i !== index))}
                              className="text-red-500 hover:text-red-700 font-bold px-2 pb-1 text-md cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddStockTake(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  บันทึกและปรับตัวเลขสต็อกคงคลังแบบถาวร
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3.4 MANUAL INTERBRANCH TRANSFER MODAL */}
      {showAddTransfer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">โอนย้ายเครื่องดื่ม/วัตถุดิบ ระหว่างสาขาส่งตรง</h4>
              <button onClick={() => setShowAddTransfer(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateTransfer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">สาขาผู้ส่งโอนต้นทาง</label>
                  <input
                    type="text"
                    disabled
                    value={activeBranch.name}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกสาขารับปลายทาง *</label>
                  <select
                    required
                    value={transferToBranchId}
                    onChange={(e) => setTransferToBranchId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- เลือกสาขาผู้รับ --</option>
                    {branches.filter(b => b.id !== activeBranchId).map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items Row inside Transfer Form */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">เลือกรายการจัดส่งโอนย้าย</span>
                  <button
                    type="button"
                    onClick={() => setTransferItems(prev => [...prev, { productId: '', qty: 1 }])}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มสินค้าในรอบโอน
                  </button>
                </div>

                <div className="space-y-2 border-t pt-2 border-slate-50">
                  {transferItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => {
                            const newItems = [...transferItems];
                            newItems[index].productId = e.target.value;
                            setTransferItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                        >
                          <option value="">-- เลือกจากราการผลิตภัณฑ์ทั้งหมด --</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} (ในสต็อกสาขาผู้ส่ง: {p.stocks[activeBranchId] || 0} {p.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          required
                          min={1}
                          placeholder="จำนวนโอน"
                          value={item.qty === 0 ? '' : item.qty}
                          onChange={(e) => {
                            const newItems = [...transferItems];
                            newItems[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                            setTransferItems(newItems);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center font-bold"
                        />
                      </div>
                      <div>
                        {transferItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setTransferItems(prev => prev.filter((_, i) => i !== index))}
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
                  onClick={() => setShowAddTransfer(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  ส่งพัสดุออกเดินทางทันที (ตัดสต็อกฝั่ง HQ)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* PRODUCT ADD / EDIT DIALOG FORM */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">
                {editingProductId ? 'แก้ไขข้อมูลสินค้า/วัตถุดิบ' : 'เพิ่มสินค้าและวัตถุดิบลงสารบบสินค้ามาตรฐาน'}
              </h4>
              <button onClick={() => setShowAddProduct(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">รหัสสินค้า/วัตถุดิบ *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="เช่น FG05 หรือ RM06"
                    value={pCode}
                    onChange={(e) => setPCode(e.target.value.toUpperCase())}
                    className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ประเภทผลิตภัณฑ์ *</label>
                  <select
                    required
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value as 'FG' | 'RM')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white font-medium"
                  >
                    <option value="FG">สินค้าสำเร็จรูป (Finished Good - FG)</option>
                    <option value="RM">วัตถุดิบเพื่อการผลิต (Raw Material - RM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อผลิตภัณฑ์ / วัตถุดิบภาษาไทย *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น เครื่องดื่มเก๊กฮวยขวดพรีเมียม หรือ แก้วใสเปล่า"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">รหัสบาร์โค้ดสั้น (Barcode)</label>
                  <input
                    type="text"
                    placeholder="เช่น 8851234567"
                    value={pBarcode}
                    onChange={(e) => setPBarcode(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">หน่วยนับในการรายงานผล *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น ขวด, ลิตร, ชิ้น, ถุง"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3 border-dashed border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-teal-600 mb-1">ราคามาตรฐาน บิลขาย/ซื้อ (฿) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    placeholder="0"
                    value={pPrice === 0 ? '' : pPrice}
                    onChange={(e) => setPPrice(Number(e.target.value))}
                    className="w-full border border-teal-200 rounded-lg p-2 text-sm font-bold text-teal-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-teal-600 mb-1">ยอดสต็อกเริ่มต้น ณ สาขาวันนี้ *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="0"
                    value={pStock === 0 ? '0' : pStock}
                    onChange={(e) => setPStock(Number(e.target.value))}
                    className="w-full border border-teal-200 rounded-lg p-2 text-sm font-bold text-teal-800 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddProduct(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  {editingProductId ? 'บันทึกการแก้ไข' : 'ลงทะเบียนสินค้าสำเร็จ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
