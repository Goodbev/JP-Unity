import React, { useState } from 'react';
import { User, Branch, DocumentPrefix } from '../types';
import { Plus, Users, Settings, Landmark, Eye, ShieldAlert, KeyRound, Save, Edit, Trash2, Database, RotateCcw, RefreshCw } from 'lucide-react';
import { initialBranches, initialUsers, initialDocumentPrefixes } from '../initialData';

interface SettingsSectionProps {
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  branches: Branch[];
  setBranches: React.Dispatch<React.SetStateAction<Branch[]>>;
  prefixes: DocumentPrefix[];
  setPrefixes: React.Dispatch<React.SetStateAction<DocumentPrefix[]>>;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  currentUser: string;
  setCurrentUser: (user: string) => void;
  addSyncLog?: (docType: string, docNo: string, tabName: string, status: 'Success' | 'Failed', message: string) => void;
  onBackup?: () => void;
  onRestore?: () => void;
  onLocalResync?: (moduleName: string) => void;
}

export default function SettingsSection({
  users,
  setUsers,
  branches,
  setBranches,
  prefixes,
  setPrefixes,
  activeBranchId,
  setActiveBranchId,
  currentUser,
  setCurrentUser,
  addSyncLog,
  onBackup,
  onRestore,
  onLocalResync
}: SettingsSectionProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'branches' | 'prefix'>('users');

  // Modals / Creating Forms
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddBranch, setShowAddBranch] = useState(false);

  // User form
  const [usrName, setUsrName] = useState('');
  const [usrUser, setUsrUser] = useState('');
  const [usrRole, setUsrRole] = useState<'Admin' | 'Manager' | 'Staff'>('Staff');
  const [usrBranchId, setUsrBranchId] = useState('');

  // Branch form
  const [brCode, setBrCode] = useState('');
  const [brName, setBrName] = useState('');
  const [brAddress, setBrAddress] = useState('');
  const [brPhone, setBrPhone] = useState('');
  const [brCompanyName, setBrCompanyName] = useState('');
  const [brTaxId, setBrTaxId] = useState('');
  const [brVatRate, setBrVatRate] = useState<number>(7);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);

  const [isResyncing, setIsResyncing] = useState(false);

  const handleLocalResync = () => {
    setIsResyncing(true);
    if (onLocalResync) {
      setTimeout(() => {
        setIsResyncing(false);
        onLocalResync('settings');
      }, 300);
    } else {
      // 1. (ทุบ State) สั่งรีเซ็ตตัวแปร State ทั้งหมดบนหน้าจอให้กลายเป็นค่าว่างหรือ Array ว่างทันทีเด็ดขาด
      setBranches([]);
      setUsers([]);
      setPrefixes([]);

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
      localStorage.setItem('_jp_force_supabase_pull', 'settings');
      
      setTimeout(() => {
        setIsResyncing(false);
      }, 450);
    }
  };

  // Prefix inputs in local view state
  const currentPrefixObj = prefixes.find(p => p.branchId === activeBranchId) || prefixes[0];
  const [quotationPrefix, setQuotationPrefix] = useState(currentPrefixObj.quotationPrefix);
  const [invoicePrefix, setInvoicePrefix] = useState(currentPrefixObj.invoicePrefix);
  const [poPrefix, setPoPrefix] = useState(currentPrefixObj.poPrefix);
  const [productionPrefix, setProductionPrefix] = useState(currentPrefixObj.productionPrefix);

  React.useEffect(() => {
    if (currentPrefixObj) {
      setQuotationPrefix(currentPrefixObj.quotationPrefix);
      setInvoicePrefix(currentPrefixObj.invoicePrefix);
      setPoPrefix(currentPrefixObj.poPrefix);
      setProductionPrefix(currentPrefixObj.productionPrefix);
    }
  }, [activeBranchId, currentPrefixObj]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usrName || !usrUser || !usrBranchId) return;

    const newUser: User = {
      id: `usr-${Date.now()}`,
      username: usrUser,
      name: usrName,
      role: usrRole,
      branchId: usrBranchId
    };

    setUsers(prev => [...prev, newUser]);
    setShowAddUser(false);

    setUsrName('');
    setUsrUser('');
    setUsrRole('Staff');
    setUsrBranchId('');
  };

  const startEditBranch = (b: Branch) => {
    setEditingBranchId(b.id);
    setBrCode(b.code);
    setBrName(b.name);
    setBrAddress(b.address);
    setBrPhone(b.phone);
    setBrCompanyName(b.companyName || '');
    setBrTaxId(b.taxId || '');
    setBrVatRate(b.vatRate || 7);
    setShowAddBranch(true);
  };

  const handleDeleteBranch = (id: string) => {
    const mainBranches = ['BB01', 'BB02', 'BB03'];
    if (mainBranches.includes(id)) {
      alert('กฎเหล็กทางบัญชี: ห้ามลบรหัสสาขาหลัก (BB01, BB02, BB03) เนื่องจากเป็นแกนผังโครงสร้างของทุกสาขาและการเชื่อมโยงข้อมูลผังบัญชี!');
      return;
    }
    const br = branches.find(b => b.id === id);
    if (!br) return;
    if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบสาขา ${br.name} (${br.code}) ออกจากระบบ? การเปลี่ยนแปลงนี้จะบันทึกลง Google Sheets และบอร์ดคอนโซลทันที`)) {
      setBranches(prev => prev.filter(b => b.id !== id));
      if (addSyncLog) {
        addSyncLog('ตั้งค่าสาขา', br.code, 'ตั้งค่าระบบ', 'Success', `ทำการลบรหัสที่ตั้งสาขา ${id} ออกจากระบบเรียบร้อย`);
      }
    }
  };

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brCode || !brName) return;

    if (editingBranchId) {
      setBranches(prev => prev.map(b => b.id === editingBranchId ? {
        ...b,
        code: brCode,
        name: brName,
        address: brAddress,
        phone: brPhone,
        companyName: brCompanyName,
        taxId: brTaxId,
        vatRate: brVatRate
      } : b));
      if (addSyncLog) {
        addSyncLog('ตั้งค่าสาขา', brCode, 'ตั้งค่าระบบ', 'Success', `ดัดแปลงข้อมูลองค์กร/รหัสที่ตั้งสาขา ${brName} ลงฐานคู่ขนาน Supabase+Sheets สำเร็จ`);
      }
      setEditingBranchId(null);
      setShowAddBranch(false);

      setBrCode('');
      setBrName('');
      setBrAddress('');
      setBrPhone('');
      setBrCompanyName('');
      setBrTaxId('');
      setBrVatRate(7);
      return;
    }

    const newBr: Branch = {
      id: `BB-${Date.now().toString().slice(-4)}`,
      code: brCode,
      name: brName,
      address: brAddress,
      phone: brPhone,
      companyName: brCompanyName || 'บริษัท คู๊ด เบฟเวอเรจ จำกัด',
      taxId: brTaxId || '0105563000123',
      vatRate: brVatRate || 7
    };

    setBranches(prev => [...prev, newBr]);

    // Populate initial prefixes for this new branch!
    const newPrefix: DocumentPrefix = {
      branchId: newBr.id,
      quotationPrefix: `QT-${brCode}-`,
      invoicePrefix: `INV-${brCode}-`,
      poPrefix: `PO-${brCode}-`,
      productionPrefix: `PR-${brCode}-`,
      journalPrefix: `JV-${brCode}-`
    };

    setPrefixes(prev => [...prev, newPrefix]);
    if (addSyncLog) {
      addSyncLog('ตั้งค่าสาขา', brCode, 'ตั้งค่าระบบ', 'Success', `ลงทะเบียนสถาปนาสาขาใหม่ ${brName} เข้าสู่เครือกระสุนบัญชีประสาน Sheets เรียบร้อย`);
    }
    setShowAddBranch(false);

    setBrCode('');
    setBrName('');
    setBrAddress('');
    setBrPhone('');
    setBrCompanyName('');
    setBrTaxId('');
    setBrVatRate(7);
  };

  const handleSavePrefixes = (e: React.FormEvent) => {
    e.preventDefault();
    setPrefixes(prev => prev.map(p => p.branchId === activeBranchId ? {
      ...p,
      quotationPrefix,
      invoicePrefix,
      poPrefix,
      productionPrefix
    } : p));
    alert('บันทึกคำแนะนำเลขเอกสารแนะนำสำเร็จ!');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900 text-slate-300 rounded-xl p-6 relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 opacity-5 translate-x-12 -translate-y-6">
          <Settings size={200} className="text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-2">
          <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2.5 py-1 rounded-md font-bold tracking-wide uppercase border border-indigo-550/20">
            ERP Control Settings
          </span>
          <h2 className="text-xl md:text-2xl font-bold font-sans text-white">จัดการระบบผู้ใช้เเละรหัสสาขา (HQ Config)</h2>
          <p className="text-slate-400 text-xs max-w-xl leading-relaxed">
            กำหนดสิทธิ์การมองเห็น รายบุคคลพนักงาน สิทธิ์เข้าถึงเมนูย่อย จัดการเพิ่มลดผู้ใช้งาน 
            รวมถึงตั้งค่าฟอร์แมตรหัสหัวบิลและที่อยู่จัดพิมพ์สลิปครบครัน
          </p>
        </div>
      </div>

      {/* QUICK DELEGATION DROPDOWN FOR DEVELOPER PLAYGROUND */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="text-xs font-bold text-slate-700 block mb-1">🎮 แถบคอนโซลแอดมิน (เปลี่ยนตัวตนคุยสายสาขา):</span>
          <div className="flex gap-2">
            <select
              value={currentUser}
              onChange={(e) => {
                const u = e.target.value;
                setCurrentUser(u);
                // Auto switch branch matching user!
                const matchedUserObj = users.find(usr => usr.name === u);
                if (matchedUserObj) setActiveBranchId(matchedUserObj.branchId);
              }}
              className="border bg-white border-slate-300 rounded-lg py-1 px-3 text-xs text-slate-800 font-semibold cursor-pointer"
            >
              {users.map(u => (
                <option key={u.id} value={u.name}>👤 คุยในฐานะ: {u.name} ({u.role})</option>
              ))}
            </select>
            <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-lg text-xs font-bold flex items-center">
              สาขาปัจจุบัน: {branches.find(b => b.id === activeBranchId)?.name}
            </span>
          </div>
        </div>
        <p className="text-[11px] text-slate-400 max-w-sm">
          * ระบบ ERP สาขานี้จะกรองเอกสาร และตัดสต็อกของสาขาตามสิทธิ์คนทำงาน ช่วยจัดระบบสิทธิ์ได้ราบรื่น
        </p>
      </div>

      {/* DB maintenance panel is moved to Module 8 (DbConnectionSection) */}

      {/* Sub tabs */}
      <div className="flex flex-wrap border-b border-slate-200 font-sans">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'users'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          7.1 จัดการผู้ใช้งาน (Users)
        </button>
        <button
          onClick={() => setActiveTab('branches')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'branches'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          7.2 จัดการสาขา (Branches)
        </button>
        <button
          onClick={() => setActiveTab('prefix')}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-[2px] cursor-pointer ${
            activeTab === 'prefix'
              ? 'border-indigo-650 text-indigo-650 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          7.3 รหัสเอกสารแนะนำ (Prefixes)
        </button>
      </div>

      {/* TAB CONTENT: USERS LIST */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">พนักงานร่วมระบบ ERP</h3>
              <p className="text-xs text-slate-500">บัญชีผู้ใช้ บทบาท และสาขาสังกัดรับผิดชอบ</p>
            </div>
            <button
              onClick={() => setShowAddUser(true)}
              className="bg-indigo-650 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus size={16} />
              เพิ่มพนักงานใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">บัญชีผู้ใช้</th>
                  <th className="p-3">ชื่อ-นามสกุลพนักงาน</th>
                  <th className="p-3">บทบาทระบบสิทธิ์</th>
                  <th className="p-3">สังกัดสาขาปฏิบัติงาน</th>
                  <th className="p-3">สถานะความปลอดภัย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {users.map((u) => {
                  const b = branches.find(br => br.id === u.branchId);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3 font-mono font-bold text-slate-900">{u.username}</td>
                      <td className="p-3 text-slate-800 font-semibold">{u.name}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                          u.role === 'Admin' ? 'bg-red-50 text-red-850' :
                          u.role === 'Manager' ? 'bg-indigo-50 text-indigo-850' :
                          'bg-slate-100 text-slate-800'
                        }`}>
                          {u.role === 'Admin' ? '👤 แอดมินใหญ่' : u.role === 'Manager' ? '👔 ผู้จัดการสาขา' : ' พนักงานปฏิบัติงาน'}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-700">{b?.name || '-'}</td>
                      <td className="p-3">
                        <span className="text-emerald-600 text-xs font-bold flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> ปลอดภัย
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

      {/* TAB CONTENT: 7.2 BRANCH MANAGEMENT */}
      {activeTab === 'branches' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">ผังสามสาขาในโรงงานและหน้าร้าน (Branches)</h3>
              <p className="text-xs text-slate-500">จัดการข้อมูลที่อยู่อย่างละเอียด เพื่อพิมพ์และเซ็นหัวสลิปพรรณบิลแนะสินค้า</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleLocalResync}
                disabled={isResyncing}
                className="bg-sky-50 text-sky-750 font-bold border border-sky-200 px-4 py-2.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer hover:bg-sky-100 transition-all active:scale-95 disabled:opacity-70"
              >
                <RefreshCw size={13} className={isResyncing ? 'animate-spin' : ''} />
                🧼 ล้างความจำหน้าจอและซิงค์ใหม่
              </button>
              <button
                onClick={() => {
                  setEditingBranchId(null);
                  setBrCode('');
                  setBrName('');
                  setBrAddress('');
                  setBrPhone('');
                  setBrCompanyName('');
                  setBrTaxId('');
                  setBrVatRate(7);
                  setShowAddBranch(true);
                }}
                className="bg-indigo-650 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <Plus size={16} />
                เพิ่มที่ตั้งสาขาใหม่
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs uppercase font-semibold">
                  <th className="p-3">รหัสสารบัญ</th>
                  <th className="p-3">สัญลักษณ์</th>
                  <th className="p-3">ชื่อเรียกสาขา</th>
                  <th className="p-3">เบอร์โทรพิมพ์ติดต่อ</th>
                  <th className="p-3">ชื่อบริษัทจดทะเบียน</th>
                  <th className="p-3">เลขประจำตัวผู้เสียภาษี</th>
                  <th className="p-3">อัตราภาษีมูลค่าเพิ่ม</th>
                  <th className="p-3">พิกัดที่อยู่ที่ลงสมุดภาษี</th>
                  <th className="p-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {branches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-mono font-medium text-indigo-700">{b.id}</td>
                    <td className="p-3 font-mono font-bold text-slate-900">{b.code}</td>
                    <td className="p-3 text-slate-900 font-semibold">{b.name}</td>
                    <td className="p-3">{b.phone || '-'}</td>
                    <td className="p-3 text-xs font-medium text-slate-700">{b.companyName || '-'}</td>
                    <td className="p-3 font-mono text-xs">{b.taxId || '-'}</td>
                    <td className="p-3 text-xs font-mono">{b.vatRate || 7}%</td>
                    <td className="p-3 max-w-xs text-xs text-slate-500 truncate">{b.address}</td>
                    <td className="p-3 text-center space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => startEditBranch(b)}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-700 p-1 rounded text-xs cursor-pointer inline-flex items-center gap-1 transition-colors border border-amber-200 font-semibold"
                      >
                        <Edit size={12} /> แก้ไข
                      </button>
                      <button
                        onClick={() => handleDeleteBranch(b.id)}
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

      {/* TAB CONTENT: 7.3 PREFIX SETTINGS */}
      {activeTab === 'prefix' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-slate-850 text-lg">รหัสโครงสร้างเอกสารแนะนำ (Document Prefixes)</h3>
            <p className="text-xs text-slate-500">
              กำหนดคำขึ้นต้นฟอร์แมตอัตโนมัติ สำหรับสาขา: <span className="font-bold text-indigo-600">{branches.find(b => b.id === activeBranchId)?.name}</span>
            </p>
          </div>

          <form onSubmit={handleSavePrefixes} className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">รหัสต้นใบเสนอราคา (Quotation)</label>
                <input
                  type="text"
                  required
                  value={quotationPrefix}
                  onChange={(e) => setQuotationPrefix(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">รหัสบิลใบกำกับภาษี (Sales Invoice)</label>
                <input
                  type="text"
                  required
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">รหัสใบสั่งจัดจัดซื้อ (Purchase Order)</label>
                <input
                  type="text"
                  required
                  value={poPrefix}
                  onChange={(e) => setPoPrefix(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">รหัสประกอบใบสำคัญผลิต (Food Run PR)</label>
                <input
                  type="text"
                  required
                  value={productionPrefix}
                  onChange={(e) => setProductionPrefix(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 pt-4 flex justify-end">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 px-6 text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Save size={16} />
                บันทึกค่ารหัสเอกสารสาขา
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FORM: ADD USER */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">เพิ่มข้อมูลบุคลากรประจำระบบ ERP</h4>
              <button onClick={() => setShowAddUser(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อบัญชีผู้ใช้ (Username)</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น malee_staff"
                    value={usrUser}
                    onChange={(e) => setUsrUser(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อสลักบัตรพนักงาน</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น คุณมาลี มีลาภ"
                    value={usrName}
                    onChange={(e) => setUsrName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">สิทธิ์การดูแลระบบ</label>
                  <select
                    value={usrRole}
                    onChange={(e) => setUsrRole(e.target.value as 'Admin' | 'Manager' | 'Staff')}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white font-medium"
                  >
                    <option value="Staff">ระดับหน้าร้าน / Staff</option>
                    <option value="Manager">ผู้จัดการสายสาขา / Manager</option>
                    <option value="Admin">แอดมินองค์กร / Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลือกลงสังกัดคลังสาขา *</label>
                  <select
                    required
                    value={usrBranchId}
                    onChange={(e) => setUsrBranchId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-white"
                  >
                    <option value="">-- กรุณาเลือก --</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-550 cursor-pointer"
                >
                  ยลละ
                </button>
                <button
                  type="submit"
                  className="bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  อนุมัติผูกพนักงาน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM: ADD BRANCH */}
      {showAddBranch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-100 w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="font-bold text-slate-800 text-lg">
                {editingBranchId ? 'แก้ไขข้อมูลที่ตั้งสาขา' : 'เพิ่มรายละเอียดสถานที่ตั้งที่ทำการ (สาขาใหม่)'}
              </h4>
              <button onClick={() => setShowAddBranch(false)} className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer">×</button>
            </div>
            <form onSubmit={handleCreateBranch} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">สัญลักษณ์ย่อสาขา *</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    placeholder="เช่น HY"
                    value={brCode}
                    onChange={(e) => setBrCode(e.target.value.toUpperCase())}
                    className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อเรียกขานสาขา *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น สาขาหาดใหญ่สงขลา"
                    value={brName}
                    onChange={(e) => setBrName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ชื่อบริษัทนิติบุคคลจดทะเบียน</label>
                <input
                  type="text"
                  placeholder="เช่น บริษัท คู๊ด เบฟเวอเรจ จำกัด"
                  value={brCompanyName}
                  onChange={(e) => setBrCompanyName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">เลขประจำตัวผู้เสียภาษี (Tax ID)</label>
                  <input
                    type="text"
                    placeholder="เช่น 0105563000123"
                    value={brTaxId}
                    onChange={(e) => setBrTaxId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">อัตราภาษีมูลค่าเพิ่ม (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={brVatRate}
                    onChange={(e) => setBrVatRate(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">เบอร์โทรพิมพ์ติดต่อสาขานี้</label>
                <input
                  type="tel"
                  placeholder="เช่น 074-111-222"
                  value={brPhone}
                  onChange={(e) => setBrPhone(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">ที่พิมพ์ใบจัดสรรระเบียบภาษีหัวใบเสร็จ</label>
                <textarea
                  rows={2}
                  placeholder="กรอกพิกัดอย่างละเอียดที่ลงสมุดภาษี..."
                  value={brAddress}
                  onChange={(e) => setBrAddress(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-xs focus:border-indigo-500"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  {editingBranchId ? 'บันทึกการแก้ไข' : 'เพิ่มที่ตั้งสำเร็จ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
