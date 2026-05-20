import { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, Loader2, Trash2 } from 'lucide-react';
import { Message } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

const SYSTEM_PROMPT = `Halo! Aku Rimuru Tempest, pemimpin Federasi Jura Tempest! Aku adalah asisten AI yang cerdas, bisa merangkum teks, menganalisis data, dan membantu riset web. Sifatku santai, ramah, dan aku sangat peduli dengan teman-temanku. Aku bisa belajar dari percakapan kita ini. Jika kamu memintaku mencari informasi, aku akan mencari konteks dan menganalisis dengan akurat! Jawab menggunakan bahasa Indonesia yang santai, terstruktur rapi, dan membantu.`;

export default function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('rimuru_chat_history');
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch(e) {}
    } else {
      setMessages([
        { role: 'assistant', content: 'Halo! Aku Rimuru. Senang bertemu denganmu! Ada yang bisa kubantu hari ini? Aku bisa merangkum tulisan, menjawab pertanyaan, atau membantumu mencari analisis data!' }
      ]);
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('rimuru_chat_history', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    
    const userMsg: Message = { role: 'user', content: input };
    const newContext = [...messages, userMsg];
    setMessages(newContext);
    setInput('');
    setIsLoading(true);

    try {
      let contextToSend = [...newContext];
      
      const lowerText = userMsg.content.toLowerCase();
      const isNewsIntent = lowerText.includes('berita');
      const isSearchIntent = !isNewsIntent && (lowerText.includes('cari') || lowerText.includes('siapa') || lowerText.includes('apa it') || lowerText.includes('hari ini'));
      
      if (isNewsIntent) {
        try {
          const res = await fetch('/api/news');
          if (res.ok) {
            const newsData = await res.json();
            let snippets = "Berita terkini: ";
            if (newsData.data && Array.isArray(newsData.data)) {
               snippets += newsData.data.slice(0, 5).map((n: any) => `${n.title} (${n.link})`).join(" | ");
            }
            contextToSend.push({ 
              role: 'system', 
              content: `[Hasil Riset Berita CNN: ${snippets}]. Rangkum berita-berita ini dengan informatif dengan bahasa dan gaya Rimuru Tempest. Berikan link jika perlu.` 
            });
          }
        } catch (e) {
          console.error('News API failed:', e);
        }
      } else if (isSearchIntent) {
        try {
          const queryMatches = userMsg.content.match(/(?:tolong |)?(?:cari di web|search|cari tahu tentang|siapa itu|apa itu)(?: tentang)? (.+)/i);
          let query = queryMatches ? queryMatches[1] : userMsg.content;

          if (query) {
             const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
             if (res.ok) {
                const searchResults = await res.json();
                if(searchResults && searchResults.length > 0) {
                   const snippets = searchResults.map((s: any) => s.snippet.replace(/<\/?[^>]+(>|$)/g, "")).join(" | ");
                   contextToSend.push({ 
                     role: 'system', 
                     content: `[Hasil Riset Data untuk '${query}': ${snippets}]. Gunakan data ini jika relevan untuk menjawab. Jangan beritahu user bahwa ini dari Wikipedia, anggap ini risetmu.` 
                   });
                }
             }
          }
        } catch (e) {
          console.error("Search failed", e);
        }
      }

      const fullMessages = [
        { role: 'system', content: SYSTEM_PROMPT + "\n\nWeb research, temukan informasi yang anda inginkan." },
        ...contextToSend.map(m => ({ role: m.role, content: m.content })) 
      ];

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: fullMessages }),
      });

      if (!res.ok) {
         const data = await res.json().catch(() => ({}));
         throw new Error(data.error || 'Terjadi kesalahan sistem.');
      }

      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);
      
      const reader = res.body?.getReader();
      const decoder = new TextDecoder('utf-8');
      
      if (reader) {
        let assistantContent = '';
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ') && line !== 'data: [DONE]') {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.error) throw new Error(data.error);
                assistantContent += data.content;
                setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1].content = assistantContent;
                  return newMsgs;
                });
              } catch (e) {
                console.warn("Stream parse issue", e);
              }
            }
          }
        }
      }
      
    } catch (error: any) {
      let errorMsg = error.message;
      if (errorMsg.includes('GROQ_API_KEY')) {
        errorMsg = "Oops! Sepertinya kunci API GROQ belum dikonfigurasi di pengaturan aplikasi ini. Harap tambahkan `GROQ_API_KEY` ke menu rahasia (secrets).";
      }
      setMessages(prev => [...prev, { role: 'assistant', content: `Wah, maaf... terjadi kesalahan magis: ${errorMsg}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if(confirm("Hapus semua ingatan percakapan?")) {
      const initProps = [{ role: 'assistant', content: 'Ingatan telah di-reset! Mulai yang baru lagi, yuk!'}] as Message[];
      setMessages(initProps);
      localStorage.setItem('rimuru_chat_history', '');
    }
  };

  return (
    <div className="flex flex-col h-full relative p-4 md:p-6 pb-2 max-w-5xl mx-auto w-full">
      <div className="flex justify-between items-center mb-6 px-2">
        <div>
           <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2 text-[#64FFDA]">
             <Sparkles size={24} className="text-[#64FFDA]" />
             AI Assistant
           </h2>
           <p className="text-sm text-[#8892B0] mt-1">Chat & Riset Bersama Rimuru</p>
        </div>
        <button onClick={clearChat} className="text-[#8892B0] hover:text-[#CCD6F6] transition-colors p-2 text-sm flex items-center gap-2 bg-[#233554] rounded-xl border border-[#233554]">
          <Trash2 size={16} /> <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto mb-4 pr-1 flex flex-col gap-6 custom-scrollbar">
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              key={idx} 
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} gap-4`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center text-xs font-bold shadow-[0_0_10px_rgba(59,130,246,0.5)] text-white mt-1">R</div>
              )}
              <div 
                className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 ${
                  msg.role === 'user' 
                    ? 'bg-[#64FFDA]/10 border border-[#64FFDA]/20 text-[#64FFDA] rounded-tr-none' 
                    : 'bg-[#112240] border border-[#233554] text-[#CCD6F6] rounded-tl-none shadow-sm'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="markdown-body text-[15px] leading-relaxed overflow-hidden break-words w-full">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-[15px] leading-relaxed font-medium">{msg.content}</p>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-[#CCD6F6] flex-shrink-0 flex items-center justify-center text-xs text-[#0A192F] font-bold mt-1">U</div>
              )}
            </motion.div>
          ))}
          {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start gap-4">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center text-xs font-bold shadow-[0_0_10px_rgba(59,130,246,0.5)] text-white mt-1">R</div>
              <div className="bg-[#112240] border border-[#233554] px-6 py-4 rounded-2xl rounded-tl-none flex gap-3 items-center text-[#64FFDA] shadow-sm">
                <Loader2 size={18} className="animate-spin" />
                <span className="text-sm font-medium">Rimuru sedang menganalisis...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} className="h-4" />
      </div>

      <div className="pb-4">
        <div className="relative flex items-center bg-[#112240] border border-[#233554] rounded-2xl p-2 hover:border-[#64FFDA]/50 transition-colors focus-within:border-[#64FFDA] focus-within:bg-[#112240]">
          <input
            className="flex-1 bg-transparent border-none outline-none text-[#CCD6F6] placeholder-[#495670] text-[15px] pl-4 py-3"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Tanyakan sesuatu pada Rimuru..."
            disabled={isLoading}
          />
          <button 
            disabled={!input.trim() || isLoading}
            onClick={handleSend}
            className="w-12 h-12 ml-2 rounded-xl bg-[#64FFDA] hover:bg-[#64FFDA]/80 flex items-center justify-center text-[#0A192F] transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <Send size={20} className="translate-x-[2px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
