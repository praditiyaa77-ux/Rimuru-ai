import { useState } from 'react';
import ChatPanel from './components/ChatPanel';
import MailPanel from './components/MailPanel';
import { Mail, MessageSquare, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'mail'>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex w-full h-screen bg-[#0A192F] text-[#E2E8F0] overflow-hidden font-sans">
      
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <motion.nav 
        className={`fixed md:relative z-50 flex flex-col w-64 h-full bg-[#112240] border-r border-[#233554] p-4 transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3 px-2 pt-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#64FFDA] to-[#48BB78] flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(100,255,218,0.4)]">
              <div className="w-5 h-3 bg-white/80 rounded-full"></div>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-300 to-cyan-400 tracking-tight">
              Rimuru AI
            </h1>
          </div>
          <button className="md:hidden text-[#8892B0] hover:text-[#CCD6F6]" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button 
            onClick={() => { setActiveTab('chat'); setSidebarOpen(false); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'chat' ? 'bg-[#233554] text-[#64FFDA] border border-[#64FFDA]/20' : 'text-[#8892B0] hover:bg-[#233554]/80 hover:text-[#CCD6F6] border border-transparent'}`}
          >
            <MessageSquare size={18} />
            <span className="font-medium text-sm">AI Chat</span>
          </button>
          <button 
            onClick={() => { setActiveTab('mail'); setSidebarOpen(false); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'mail' ? 'bg-[#233554] text-[#64FFDA] border border-[#64FFDA]/20' : 'text-[#8892B0] hover:bg-[#233554]/80 hover:text-[#CCD6F6] border border-transparent'}`}
          >
            <Mail size={18} />
            <span className="font-medium text-sm">Temp Mail</span>
          </button>
        </div>
      </motion.nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative isolate">
        <div className="absolute bottom-[-100px] right-[-100px] -z-10 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen" />

        <header className="md:hidden flex items-center p-4 border-b border-[#233554] bg-[#0A192F]/80 backdrop-blur-md z-10">
          <button onClick={() => setSidebarOpen(true)} className="text-[#8892B0] hover:text-[#CCD6F6] p-1">
            <Menu size={24} />
          </button>
          <div className="ml-4 font-semibold text-[#CCD6F6] flex items-center gap-2">
            {activeTab === 'chat' ? <MessageSquare size={16} className="text-[#64FFDA]" /> : <Mail size={16} className="text-[#64FFDA]" />}
            {activeTab === 'chat' ? 'AI Chat' : 'Temp Mail'}
          </div>
        </header>

        <div className="flex-1 overflow-hidden z-10">
          {activeTab === 'chat' ? <ChatPanel /> : <MailPanel />}
        </div>
      </main>
    </div>
  );
}
