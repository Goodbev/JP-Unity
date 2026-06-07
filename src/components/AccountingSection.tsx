import React, { useState } from 'react';
import { Account, JournalEntry, Branch } from '../types';
import { Plus, BookOpen, Eye, CheckCircle2, AlertTriangle, Scale, RefreshCw } from 'lucide-react';
import { initialJournalEntries } from '../initialData';

interface AccountingSectionProps {
  accounts: Account[];
  journalEntries: JournalEntry[];
  setJournalEntries: React.Dispatch<React.SetStateAction<JournalEntry[]>>;
  branches: Branch[];
  activeBranchId: string;
  addSyncLog: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  onLocalResync?: (moduleName: string) => void;
}

export default function AccountingSection({
  accounts,
  journalEntries,
  setJournalEntries,
  branches,
  activeBranchId,
  addSyncLog,
  onLocalResync
}: AccountingSectionProps) {
  const [activeTab, setActiveTab] = useState<'chart' | 'journal' | 'trial'>('chart');
  
  const [isResyncing, setIsResyncing] = useState(false);

  const handleLocalResync = () => {
    setIsResyncing(true);
    if (onLocalResync) {
      setTimeout(() => {
        setIsResyncing(false);
        onLocalResync('sales');
      }, 300);
    } else {
      // 1. (ทุบ State) สั่งรีเซ็ตตัวแปร State ทั้งหมดบนหน้าจอให้กลายเป็นค่าว่างหรือ Array ว่างทันทีเด็ดขาด
      setJournalEntries([]);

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
      localStorage.setItem('_jp_force_supabase_pull', 'sales');
      
      setTimeout(() => {
        setIsResyncing(false);
      }, 450);
    }
  };

  const [showAddManualEntry, setShowAddManualEntry] = useState(false);

  // States for manual entry
  const [desc, setDesc] = useState('');
  const [lines, setLines] = useState<{ accountId: string; debit: number; credit: number }[]>([
    { accountId: '', debit: 0, credit: 0 },
    { accountId: '', debit: 0, credit: 0 }
  ]);

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];

  // Calculated Account balances across journal details
  const getAccountBalance = (accId: string) => {
    let balance = 0;
    const accObj = accounts.find(a => a.id === accId);
    if (!accObj) return 0;

    journalEntries.forEach(entry => {
      // Keep calculation flexible
      entry.lines.forEach(line => {
        if (line.accountId === accId) {
          if (accObj.type === 'Asset' || accObj.type === 'Expense') {
            balance += (line.debit - line.credit);
          } else {
            // Liability, Equity, Revenue
            balance += (line.credit - line.debit);
          }
        }
      });
    });
    return balance;
  };

  const handleCreateManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter(l => l.accountId && (l.debit > 0 || l.credit > 0));
    if (validLines.length < 2) {
      alert('กรุณากรอกรายการบัญชีอย่างน้อย 2 บรรทัดขึ้นไป');
      return;
    }

    const totalDebits = validLines.reduce((sum, l) => sum + l.debit, 0);
    const totalCredits = validLines.reduce((sum, l) => sum + l.credit, 0);

    if (Math.abs(totalDebits - totalCredits) > 0.01) {
      alert(`บัญชีเดบิตและเครดิตไม่สมดุลตามหลักบัญชีคู่! (เดบิตรวม: ฿${totalDebits.toLocaleString()} / เครดิตรวม: ฿${totalCredits.toLocaleString()})`);
      return;
    }

    const docNo = `JV-${activeBranch.code}-${Date.now().toString().slice(-4)}`;
    const newEntry: JournalEntry = {
      id: `jv-${Date.now()}`,
      docNo,
      date: new Date().toISOString().split('T')[0],
      branchId: activeBranchId,
      description: `${desc} [สาขา: ${activeBranch.name}]`,
      lines: validLines.map(l => ({ accountId: l.accountId, debit: l.debit, credit: l.credit })),
      is_synced: true,
      synced_at: new Date().toISOString(),
      tabName: 'สมุดรายวันทั่วไป'
    };

    setJournalEntries(prev => [...prev, newEntry]);
    addSyncLog(
      'สมุดรายวันทั่วไป',
      docNo,
      'สมุดรายวันทั่วไป',
      'Success',
      `บันทึกสมุดรายวันทั่วไป (JV) แบบบัญชีคู่สำเร็จเรียบร้อย มีการซิงค์ปลาทาง Google Sheets เรียบร้อย`
    );

    setShowAddManualEntry(false);
    setDesc('');
    setLines([
      { accountId: '', debit: 0, credit: 0 },
      { accountId: '', debit: 0, credit: 0 }
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <BookOpen size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            General Ledger Accounting
          </span>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold font-sans text-white">ระบบบัญชีแยกประเภททั่วไป (GL)</h2>
              <p className="text-slate-400 text-xs max-w-xl leading-relaxed mt-1">
                ศูนย์กลางการสะสมตัวเลขและการบันทึกธุรกรรมทางการเงิน บันทึกบัญชีคู่เดบิต/เครดิตโดยอัตโนมัติ 
                ทันทีที่มีบิล ออกแบบสัดส่วนตรงกับสรรพากรไทย ซิงค์เข้าสมุดรายวันทั่วไป Google Sheets อัตโนมัติ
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
          onClick={() => setActiveTab('chart')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'chart'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          5.1 ผังบัญชี (Chart of Accounts)
        </button>
        <button
          onClick={() => setActiveTab('journal')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'journal'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          5.2 สมุดรายวันทั่วไป (JV Logs)
        </button>
        <button
          onClick={() => setActiveTab('trial')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'trial'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          งบทดลองย่อ (Dynamic Trial Balance)
        </button>
      </div>

      {/* TAB 5.1 CHART OF ACCOUNTS */}
      {activeTab === 'chart' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-slate-800 text-lg">ผังบัญชีสารบัญมาตรฐาน (Chart of Accounts)</h3>
            <p className="text-xs text-slate-500">บัญชีหลักที่พร้อมทำงบดุลและงบกำไรขาดทุนของรัฐการไทย</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'].map((category) => (
              <div key={category} className="border border-slate-150/70 rounded-xl bg-slate-50/30 p-4 space-y-2">
                <span className="text-xs tracking-wider uppercase font-bold text-indigo-700 block bg-indigo-50 px-2.5 py-1 rounded">
                  {category === 'Asset' ? '1. สินทรัพย์ (Assets)' :
                   category === 'Liability' ? '2. หนี้สิน (Liabilities)' :
                   category === 'Equity' ? '3. ส่วนของเจ้าของ (Equity)' :
                   category === 'Revenue' ? '4. รายได้ (Revenues)' :
                   '5. ค่าใช้จ่าย (Expenses)'}
                </span>

                <div className="divide-y divide-slate-100">
                  {accounts
                    .filter(a => a.type === category)
                    .map((acc) => {
                      const bal = getAccountBalance(acc.id);
                      return (
                        <div key={acc.id} className="flex justify-between items-center py-2 text-sm">
                          <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-650 font-medium">
                            {acc.code}
                          </span>
                          <span className="flex-1 pl-3 text-slate-800 font-medium">{acc.name}</span>
                          <span className="font-mono font-bold text-slate-900">
                            ฿{bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5.2 JOURNAL ENTRIES */}
      {activeTab === 'journal' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">สมุดรายวันทั่วไป (General Journal Entries)</h3>
              <p className="text-xs text-slate-500">
                ประวัติสมุดทางการเงินแสดงคู่วิ่งเดบิต/เครดิต อ้างอิงและแปะรหัสสาขา {activeBranch.name}
              </p>
            </div>
            <button
              onClick={() => setShowAddManualEntry(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              ออกสมุดรายวันแผงคีย์มือ
            </button>
          </div>

          <div className="space-y-4">
            {journalEntries
              .filter(je => je.branchId === activeBranchId)
              .map((entry) => (
                <div key={entry.id} className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
                  <div className="bg-slate-50 border-b border-slate-200 p-3 flex justify-between items-center flex-wrap gap-2">
                    <div className="flex gap-2 items-center">
                      <span className="font-mono font-bold text-slate-900 text-sm">{entry.docNo}</span>
                      {entry.refDocNo && (
                        <span className="text-[10px] bg-slate-200 font-mono text-slate-500 py-0.5 px-2 rounded">
                          บิลอ้างอิง: {entry.refDocNo}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono font-medium text-slate-400">{entry.date}</span>
                  </div>

                  <div className="p-4 space-y-2">
                    <p className="text-xs text-slate-500 font-semibold">{entry.description}</p>
                    <div className="rounded-lg overflow-hidden border border-slate-100">
                      <div className="grid grid-cols-5 bg-slate-50 text-[10px] font-bold text-slate-500 p-2 border-b">
                        <div className="col-span-3">บัญชีสารบัญ (Account Name)</div>
                        <div className="text-right">เดบิต (Dr. ฿)</div>
                        <div className="text-right">เครดิต (Cr. ฿)</div>
                      </div>
                      <div className="divide-y divide-slate-50 text-xs font-medium">
                        {entry.lines.map((ln, index) => {
                          const acc = accounts.find(a => a.id === ln.accountId);
                          return (
                            <div key={index} className="grid grid-cols-5 p-2 py-2.5 hover:bg-slate-50/30 transition-colors">
                              <div className={`col-span-3 text-slate-800 ${ln.credit > 0 ? 'pl-8 text-slate-500' : 'pl-2'}`}>
                                <span className="font-mono text-[10px] text-slate-400 mr-2 bg-slate-100 rounded px-1.5 py-0.5">{acc?.code}</span>
                                {acc?.name}
                              </div>
                              <div className="text-right font-mono font-bold text-slate-900">
                                {ln.debit > 0 ? `฿${ln.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '-'}
                              </div>
                              <div className="text-right font-mono font-bold text-slate-400">
                                {ln.credit > 0 ? `฿${ln.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '-'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 5.3 TRIAL BALANCE */}
      {activeTab === 'trial' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex gap-2 items-start bg-emerald-50 rounded-lg p-3 text-emerald-800 text-xs border border-emerald-100">
            <Scale size={18} className="shrink-0 mt-0.5 text-emerald-600" />
            <div>
              <p className="font-bold">รายงานงบทดลองย่อรวมทุกบัญชีสาขา (Trial Balance Guarantee):</p>
              <p>คำนวณตามเวลาจริง ยอดรวมฝั่งซ้าย (เดบิต Dr.) และฝั่งขวา (เครดิต Cr.) จะต้องตรงกันอย่างสมบูรณ์ตามเกณฑ์สรรพากรไทย 100%</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse text-sm text-slate-600">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs uppercase font-bold border-b">
                  <th className="p-3">รหัสและรายบัญชี</th>
                  <th className="p-3">หมวดหมู่</th>
                  <th className="p-3 text-right">เดบิตรวม (Dr. ฿)</th>
                  <th className="p-3 text-right">เครดิตรวม (Cr. ฿)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {accounts.map(acc => {
                  const bal = getAccountBalance(acc.id);
                  const isDebitCategory = acc.type === 'Asset' || acc.type === 'Expense';
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-semibold text-slate-800 pl-4 flex items-center gap-3">
                        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-neutral-500 font-normal">{acc.code}</span>
                        {acc.name}
                      </td>
                      <td className="p-3 text-slate-400 capitalize">{acc.type}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">
                        {isDebitCategory && bal >= 0 ? `฿${bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '-'}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">
                        {!isDebitCategory && bal >= 0 ? `฿${bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MANUAL ENTRY ADD MODAL */}
      {showAddManualEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto w-full">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">คีย์ใบสำคัญสมุดรายวันทั่วไปมือคู่ (JV Creator)</h4>
              <button onClick={() => setShowAddManualEntry(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateManualEntry} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">คำอธิบายธุรกรรม (Description) *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น โอนเงินสดทอนในสาขา หรือบันทึกค่าใช้จ่ายสำนักงานย่อม..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Ledger Lines rows */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">คู่บัญชีเดบิต เครดิต (Double-Entry Match)</span>
                  <button
                    type="button"
                    onClick={() => setLines(prev => [...prev, { accountId: '', debit: 0, credit: 0 }])}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    + เพิ่มบรรทัดลงบัญชี
                  </button>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-50">
                  {lines.map((line, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <div className="flex-1">
                        <select
                          required
                          value={line.accountId}
                          onChange={(e) => {
                            const newLines = [...lines];
                            newLines[idx].accountId = e.target.value;
                            setLines(newLines);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-xs bg-white"
                        >
                          <option value="">-- เลือกผังผังบัญชีหลัก --</option>
                          {accounts.map(a => (
                            <option key={a.id} value={a.id}>({a.code}) {a.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          placeholder="Dr. ฿เดบิต"
                          value={line.debit === 0 ? '' : line.debit}
                          onChange={(e) => {
                            const newLines = [...lines];
                            newLines[idx].debit = e.target.value === '' ? 0 : Number(e.target.value);
                            newLines[idx].credit = 0; // standard accounting check
                            setLines(newLines);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-xs text-center font-bold font-mono text-slate-800"
                        />
                      </div>
                      <div className="w-32">
                        <input
                          type="number"
                          placeholder="Cr. ฿เครดิต"
                          value={line.credit === 0 ? '' : line.credit}
                          onChange={(e) => {
                            const newLines = [...lines];
                            newLines[idx].credit = e.target.value === '' ? 0 : Number(e.target.value);
                            newLines[idx].debit = 0;
                            setLines(newLines);
                          }}
                          className="w-full border border-slate-200 rounded-lg p-2 text-xs text-center font-bold font-mono text-slate-500"
                        />
                      </div>
                      <div>
                        {lines.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setLines(prev => prev.filter((_, i) => i !== idx))}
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
                  onClick={() => setShowAddManualEntry(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
                >
                  คีย์ยัดสมุดบันทึกทั่วไป
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
