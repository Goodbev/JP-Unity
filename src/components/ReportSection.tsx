import React, { useState } from 'react';
import { Invoice, Product, Branch, ProductionRecord, BOM, PurchaseOrder, VendorInvoice } from '../types';
import { Filter, TrendingUp, DollarSign, Archive, BarChart3, PieChart, Activity, ShoppingBag } from 'lucide-react';

interface ReportSectionProps {
  invoices: Invoice[];
  products: Product[];
  branches: Branch[];
  productionRecords: ProductionRecord[];
  boms: BOM[];
  purchaseOrders: PurchaseOrder[];
  vendorInvoices: VendorInvoice[];
}

export default function ReportSection({
  invoices,
  products,
  branches,
  productionRecords,
  boms,
  purchaseOrders,
  vendorInvoices
}: ReportSectionProps) {
  const [filterBranchId, setFilterBranchId] = useState<string>('ALL'); // ALL = รวมทุกสาขา

  // Calculate Metrics based on branch filter
  const filteredInvoices = filterBranchId === 'ALL'
    ? invoices
    : invoices.filter(i => i.branchId === filterBranchId);

  const filteredProdRecords = filterBranchId === 'ALL'
    ? productionRecords
    : productionRecords.filter(r => r.branchId === filterBranchId);

  const filteredVendorInvoices = filterBranchId === 'ALL'
    ? vendorInvoices
    : vendorInvoices.filter(v => v.branchId === filterBranchId);

  // 1. Total Sales Revenue
  const totalSalesRevenue = filteredInvoices.reduce((acc, curr) => acc + curr.subTotal, 0);
  const totalTax = filteredInvoices.reduce((acc, curr) => acc + curr.tax, 0);
  const grandSalesTotal = filteredInvoices.reduce((acc, curr) => acc + curr.grandTotal, 0);

  // 2. Cost of Goods Sold (COGS) Proxy
  // Summing materials cost inside FG products produced & sold
  const totalCogs = filteredInvoices.reduce((acc, inv) => {
    let invCogs = 0;
    inv.items.forEach(item => {
      const prod = products.find(p => p.id === item.productId);
      if (prod) {
        // Average production cost estimation (standard recipe cost)
        const matchedBom = boms.find(b => b.fgProductId === prod.id);
        const standardCostPerUnit = matchedBom
          ? matchedBom.ingredients.reduce((sum, ing) => {
              const rm = products.find(r => r.id === ing.productId);
              const costUnit = rm ? 10 : 10; // proxy standard costing
              return sum + (ing.quantity * costUnit);
            }, 0)
          : prod.prices['BB01'] * 0.4 || 10; // default proxy
        invCogs += (standardCostPerUnit * item.qty);
      }
    });
    return acc + invCogs;
  }, 0);

  const netProfit = totalSalesRevenue - totalCogs;

  // 3. Purchase Expenses (Raw materials bought)
  const totalPurchaseExpenses = filteredVendorInvoices.reduce((acc, vi) => acc + vi.subTotal, 0);

  // 4. Stock Levels sum
  const totalFgStockUnit = products
    .filter(p => p.category === 'FG')
    .reduce((acc, p) => {
      if (filterBranchId === 'ALL') {
        const branchSum = Object.values(p.stocks).reduce((sum, v) => sum + v, 0);
        return acc + branchSum;
      }
      return acc + (p.stocks[filterBranchId] || 0);
    }, 0);

  const totalRmStockUnit = products
    .filter(p => p.category === 'RM')
    .reduce((acc, p) => {
      if (filterBranchId === 'ALL') {
        const branchSum = Object.values(p.stocks).reduce((sum, v) => sum + v, 0);
        return acc + branchSum;
      }
      return acc + (p.stocks[filterBranchId] || 0);
    }, 0);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <BarChart3 size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            ERP Consolidated Reports
          </span>
          <h2 className="text-xl md:text-2xl font-bold font-sans text-white">แผงรายงานสรุปผลผู้บริหารเเละระบบการเงิน</h2>
          <p className="text-slate-400 text-xs max-w-xl leading-relaxed">
            ติดตามตัวเลของค์กร ความคล่องทรัพย์สิน สถิติคัดกรองยอดขายประจำสัปดาห์ 
            สามารถประมวลผลดูรวมผลลัพธ์แยกเฉพาะเจาะลุกในแต่ละสาขาย่อย หรือสิทธิ์ดูรวมคลังทั่วประเทศได้ครบถ้วน
          </p>
        </div>
      </div>

      {/* Branch selector filter */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="text-slate-500" size={18} />
          <span className="text-sm font-bold text-slate-700">ตัวกรองรายงานตามสาขา:</span>
        </div>
        <div>
          <select
            value={filterBranchId}
            onChange={(e) => setFilterBranchId(e.target.value)}
            className="border bg-white border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">🌐 ดูรวมทุกสาขาของระบบ (Consolidated)</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>🏢 เฉพาะสาขา: {b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI WIDGETS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 Sales Revenue */}
        <div className="bg-white border rounded-xl p-5 space-y-3 shadow-xs relative overflow-hidden">
          <div className="absolute right-3 top-3 bg-blue-50 text-blue-600 p-2 rounded-lg">
            <TrendingUp size={20} />
          </div>
          <span className="text-xs text-slate-500 font-bold uppercase block">รายได้ยอดขายสะสม (Pre-Tax)</span>
          <p className="text-2xl font-bold text-slate-900 font-mono">
            ฿{totalSalesRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold pt-2 border-t">
            <span>รวมภาษีมูลค่าเพิ่ม:</span>
            <span className="text-slate-600">฿{totalTax.toLocaleString()} VAT</span>
          </div>
        </div>

        {/* KPI 2 COGS Cost */}
        <div className="bg-white border rounded-xl p-5 space-y-3 shadow-xs relative overflow-hidden">
          <div className="absolute right-3 top-3 bg-red-50 text-red-600 p-2 rounded-lg">
            <DollarSign size={20} />
          </div>
          <span className="text-xs text-slate-500 font-bold uppercase block">ต้นทุนขายประเมิน (COGS Estimated)</span>
          <p className="text-2xl font-bold text-slate-900 font-mono">
            ฿{totalCogs.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold pt-2 border-t">
            <span>สัดส่วนต้นทุนเฉลี่ย:</span>
            <span className="text-red-500 font-bold">
              {totalSalesRevenue > 0 ? `${((totalCogs / totalSalesRevenue) * 100).toFixed(1)}%` : '0%'}
            </span>
          </div>
        </div>

        {/* KPI 3 Net Profit */}
        <div className="bg-white border rounded-xl p-5 space-y-3 shadow-xs relative overflow-hidden">
          <div className="absolute right-3 top-3 bg-emerald-50 text-emerald-650 p-2 rounded-lg">
            <Activity size={20} />
          </div>
          <span className="text-xs text-slate-500 font-bold uppercase block">กำไรขั้นต้นประเมิน (Gross Profit)</span>
          <p className="text-2xl font-bold text-emerald-600 font-mono">
            ฿{netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold pt-2 border-t">
            <span>อัตราส่วนการทำกำไร:</span>
            <span className="text-emerald-600 font-bold">
              {totalSalesRevenue > 0 ? `${((netProfit / totalSalesRevenue) * 100).toFixed(1)}%` : '100%'}
            </span>
          </div>
        </div>

        {/* KPI 4 Purchases */}
        <div className="bg-white border rounded-xl p-5 space-y-3 shadow-xs relative overflow-hidden">
          <div className="absolute right-3 top-3 bg-purple-50 text-purple-600 p-2 rounded-lg">
            <ShoppingBag size={20} />
          </div>
          <span className="text-xs text-slate-500 font-bold uppercase block">ยอดซื้อสั่งสะสม (Raw Materials Expense)</span>
          <p className="text-2xl font-bold text-slate-900 font-mono">
            ฿{totalPurchaseExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold pt-2 border-t">
            <span>เติมวัตถุดิบคลัง RM แล้ว</span>
          </div>
        </div>
      </div>

      {/* GRAPHIC STATS CHARTS REPRESENTATION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales by product item analysis */}
        <div className="bg-white border rounded-xl p-6 space-y-4">
          <div>
            <h4 className="font-bold text-slate-800 text-sm">สถิติมูลค่าส่วนแบ่งขายเครื่องดื่มสำเร็จรูป (FG Sales Analysis)</h4>
            <p className="text-xs text-slate-400">จำแนกตามรายผลิตภัณฑ์หลักน้ำสมุนไพร</p>
          </div>

          <div className="space-y-4 pt-2">
            {products.filter(p => p.category === 'FG').map((p) => {
              // Calculate sales volume for each product
              const itemInvoicesTotal = filteredInvoices.reduce((sum, inv) => {
                const matchItem = inv.items.find(i => i.productId === p.id);
                return sum + (matchItem ? matchItem.total : 0);
              }, 0);

              const percent = totalSalesRevenue > 0 ? (itemInvoicesTotal / totalSalesRevenue) * 100 : 0;
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{p.name}</span>
                    <span className="text-slate-950 font-mono">
                      ฿{itemInvoicesTotal.toLocaleString()} ({percent.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-150 h-3 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${percent}%` }}
                      className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inventory Stock balance representation split Finished Goods vs Raw Materials */}
        <div className="bg-white border rounded-xl p-6 space-y-4">
          <div>
            <h4 className="font-bold text-slate-800 text-sm">การกระจายทรัพย์สินสำรองคลัง (Inventory Share Capacity)</h4>
            <p className="text-xs text-slate-400">ระดับปริมาณสินค้าสำเร็จรูป FG และวัตถุดิบ RM ในคลังที่แอดมินมองเห็น</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center pt-4">
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
              <span className="text-xs font-medium text-indigo-700">สินค้าสำเร็จรูป (ขวด FG)</span>
              <p className="text-3xl font-extrabold text-indigo-900 mt-2 font-mono">
                {totalFgStockUnit.toLocaleString()}
              </p>
              <span className="text-[10px] text-indigo-400 block mt-1">ขวดพร้อมขายรวมกระดาน</span>
            </div>

            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4">
              <span className="text-xs font-medium text-amber-700">วัตถุดิบชงสำรอง (RM กิโลกรัม/ลิตร)</span>
              <p className="text-3xl font-extrabold text-amber-900 mt-2 font-mono">
                {totalRmStockUnit.toLocaleString()}
              </p>
              <span className="text-[10px] text-amber-400 block mt-1">น้ำหนักชิ้นส่วนที่เหลือ</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
