import { useState, useEffect } from 'react';
import { Mail, RefreshCw, Copy, Inbox, ShieldCheck, Edit3 } from 'lucide-react';
import { getDomains, createAccount, getToken, getMessages } from '../lib/mailapi';
import { MailMessage } from '../types';
import { motion, AnimatePresence } from 'motion/react';

export default function MailPanel() {
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [messages, setMessages] = useState<MailMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [availableDomains, setAvailableDomains] = useState<{id: string; domain: string}[]>([]);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [customUsername, setCustomUsername] = useState('');
  const [customDomain, setCustomDomain] = useState('');

  useEffect(() => {
    const savedAddress = localStorage.getItem('rimuru_mail_addr');
    const savedToken = localStorage.getItem('rimuru_mail_token');
    if (savedAddress && savedToken) {
      setAddress(savedAddress);
      setToken(savedToken);
      fetchMail(savedToken);
    }

    getDomains().then(data => {
      if (data['hydra:member']) {
         setAvailableDomains(data['hydra:member']);
         if (data['hydra:member'].length > 0) {
            setCustomDomain(data['hydra:member'][0].domain);
         }
      }
    }).catch(e => console.error("Could not fetch domains", e));
  }, []);

  const generateMail = async () => {
    setIsLoading(true);
    setError('');
    setIsCustomizing(false);
    try {
      let domain = customDomain;
      if (!domain) {
        const data = await getDomains();
        if (!data['hydra:member'] || data['hydra:member'].length === 0) throw new Error("No domains available");
        domain = data['hydra:member'][0].domain;
      }
      
      const user = 'rimuru_' + Math.random().toString(36).substring(2, 8);
      const email = `${user}@${domain}`;
      const pw = Math.random().toString(36).substring(2, 12);
      
      await createAccount(email, pw);
      const tokenData = await getToken(email, pw);
      
      setAddress(email);
      setPassword(pw);
      setToken(tokenData.token);
      
      localStorage.setItem('rimuru_mail_addr', email);
      localStorage.setItem('rimuru_mail_token', tokenData.token);
      
      setMessages([]);
    } catch (e: any) {
      setError(e.message || "Gagal membuat email");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomMail = async () => {
    if (!customUsername || !customDomain) return;
    setIsLoading(true);
    setError('');
    const email = `${customUsername}@${customDomain}`;
    const pw = Math.random().toString(36).substring(2, 12);
    try {
      await createAccount(email, pw);
      const tokenData = await getToken(email, pw);
      setAddress(email);
      setPassword(pw);
      setToken(tokenData.token);
      localStorage.setItem('rimuru_mail_addr', email);
      localStorage.setItem('rimuru_mail_token', tokenData.token);
      setMessages([]);
      setIsCustomizing(false);
      setCustomUsername('');
    } catch (e: any) {
      setError(e.message || "Gagal membuat email (Mungkin username sudah terpakai)");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMail = async (currentToken = token) => {
    if (!currentToken) return;
    setIsLoading(true);
    try {
      const data = await getMessages(currentToken);
      setMessages(data['hydra:member'] || []);
    } catch (e) {
      setError("Gagal mengambil pesan");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full p-4 md:p-6 max-w-4xl mx-auto w-full">
      <div className="mb-6 bg-[#112240] p-6 rounded-3xl border border-[#233554] shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#64FFDA]/5 blur-[80px] rounded-full pointer-events-none" />
        
        <h2 className="text-xl md:text-2xl font-bold flex items-center gap-3 text-[#64FFDA] mb-4">
          <Mail size={24} />
          Temp Mail
        </h2>
        <p className="text-[15px] text-[#8892B0] mb-6 max-w-2xl leading-relaxed">
          Butuh email sementara buat verifikasi? Gunakan alamat di bawah ini. Pesan akan masuk otomatis setelah kamu menggunakannya.
        </p>

        {address ? (
          <div className="flex flex-col gap-5 relative z-10">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 flex items-center justify-between bg-[#0A192F] border border-[#233554] p-2 pl-5 rounded-2xl focus-within:border-[#64FFDA]/50 transition-colors shadow-inner">
                <span className="font-mono text-[#64FFDA] font-medium text-[15px] md:text-lg truncate max-w-[200px] sm:max-w-xs">{address}</span>
                <button 
                  onClick={handleCopy}
                  className="bg-[#233554] hover:bg-[#233554]/80 text-[#CCD6F6] p-3 rounded-xl transition-colors flex items-center gap-2 shrink-0"
                >
                  <Copy size={18} />
                  <span className="text-sm font-medium hidden sm:inline">{copied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
              <button 
                onClick={() => fetchMail()}
                disabled={isLoading}
                className="bg-[#233554] text-[#64FFDA] hover:bg-[#233554]/80 border border-[#233554] font-medium py-4 px-8 rounded-2xl transition-all flex items-center justify-center gap-3 shrink-0"
              >
                <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
            
            <AnimatePresence mode="wait">
              {isCustomizing ? (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="flex flex-col gap-4 mt-2 bg-[#0A192F] p-5 rounded-2xl border border-[#233554] max-w-xl">
                    <h3 className="text-[#CCD6F6] font-medium text-sm">Ganti Email Baru (Akses email saat ini akan hilang)</h3>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-[2]">
                        <input type="text" value={customUsername} onChange={(e) => setCustomUsername(e.target.value.replace(/[^a-z0-9_.-]/gi, ''))} className="w-full bg-[#112240] border border-[#233554] text-[#CCD6F6] px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-[#64FFDA]" placeholder="username_kustom" />
                      </div>
                      <div className="hidden sm:flex items-center justify-center text-[#8892B0] font-mono">@</div>
                      <div className="flex-[3]">
                        <select value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} className="w-full bg-[#112240] border border-[#233554] text-[#CCD6F6] px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-[#64FFDA]">
                          {availableDomains.map(d => (
                            <option key={d.id} value={d.domain}>@{d.domain}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-1">
                      <button onClick={handleCustomMail} disabled={isLoading || !customUsername} className="flex-1 bg-[#64FFDA] text-[#0A192F] font-semibold py-2.5 rounded-xl transition-opacity hover:opacity-90 disabled:opacity-50">
                        {isLoading ? "Memproses..." : "Buat & Ganti Email"}
                      </button>
                      <button onClick={() => {setIsCustomizing(false); setError('');}} disabled={isLoading} className="flex-1 bg-transparent border border-[#233554] text-[#CCD6F6] font-medium py-2.5 rounded-xl hover:bg-[#233554]/50 transition-colors">
                        Batal
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                  <button onClick={() => setIsCustomizing(true)} className="text-sm font-medium text-[#8892B0] hover:text-[#64FFDA] transition-colors self-start flex items-center gap-2">
                     <Edit3 size={16} /> Ganti Email
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col gap-4 max-w-xl">
             {isCustomizing ? (
                <div className="flex flex-col gap-4 bg-[#0A192F] p-5 rounded-2xl border border-[#233554]">
                  <h3 className="text-[#CCD6F6] font-medium text-sm">Buat Email Kustom</h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-[2]">
                      <input type="text" value={customUsername} onChange={(e) => setCustomUsername(e.target.value.replace(/[^a-z0-9_.-]/gi, ''))} className="w-full bg-[#112240] border border-[#233554] text-[#CCD6F6] px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-[#64FFDA]" placeholder="username" />
                    </div>
                    <div className="hidden sm:flex items-center justify-center text-[#8892B0] font-mono">@</div>
                    <div className="flex-[3]">
                      <select value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} className="w-full bg-[#112240] border border-[#233554] text-[#CCD6F6] px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-[#64FFDA]">
                        {availableDomains.map(d => (
                          <option key={d.id} value={d.domain}>@{d.domain}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 mt-1">
                    <button onClick={handleCustomMail} disabled={isLoading || !customUsername} className="flex-1 bg-[#64FFDA] text-[#0A192F] font-semibold py-2.5 rounded-xl transition-opacity hover:opacity-90 disabled:opacity-50">
                      {isLoading ? "Memproses..." : "Teruskan"}
                    </button>
                    <button onClick={() => {setIsCustomizing(false); setError('');}} disabled={isLoading} className="flex-1 bg-transparent border border-[#233554] text-[#CCD6F6] font-medium py-2.5 rounded-xl hover:bg-[#233554]/50 transition-colors">
                      Batal
                    </button>
                  </div>
                </div>
             ) : (
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={generateMail}
                    disabled={isLoading}
                    className="bg-[#64FFDA] text-[#0A192F] font-medium py-3.5 px-8 rounded-2xl hover:bg-[#64FFDA]/80 transition-all flex items-center justify-center gap-3 w-fit"
                  >
                    {isLoading ? <RefreshCw size={20} className="animate-spin" /> : <ShieldCheck size={20} />}
                    Acak Otomatis
                  </button>
                  <button 
                    onClick={() => setIsCustomizing(true)}
                    disabled={isLoading}
                    className="bg-[#233554] text-[#64FFDA] hover:bg-[#233554]/80 border border-[#233554] font-medium py-3.5 px-8 rounded-2xl transition-all flex items-center justify-center gap-3 w-fit"
                  >
                    <Edit3 size={18} /> Ganti Kustom
                  </button>
                </div>
             )}
          </div>
        )}
        {error && <p className="text-red-400 text-sm mt-4 relative z-10">{error}</p>}
      </div>

      <div className="flex-1 bg-[#112240] rounded-3xl border border-[#233554] shadow-sm flex flex-col overflow-hidden">
        <div className="p-5 border-b border-[#233554] flex justify-between items-center bg-[#0A192F]">
           <h3 className="font-semibold text-[#CCD6F6] flex items-center gap-2 text-lg">
             <Inbox size={20} className="text-[#64FFDA]" /> 
             Kotak Masuk
           </h3>
           <span className="text-sm font-medium bg-[#0A192F] text-[#64FFDA] px-4 py-1.5 rounded-full border border-[#64FFDA]/20">
             {messages.length} Pesan
           </span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          <AnimatePresence>
            {messages.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-[#8892B0] gap-4">
                <div className="w-20 h-20 rounded-full bg-[#233554] flex items-center justify-center shadow-inner">
                  <Inbox size={32} className="opacity-50 text-[#64FFDA]" />
                </div>
                <p className="font-medium text-[15px]">Kotak masuk masih kosong.</p>
              </motion.div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((msg, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={msg.id} 
                    className="bg-[#0A192F] p-5 rounded-2xl border border-[#233554] hover:border-[#64FFDA]/50 transition-colors cursor-default"
                  >
                    <div className="flex justify-between items-start mb-3 gap-4">
                      <h4 className="font-bold text-[#CCD6F6] text-lg leading-tight">{msg.subject || "(Tanpa Judul)"}</h4>
                      <span className="text-xs font-medium text-[#8892B0] whitespace-nowrap bg-[#233554] px-3 py-1 rounded-md">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-sm text-[#64FFDA] mb-3 font-medium bg-[#64FFDA]/10 w-fit px-3 py-1.5 rounded-lg border border-[#64FFDA]/20">
                      Dari: {msg.from.address}
                    </div>
                    <p className="text-[15px] text-[#8892B0] line-clamp-3 leading-relaxed">{msg.intro}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
