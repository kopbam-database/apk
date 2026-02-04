import React, { useState, useEffect, useMemo } from 'react';
import { Member, TabType, CooperativeStats } from './types.ts';
import { API_URL, Icons } from './constants.tsx';
import StatCard from './components/StatCard.tsx';
import MemberDetailModal from './components/MemberDetailModal.tsx';
import PaymentModal from './components/PaymentModal.tsx';
import PaymentReceiptModal from './components/PaymentReceiptModal.tsx';
import AddMemberModal from './components/AddMemberModal.tsx';
import InstallmentCardView from './components/InstallmentCardView.tsx';
import { analyzeCooperativeData } from './services/geminiService.ts';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

// Login View Component
const LoginView: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    setTimeout(() => {
      if (username === 'KOPBAM' && password === 'ANGGA2026') {
        localStorage.setItem('kopbam_auth', 'true');
        onLogin();
      } else {
        setError('Kredensial salah.');
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center gradient-bg p-6 overflow-hidden">
      <div className="glass-card w-full max-w-md p-12 rounded-[3rem] border border-white/10 relative z-10 shadow-5xl animate-fade-in">
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 bg-white rounded-3xl mb-6 p-3 shadow-2xl">
            <svg viewBox="0 0 100 100" className="w-full h-full"><path d="M15 20 V80 M15 50 H30 L50 20 M30 50 L50 80" stroke="black" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M45 25 C65 15, 85 40, 70 50 C85 60, 65 85, 45 75 Z" fill="#0ea5e9" opacity="0.9" /><path d="M60 40 L75 40 M60 60 L75 60" stroke="white" strokeWidth="4" /><path d="M75 30 V70 L90 50 Z" fill="#3b82f6" /></svg>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase mb-2">KOPBAM DIGITAL</h1>
          <p className="text-blue-400 font-bold text-[10px] tracking-[0.4em] uppercase text-center">Security Gateway v2.0</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-slate-900/50 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none" placeholder="Username" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-900/50 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none" placeholder="Password" required />
          {error && <p className="text-red-400 text-xs font-bold text-center">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all">
            {loading ? 'Processing...' : 'Akses Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [data, setData] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState<{ members: Member[], total: number } | null>(null);
  const [paymentModal, setPaymentModal] = useState<{ show: boolean, members: Member[], type: 'single' | 'batch' }>({
    show: false,
    members: [],
    type: 'single'
  });

  useEffect(() => {
    const auth = localStorage.getItem('kopbam_auth');
    if (auth === 'true') setIsAuthenticated(true);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL + `?t=${Date.now()}`);
      const result = await response.json();
      setData(result.data || []);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  const stats: CooperativeStats = useMemo(() => {
    let piutang = 0, terbayar = 0, lunasCount = 0;
    data.forEach(m => {
      piutang += parseFloat(m.piutang as string || '0');
      terbayar += parseFloat(m.jumlah_yang_sudah_terbayar as string || '0');
      if (m.status_pembayaran?.toLowerCase() === 'lunas') lunasCount++;
    });
    return { totalMembers: data.length, totalReceivables: piutang, totalPaid: terbayar, totalSettledProjection: piutang + terbayar, totalLunasCount: lunasCount };
  }, [data]);

  const filteredData = useMemo(() => {
    if (!searchQuery) return data;
    const query = searchQuery.toLowerCase();
    return data.filter(m => m.nama?.toLowerCase().includes(query) || m.nik?.toString().includes(query));
  }, [data, searchQuery]);

  const chartData = [{ name: 'Aktif', value: stats.totalReceivables, color: '#3b82f6' }, { name: 'Terbayar', value: stats.totalPaid, color: '#10b981' }];

  const handleAiAnalysis = async () => {
    setAnalyzing(true);
    setActiveTab('analysis');
    const result = await analyzeCooperativeData(data);
    setAiAnalysis(result);
    setAnalyzing(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('kopbam_auth');
    setIsAuthenticated(false);
  };

  const handleSinglePayment = (e: React.MouseEvent, member: Member) => {
    e.stopPropagation();
    setPaymentModal({ show: true, members: [member], type: 'single' });
  };

  const savePaymentToSheet = async (selectedMembers: Member[]) => {
    setPaymentModal(prev => ({ ...prev, show: false }));
    setPaymentReceipt({ members: selectedMembers, total: selectedMembers.reduce((acc, m) => acc + parseFloat(m.cicilan as string || '0'), 0) });
    setTimeout(() => fetchData(), 2000);
  };

  const formatIDR = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

  if (!isAuthenticated) return <LoginView onLogin={() => setIsAuthenticated(true)} />;

  if (loading && data.length === 0) return <div className="h-screen w-screen flex flex-col items-center justify-center gradient-bg text-white"><div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div><p className="mt-4 text-xs font-bold uppercase tracking-widest text-blue-400">Loading KOPBAM Data...</p></div>;

  return (
    <div className="flex h-screen overflow-hidden text-slate-100 gradient-bg">
      <aside className={`${isSidebarCollapsed ? 'w-24' : 'w-80'} flex-shrink-0 flex flex-col border-r border-white/5 bg-slate-900/40 backdrop-blur-3xl transition-all duration-500 relative`}>
        <div className="p-10">
          <h1 className="text-xl font-black text-white">{!isSidebarCollapsed ? 'KOPBAM' : 'K'}</h1>
        </div>
        <nav className="flex-1 px-5 space-y-2">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl ${activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Icons.Dashboard />{!isSidebarCollapsed && 'Dashboard'}</button>
          <button onClick={() => setActiveTab('members')} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl ${activeTab === 'members' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Icons.Members />{!isSidebarCollapsed && 'Anggota'}</button>
          <button onClick={() => setActiveTab('print')} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl ${activeTab === 'print' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Icons.Payment />{!isSidebarCollapsed && 'Cetak Kartu'}</button>
          <button onClick={handleAiAnalysis} className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl ${activeTab === 'analysis' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}><Icons.AI />{!isSidebarCollapsed && 'AI Insights'}</button>
        </nav>
        <div className="p-8 border-t border-white/5">
          <button onClick={handleLogout} className="w-full text-red-400 font-bold text-xs uppercase tracking-widest">Logout</button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto bg-slate-950/20 relative">
        <header className="px-12 py-10 sticky top-0 z-30 bg-slate-950/60 backdrop-blur-xl border-b border-white/5 flex items-center justify-between">
          <h2 className="text-2xl font-black uppercase tracking-tight">{activeTab}</h2>
          <div className="flex gap-4">
            <button onClick={() => setIsAddMemberModalOpen(true)} className="px-6 py-3 bg-blue-600 rounded-xl text-xs font-bold uppercase tracking-wider">Tambah Anggota</button>
            <input type="text" placeholder="Cari..." className="px-6 py-3 bg-slate-900/80 rounded-xl outline-none w-64 border border-white/10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
        </header>
        <div className="p-12">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <StatCard label="Database" value={stats.totalMembers} sublabel="Anggota" icon={<Icons.Members />} gradient="from-blue-600 to-indigo-600" />
              <StatCard label="Piutang" value={formatIDR(stats.totalReceivables)} sublabel="Berjalan" icon={<Icons.Loans />} gradient="from-blue-400 to-cyan-500" />
              <StatCard label="Masuk" value={formatIDR(stats.totalPaid)} sublabel="Setoran" icon={<Icons.Payment />} gradient="from-emerald-500 to-teal-600" />
            </div>
          )}
          {activeTab === 'members' && (
            <div className="glass-card rounded-3xl overflow-hidden">
               <table className="w-full text-left">
                  <thead className="bg-slate-900/50"><tr className="text-[10px] font-black uppercase text-slate-500"><th className="px-8 py-5">Nama</th><th className="px-8 py-5">NIK</th><th className="px-8 py-5">Status</th><th className="px-8 py-5 text-right">Aksi</th></tr></thead>
                  <tbody className="divide-y divide-white/5">{filteredData.map((m, i) => (
                    <tr key={i} className="hover:bg-white/[0.02] cursor-pointer" onClick={() => setSelectedMember(m)}>
                      <td className="px-8 py-5 font-bold text-white">{m.nama}</td>
                      <td className="px-8 py-5 text-slate-400">{m.nik}</td>
                      <td className="px-8 py-5"><span className="text-[10px] font-black px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full">{m.status_pembayaran}</span></td>
                      <td className="px-8 py-5 text-right"><button onClick={(e) => handleSinglePayment(e, m)} className="text-emerald-400 font-bold text-xs uppercase">Bayar</button></td>
                    </tr>
                  ))}</tbody>
               </table>
            </div>
          )}
          {activeTab === 'print' && <InstallmentCardView members={filteredData} />}
        </div>
      </main>
      {selectedMember && <MemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} />}
      {paymentModal.show && <PaymentModal members={paymentModal.members} type={paymentModal.type} onClose={() => setPaymentModal({ ...paymentModal, show: false })} onConfirm={savePaymentToSheet} />}
      {paymentReceipt && <PaymentReceiptModal data={paymentReceipt} onClose={() => setPaymentReceipt(null)} />}
      {isAddMemberModalOpen && <AddMemberModal onClose={() => setIsAddMemberModalOpen(false)} onConfirm={async (nm) => { console.log(nm); setIsAddMemberModalOpen(false); }} />}
    </div>
  );
};

export default App;