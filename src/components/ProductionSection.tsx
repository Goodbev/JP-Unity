import React, { useState } from 'react';
import { Product, BOM, ProductionRecord, Branch, DocumentPrefix } from '../types';
import { Plus, Flame, Hammer, Eye, ClipboardList, Info, AlertTriangle, Layers, Settings, HelpCircle, Leaf, Trash2 } from 'lucide-react';

interface ProductionSectionProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  boms: BOM[];
  setBoms: React.Dispatch<React.SetStateAction<BOM[]>>;
  records: ProductionRecord[];
  setRecords: React.Dispatch<React.SetStateAction<ProductionRecord[]>>;
  branches: Branch[];
  activeBranchId: string;
  prefixes: DocumentPrefix[];
  addSyncLog: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  postJournalEntry: (branchId: string, desc: string, refDoc: string, lines: { accountId: string; debit: number; credit: number }[]) => void;
  currentUser: string;
}

export default function ProductionSection({
  products,
  setProducts,
  boms,
  setBoms,
  records,
  setRecords,
  branches,
  activeBranchId,
  prefixes,
  addSyncLog,
  postJournalEntry,
  currentUser
}: ProductionSectionProps) {
  const [activeTab, setActiveTab] = useState<'boms' | 'records'>('boms');
  const [showAddBom, setShowAddBom] = useState(false);
  const [showAddRecord, setShowAddRecord] = useState(false);

  // States for BOM Form
  const [selectedFgId, setSelectedFgId] = useState('');
  const [bomName, setBomName] = useState('');
  const [bomIngredients, setBomIngredients] = useState<{ productId: string; qty: number }[]>([{ productId: '', qty: 1 }]);

  // States for Editing BOM Form
  const [editingBomId, setEditingBomId] = useState<string | null>(null);
  const [editFgId, setEditFgId] = useState('');
  const [editBomName, setEditBomName] = useState('');
  const [editIngredients, setEditIngredients] = useState<{ productId: string; qty: number }[]>([{ productId: '', qty: 1 }]);

  const startEditBom = (bom: BOM) => {
    setEditingBomId(bom.id);
    setEditFgId(bom.fgProductId);
    setEditBomName(bom.name);
    setEditIngredients(bom.ingredients.map(i => ({ productId: i.productId, qty: i.quantity })));
  };

  const handleUpdateBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBomId || !editBomName || !editFgId) return;
    const validIngredients = editIngredients.filter(i => i.productId && i.qty > 0);
    if (validIngredients.length === 0) {
      alert('กรุณากรอกวัตถุดิบและจํานวนที่ถูกต้อง');
      return;
    }

    setBoms(prev => prev.map(b => b.id === editingBomId ? {
      ...b,
      name: editBomName,
      fgProductId: editFgId,
      ingredients: validIngredients.map(i => ({ productId: i.productId, quantity: i.qty })),
      updatedAt: new Date().toLocaleDateString('th-TH', { year: 'numeric', month: '2-digit', day: '2-digit' })
    } : b));

    addSyncLog('สูตร BOM', editBomName, 'สูตรการผลิต', 'Success', `แก้ไขและอัปเดตโครงสร้างสูตร BOM: ${editBomName} สำเร็จ`);
    setEditingBomId(null);
  };

  const handleDeleteBom = (bom: BOM) => {
    if (confirm(`คุณต้องการปิดใช้งานสูตรการผลิต "${bom.name}" (Soft Delete) หรือไม่?\n\nการปิดใช้งานจะซ่อนสูตรนี้จากการเข้าใช้งานทั่วไป แต่สูตรและข้อมูลการหักสต็อกในอดีตทั้งหมดจะคงอยู่เพื่อรักษาเสถียรภาพงบบัญชีแยกประเภท`)) {
      setBoms(prev => prev.map(b => b.id === bom.id ? { ...b, is_active: false } : b));
      addSyncLog(
        'สูตรการผลิต BOM',
        bom.name,
        'สูตรการผลิต',
        'Success',
        `ปิดใช้งานสูตรการผลิต (Soft Delete/is_active=false) "${bom.name}" เรียบร้อย`
      );
    }
  };

  // States for Production Record Form
  const [selectedBomId, setSelectedBomId] = useState('');
  const [qtyToProduce, setQtyToProduce] = useState<number>(100);

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];
  const activeBranchPrefixes = prefixes.find(p => p.branchId === activeBranchId) || prefixes[0];

  const handleCreateBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFgId || !bomName) return;
    const validIngredients = bomIngredients.filter(i => i.productId && i.qty > 0);
    if (validIngredients.length === 0) return;

    const newBom: BOM = {
      id: `bom-${Date.now()}`,
      fgProductId: selectedFgId,
      name: bomName,
      ingredients: validIngredients
    };

    setBoms(prev => [...prev, newBom]);
    setShowAddBom(false);
    
    // Reset Form
    setSelectedFgId('');
    setBomName('');
    setBomIngredients([{ productId: '', qty: 1 }]);
  };

  const handleCreateProductionRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBomId || qtyToProduce <= 0) return;

    const bom = boms.find(b => b.id === selectedBomId);
    if (!bom) return;

    const fgProduct = products.find(p => p.id === bom.fgProductId);
    if (!fgProduct) return;

    // Check if branch has sufficient raw material (RM) stocks
    let materialError = '';
    const ingredientsToDeduct: { product: Product; isDeductible: boolean; requiredQty: number; currentStock: number }[] = [];

    for (const ing of bom.ingredients) {
      const rmProduct = products.find(p => p.id === ing.productId);
      if (!rmProduct) continue;
      const totalRequired = ing.quantity * qtyToProduce;
      const currentStock = rmProduct.stocks[activeBranchId] || 0;
      if (currentStock < totalRequired) {
        materialError = `วัตถุดิบคงเหลือไม่เพียงพอ: "${rmProduct.name}" มีสต็อกในสาขา ${currentStock} ${rmProduct.unit} แต่จำเป็นต้องใช้ในการผลิต ${totalRequired} ${rmProduct.unit}`;
        break;
      }
      ingredientsToDeduct.push({ product: rmProduct, isDeductible: true, requiredQty: totalRequired, currentStock });
    }

    if (materialError) {
      alert(materialError);
      return;
    }

    // Great! Deduct raw material stocks & Increase Finished Good stock
    setProducts(prevProducts => prevProducts.map(p => {
      // 1. Finished Good stock increment
      if (p.id === fgProduct.id) {
        const currFgStock = p.stocks[activeBranchId] || 0;
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [activeBranchId]: currFgStock + qtyToProduce
          }
        };
      }
      // 2. Raw Material stocks decrement
      const rmDeduction = ingredientsToDeduct.find(id => id.product.id === p.id);
      if (rmDeduction) {
        const currRmStock = p.stocks[activeBranchId] || 0;
        return {
          ...p,
          stocks: {
            ...p.stocks,
            [activeBranchId]: Math.round((currRmStock - rmDeduction.requiredQty) * 1000) / 1000
          }
        };
      }
      return p;
    }));

    // Auto docNo guide
    const branchRecordCount = records.filter(r => r.branchId === activeBranchId).length;
    const docNo = `${activeBranchPrefixes.productionPrefix}${String(branchRecordCount + 1).padStart(3, '0')}`;

    const newRecord: ProductionRecord = {
      id: `pr-${Date.now()}`,
      docNo,
      bomId: selectedBomId,
      fgProductId: bom.fgProductId,
      qtyToProduce,
      date: new Date().toISOString().split('T')[0],
      branchId: activeBranchId,
      creator: currentUser,
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'บันทึกการผลิต'
    };

    setRecords(prev => [...prev, newRecord]);

    // Financial ledger post for raw material consumption:
    // Standard cost calculation: sum(rm_cost * RM_QTY)
    const totalRmStandardCost = bom.ingredients.reduce((acc, ing) => {
      const rm = products.find(p => p.id === ing.productId);
      const costPerUnit = rm ? (rm.prices[activeBranchId] || 10) : 10; // default cost proxy
      return acc + (costPerUnit * ing.quantity * qtyToProduce);
    }, 0);

    // Dr. 115100 Finished Goods (สินค้าระหว่างทาง/สำเร็จรูป) = total RM Cost
    // Cr. 115200 Raw Materials (คัดท้ายสมุดวัตถุดิบคงคลัง) = total RM Cost
    postJournalEntry(activeBranchId, `บันทึกกระบวนการผลิตสินค้า ${fgProduct.name} จำนวน ${qtyToProduce} ขวด`, docNo, [
      { accountId: '115100', debit: totalRmStandardCost, credit: 0 },
      { accountId: '115200', debit: 0, credit: totalRmStandardCost }
    ]);

    addSyncLog(
      'บันทึกการผลิต',
      docNo,
      'บันทึกการผลิต',
      'Success',
      `กระบวนการผลิตเสร็จสมบูรณ์! เพิ่มคลังสินค้า FG + ยุบระดับวัตถุดิบ RM ทันที ซิงค์กูเกิ้ลชีตเรียบร้อย`
    );

    setShowAddRecord(false);
    setSelectedBomId('');
    setQtyToProduce(100);
  };

  return (
    <div className="space-y-6">
      {/* Visual Header */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <Hammer size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            BOM & Production
          </span>
          <h2 className="text-xl md:text-2xl font-bold font-sans text-white">ระบบการผลิตและสูตรการผลิต (BOM)</h2>
          <p className="text-slate-400 text-xs max-w-xl leading-relaxed">
            กำหนดคลังองค์ประกอบวัตถุดิบ (BOM) ได้อย่างเป็นมาตรฐานใช้ร่วมกันทุกสาขา และลงบันทึกคำสั่งการผลิต 
            โดยระบบจะตัดสต็อกวัตถุดิบ (RM) และเพิ่มระดับสินค้าสำเร็จรูป (FG) ณ สาขาที่สั่งงานจริงให้อัตโนมัติในวินาทีเดียว
          </p>
        </div>
      </div>

      {/* TABS */}
      <div className="flex flex-wrap border-b border-slate-200">
        <button
          onClick={() => setActiveTab('boms')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'boms'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          2.1 สูตรการผลิต (BOM)
        </button>
        <button
          onClick={() => setActiveTab('records')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'records'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          2.2 บันทึกการผลิตและตัดสต็อก
        </button>
      </div>

      {/* TAB CONTENT 2.1 BOM LIST */}
      {activeTab === 'boms' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">รายการสูตรการผลิตผลิตภัณฑ์มาตรฐาน (Active BOMs)</h3>
              <p className="text-xs text-slate-500">ใช้โครงสร้างสูตรมาตรฐานร่วมกัน และอ้างอิงราคาวัตถุดิบเฉลี่ย</p>
            </div>
            <button
              onClick={() => setShowAddBom(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เพิ่มสูตรการผลิตใหม่
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {boms.filter(b => b.is_active !== false).map((bom) => {
              const fg = products.find(p => p.id === bom.fgProductId);
              return (
                <div key={bom.id} className="border border-slate-150 rounded-xl bg-slate-50/50 p-4 space-y-3 shadow-sm relative flex flex-col justify-between">
                  <div>
                    <div className="absolute right-3 top-3 text-emerald-600/10">
                      <Leaf size={32} />
                    </div>
                    <div>
                      <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full font-bold">
                        {fg?.code}
                      </span>
                      <h4 className="font-bold text-slate-800 text-base mt-2">{bom.name}</h4>
                      <p className="text-xs text-slate-500">เครื่องดื่มอ้างอิง: {fg?.name}</p>
                      <span className="text-[10px] text-indigo-600 font-medium block mt-1">
                        📅 วันที่อัปเดตล่าสุด: {bom.updatedAt || '2569-06-01'}
                      </span>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-200/60 mt-3 pt-3">
                      <span className="text-[11px] font-bold text-slate-400 block uppercase">อัตราส่วนผสมต่อการผลิต 1 {fg?.unit || 'ขวด'}:</span>
                      <ul className="space-y-1">
                        {bom.ingredients.map((ing, i) => {
                          const rm = products.find(p => p.id === ing.productId);
                          return (
                            <li key={i} className="flex justify-between text-xs text-slate-600 border-b border-dashed border-slate-200 pb-1 last:border-0">
                              <span>• {rm?.name}</span>
                              <span className="font-semibold text-slate-800 font-mono font-sans">
                                {ing.quantity} {rm?.unit}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/50 flex justify-end gap-2">
                    <button
                      onClick={() => startEditBom(bom)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2.5 py-1.5 font-semibold flex items-center gap-1 cursor-pointer transition-colors border border-indigo-100"
                    >
                      <Settings size={12} />
                      แก้ไขปรับปรุงสูตร
                    </button>
                    <button
                      onClick={() => handleDeleteBom(bom)}
                      className="text-xs text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 rounded-lg px-2.5 py-1.5 font-semibold flex items-center gap-1 cursor-pointer transition-colors border border-red-100"
                    >
                      <Trash2 size={12} />
                      ลบสูตร
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 2.2 PRODUCTION RECORDS */}
      {activeTab === 'records' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ประวัติคำสั่งผลิตและตัดคลังวัตถุดิบ</h3>
              <p className="text-xs text-slate-500">
                ประวัติการบดประกอบสำเร็จรูป ณ สาขา: <span className="font-semibold text-emerald-600">{activeBranch.name}</span>
              </p>
            </div>
            <button
              onClick={() => setShowAddRecord(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Flame size={16} />
              สั่งเปิดรอบการผลิตใหม่ (ชง-ชิ้น)
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">เลขที่คำสั่งผลิต</th>
                  <th className="p-3">วันที่เริ่มผลิต</th>
                  <th className="p-3">สินค้าเป้าหมาย (FG)</th>
                  <th className="p-3">สูตรการผลิตที่ใช้</th>
                  <th className="p-3 text-center">จำนวนเป้าหมายผลิต</th>
                  <th className="p-3">ผู้สั่งผลิต</th>
                  <th className="p-3">สถานะซิงค์ Sheets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {records
                  .filter(r => r.branchId === activeBranchId)
                  .map((rec) => {
                    const bom = boms.find(b => b.id === rec.bomId);
                    const fg = products.find(p => p.id === rec.fgProductId);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-mono text-slate-900 font-semibold">{rec.docNo}</td>
                        <td className="p-3 text-xs">{rec.date}</td>
                        <td className="p-3">
                          <div className="font-medium text-slate-950">{fg?.name}</div>
                          <div className="text-xs font-mono text-slate-400">{fg?.code}</div>
                        </td>
                        <td className="p-3 text-xs font-medium text-slate-700">{bom?.name}</td>
                        <td className="p-3 text-center font-bold text-emerald-600">
                          {rec.qtyToProduce.toLocaleString()} {fg?.unit}
                        </td>
                        <td className="p-3 text-xs">{rec.creator}</td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                            ซิงค์แล้ว
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD BOM FORM MODAL */}
      {showAddBom && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">สร้างสูตรคำสั่งการผลิตมาตรฐาน (BOM)</h4>
              <button onClick={() => setShowAddBom(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateBom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกสินค้าปลายทางสำเร็จรูป (หมวด FG)</label>
                <select
                  required
                  value={selectedFgId}
                  onChange={(e) => {
                    const pId = e.target.value;
                    setSelectedFgId(pId);
                    const p = products.find(prod => prod.id === pId);
                    if (p) setBomName(`สูตรผลิตเครื่องดื่ม ${p.name} มาตรฐาน`);
                  }}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                >
                  <option value="">-- เลือกสินค้าสำเร็จรูปประเภทน้ำขวด --</option>
                  {products.filter(p => p.category === 'FG').map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อเรียกขานสูตรสารบัญคู่มือ</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น สูตรประกอบชาอูหลงผสมเก๊กฮวยหน้าร้าน"
                  value={bomName}
                  onChange={(e) => setBomName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">วัตถุดิบสารประกอบ (หมวด RM)</span>
                  <button
                    type="button"
                    onClick={() => setBomIngredients(prev => [...prev, { productId: '', qty: 0.1 }])}
                    className="text-xs text-emerald-600 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มรายการองค์ประกอบ
                  </button>
                </div>

                <div className="space-y-2 border-t pt-2 border-slate-50">
                  {bomIngredients.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => {
                            const newIngs = [...bomIngredients];
                            newIngs[index].productId = e.target.value;
                            setBomIngredients(newIngs);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                        >
                          <option value="">-- เลือกวัตถุดิบ (RAW) --</option>
                          {products.filter(p => p.category === 'RM').map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          required
                          step="any"
                          placeholder="ปริมาณการใช้ต่อ 1 ขวด"
                          value={item.qty === 0 ? '' : item.qty}
                          onChange={(e) => {
                            const newIngs = [...bomIngredients];
                            newIngs[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                            setBomIngredients(newIngs);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center"
                        />
                      </div>
                      <div>
                        {bomIngredients.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setBomIngredients(prev => prev.filter((_, i) => i !== index))}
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

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddBom(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  บันทึกสูตรการชง
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BOM FORM MODAL */}
      {editingBomId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full font-sans">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg text-indigo-700 flex items-center gap-2">🔧 แก้ไขปรับปรุงสูตรการผลิตมาตรฐาน</h4>
              <button onClick={() => setEditingBomId(null)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleUpdateBom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">สินค้าปลายทางสำเร็จรูป (หมวด FG)</label>
                <select
                  required
                  value={editFgId}
                  onChange={(e) => setEditFgId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                >
                  <option value="">-- เลือกสินค้าสำเร็จรูปประเภทน้ำขวด --</option>
                  {products.filter(p => p.category === 'FG').map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อเรียกขานสูตรสารบัญคู่มือ</label>
                <input
                  type="text"
                  required
                  value={editBomName}
                  onChange={(e) => setEditBomName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">วัตถุดิบสารประกอบ (หมวด RM)</span>
                  <button
                    type="button"
                    onClick={() => setEditIngredients(prev => [...prev, { productId: '', qty: 0.1 }])}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มรายการองค์ประกอบ
                  </button>
                </div>

                <div className="space-y-2 border-t pt-2 border-slate-55 border-slate-100">
                  {editIngredients.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <div className="flex-1">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => {
                            const newIngs = [...editIngredients];
                            newIngs[index].productId = e.target.value;
                            setEditIngredients(newIngs);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                        >
                          <option value="">-- เลือกวัตถุดิบ (RAW) --</option>
                          {products.filter(p => p.category === 'RM').map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          required
                          step="any"
                          placeholder="ปริมาณต่อ 1 ขวด"
                          value={item.qty === 0 ? '' : item.qty}
                          onChange={(e) => {
                            const newIngs = [...editIngredients];
                            newIngs[index].qty = e.target.value === '' ? 0 : Number(e.target.value);
                            setEditIngredients(newIngs);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-sm text-center"
                        />
                      </div>
                      <div>
                        {editIngredients.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setEditIngredients(prev => prev.filter((_, i) => i !== index))}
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

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingBomId(null)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  บันทึกแก้ไขสูตร
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXECUTING PRODUCTION RUN MODAL */}
      {showAddRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-bold text-slate-800 text-lg">คำสั่งการชงหักคลัง (Production & Stock Trim)</h4>
              <button onClick={() => setShowAddRecord(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateProductionRecord} className="space-y-4">
              <div className="bg-amber-50 rounded-lg border border-amber-100 p-3 text-amber-800 text-xs flex gap-2 items-start">
                <Info className="shrink-0 mt-0.5 text-amber-600" size={16} />
                <div>
                  <p className="font-bold">ตรวจสอบค่าสต็อกวัตถุดิบ Real-time:</p>
                  <p>ระบบจะดึงโครงสร้าง BOM และสาขานี้ เพื่อตรวจสอบความพอดี เมื่อกดอนุมัติสต็อกวัตถุดิบชิ้นส่วนจะยุบลง และปริมาณน้ำสมุนไพร FG จะพุ่งขึ้นทันที</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกสูตรต้นแบบ BOM หลัก *</label>
                <select
                  required
                  value={selectedBomId}
                  onChange={(e) => setSelectedBomId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                >
                  <option value="">-- เลือกสูตรอุตสาหกรรมในสังกัด --</option>
                  {boms.filter(b => b.is_active !== false).map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ต้องการชงจำนวนผลิตเท่าไร? *</label>
                <div className="flex gap-4 items-center">
                  <input
                    type="range"
                    min="10"
                    max="1000"
                    step="10"
                    value={qtyToProduce}
                    onChange={(e) => setQtyToProduce(Number(e.target.value))}
                    className="flex-1 accent-emerald-600 cursor-pointer"
                  />
                  <input
                    type="number"
                    required
                    min="1"
                    value={qtyToProduce === 0 ? '' : qtyToProduce}
                    onChange={(e) => setQtyToProduce(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="border border-slate-200 rounded-lg p-2 text-sm text-center font-bold text-slate-800 w-24"
                  />
                  <span className="text-xs font-bold text-slate-500">ขวด</span>
                </div>
              </div>

              {/* Dynamic consumption simulator widget */}
              {selectedBomId && (
                <div className="bg-slate-50 border rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-bold text-slate-700">จำลองรายการวัตถุดิบที่จะใช้หักล้างในคลัง ({activeBranch.name}):</h5>
                  <div className="space-y-1 text-xs">
                    {boms.find(b => b.id === selectedBomId)?.ingredients.map((ing, k) => {
                      const rm = products.find(p => p.id === ing.productId);
                      const totalQty = ing.quantity * qtyToProduce;
                      const hasStock = (rm?.stocks[activeBranchId] || 0) >= totalQty;
                      return (
                        <div key={k} className="flex justify-between border-b border-dashed border-slate-200/60 pb-1.5 pt-1">
                          <span className="flex items-center gap-1">
                            • {rm?.name}
                            {!hasStock && <span className="text-red-500 font-extrabold text-[10px]">⚠️ วัตถุดิบไม่พอ!</span>}
                          </span>
                          <span className="font-mono">
                            <span className="text-slate-400">หัก</span> <span className="font-bold text-slate-900">{totalQty.toFixed(2)}</span> <span className="text-slate-400">คงเหลือในคลัง {(rm?.stocks[activeBranchId] || 0).toFixed(2)} {rm?.unit}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddRecord(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ลดละ
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  สั่งผสมสูตรลงขวด (อนุมัติตัดสต็อก)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
