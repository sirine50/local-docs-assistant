import { useState, useEffect } from 'react';
import { Compass, Sparkles, FolderOpen, ArrowUp, Check, AlertCircle, RefreshCcw, Sun, Moon, FileCode } from 'lucide-react';

export default App;

function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [serverOnline, setServerOnline] = useState(false);

  const [folderPath, setFolderPath] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState(null);

  const [query, setQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [askError, setAskError] = useState(null);

  const BACKEND_URL = 'http://127.0.0.1:8000';

  useEffect(() => {
    fetch(`${BACKEND_URL}/`)
      .then((res) => {
        if (res.ok) setServerOnline(true);
      })
      .catch(() => setServerOnline(false));
  }, []);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!folderPath.trim()) return;

    setIsScanning(true);
    setScanError(null);
    setScanResult(null);

    try {
      const res = await fetch(`${BACKEND_URL}/scan?folder_name=${encodeURIComponent(folderPath)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Could not read directory.');
      setScanResult(data);
      setServerOnline(true);
    } catch (err) {
      setScanError(err.message);
      setServerOnline(false);
    } finally {
      setIsScanning(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!query.trim() || isAsking) return;

    const activeQuery = query;
    setQuery('');
    setIsAsking(true);
    setAskError(null);

    try {
      const res = await fetch(`${BACKEND_URL}/ask?query=${encodeURIComponent(activeQuery)}`, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to fetch answer.');

      setConversations((prev) => [
        {
          question: data.query,
          file: data.best_match_file,
          score: data.similarity_score,
          chunk: data.context_chunk,
          answer: data.ollama_answer,
        },
        ...prev,
      ]);
      setServerOnline(true);
    } catch (err) {
      setAskError(err.message);
      setServerOnline(false);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className={`min-h-screen font-sans antialiased flex flex-col transition-colors duration-200 ${darkMode ? 'dark bg-[#080807] text-[#E8E6DF] selection:bg-[#2A2826]' : 'bg-[#FAF9F6] text-[#2C2A29] selection:bg-[#E3E1DA]'}`}>
      
      {/* Top Header */}
      <header className={`border-b backdrop-blur-md sticky top-0 z-20 px-8 py-4 flex items-center justify-between transition-colors duration-200 ${darkMode ? 'border-[#1f1d1b] bg-[#080807]/90' : 'border-[#E8E6DF] bg-[#FAF9F6]/90'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-md transition-colors ${darkMode ? 'bg-[#E8E6DF] text-[#080807]' : 'bg-[#2C2A29] text-[#FAF9F6]'}`}>
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h1 className={`font-serif text-base tracking-tight font-medium ${darkMode ? 'text-white' : 'text-[#1A1817]'}`}>
              Codebase Companion
            </h1>
            <p className={`text-[11px] ${darkMode ? 'text-[#8C8680]' : 'text-[#7A7570]'}`}>Local Vector Search & Ollama Reasoning</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-full border shadow-xs ${
            serverOnline 
              ? (darkMode ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
              : (darkMode ? 'bg-rose-950/40 border-rose-800/60 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700')
          }`}>
            <span className={`w-2 h-2 rounded-full ${serverOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            {serverOnline ? 'FastAPI Connected' : 'Backend Offline'}
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center shadow-md ${
              darkMode 
                ? 'bg-[#141211] border-[#262422] text-amber-400 hover:bg-[#1c1a18]' 
                : 'bg-white border-[#E3E1DA] text-[#59534E] hover:bg-[#F0EFEB]'
            }`}
            title="Toggle Theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Repository Control Panel */}
        <div className="lg:col-span-4 flex flex-col gap-6 sticky top-24">
          
          {/* Scanner Card */}
          <div className={`border rounded-2xl p-6 transition-all duration-200 ${
            darkMode 
              ? 'bg-[#11100e] border-[#24211f] shadow-[0_12px_40px_rgba(0,0,0,0.7)] ring-1 ring-white/5' 
              : 'bg-white border-[#E8E6DF] shadow-xl shadow-black/5'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className={`flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${darkMode ? 'text-[#9c968f]' : 'text-[#7A7570]'}`}>
                <FolderOpen className={`w-4 h-4 ${darkMode ? 'text-[#b8b2aa]' : 'text-[#59534E]'}`} />
                Step 1: Repository Path
              </div>
            </div>

            <form onSubmit={handleScan} className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="e.g. C:/Users/name/my-project"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-xs font-mono transition-colors focus:outline-none shadow-inner ${
                  darkMode 
                    ? 'bg-[#070706] border-[#2b2825] text-white placeholder:text-[#5c5752] focus:border-[#8c857e]' 
                    : 'bg-[#FAF9F6] border-[#E3E1DA] text-[#1A1817] placeholder:text-[#A39E98] focus:border-[#59534E]'
                }`}
              />
              <button
                type="submit"
                disabled={isScanning}
                className={`w-full font-medium text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-lg ${
                  darkMode 
                    ? 'bg-[#E8E6DF] hover:bg-white text-[#080807]' 
                    : 'bg-[#2C2A29] hover:bg-[#1A1817] text-[#FAF9F6]'
                }`}
              >
                {isScanning ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                    Scanning & Embedding...
                  </>
                ) : (
                  'Scan Directory'
                )}
              </button>
            </form>

            {scanError && (
              <p className="mt-3 text-xs text-rose-500 flex items-start gap-1.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {scanError}
              </p>
            )}

            {scanResult && (
              <div className="mt-4 pt-4 border-t border-dashed border-zinc-700/40 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Indexed Successfully
                  </span>
                  <span className="font-mono text-zinc-400">{scanResult.indexed_files.length} files</span>
                </div>
              </div>
            )}
          </div>

          {/* Indexed Files Preview */}
          {scanResult && scanResult.indexed_files && (
            <div className={`border rounded-2xl p-5 flex flex-col gap-3 ${
              darkMode 
                ? 'bg-[#11100e] border-[#24211f] shadow-[0_12px_40px_rgba(0,0,0,0.7)] ring-1 ring-white/5' 
                : 'bg-white border-[#E8E6DF] shadow-xl shadow-black/5'
            }`}>
              <span className={`text-xs font-mono uppercase tracking-wider flex items-center gap-2 ${darkMode ? 'text-[#9c968f]' : 'text-[#7A7570]'}`}>
                <FileCode className="w-4 h-4" /> Indexed Files
              </span>
              <div className={`max-h-60 overflow-y-auto rounded-xl p-3 font-mono text-[11px] space-y-1 shadow-inner ${darkMode ? 'bg-[#070706] text-zinc-300 border border-[#22201d]' : 'bg-[#FAF9F6] text-zinc-700 border border-[#E3E1DA]'}`}>
                {scanResult.indexed_files.map((file, idx) => (
                  <div key={idx} className="truncate py-0.5 px-1.5 rounded hover:bg-zinc-500/10 transition-colors">
                    {file}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Query Feed & Results */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Query Box */}
          <div className={`border rounded-2xl p-6 transition-all duration-200 ${
            darkMode 
              ? 'bg-[#11100e] border-[#24211f] shadow-[0_12px_40px_rgba(0,0,0,0.7)] ring-1 ring-white/5' 
              : 'bg-white border-[#E8E6DF] shadow-xl shadow-black/5'
          }`}>
            <div className={`flex items-center gap-2 text-xs font-mono uppercase tracking-wider mb-3 ${darkMode ? 'text-[#9c968f]' : 'text-[#7A7570]'}`}>
              <Sparkles className={`w-4 h-4 ${darkMode ? 'text-[#b8b2aa]' : 'text-[#59534E]'}`} />
              Step 2: Ask Your Codebase
            </div>

            <form onSubmit={handleAsk} className="flex flex-col gap-4">
              <textarea
                rows="3"
                placeholder="What does this codebase do? How are routes or database connections configured?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`w-full border rounded-xl p-4 text-xs sm:text-sm resize-none transition-colors leading-relaxed focus:outline-none shadow-inner ${
                  darkMode 
                    ? 'bg-[#070706] border-[#2b2825] text-white placeholder:text-[#5c5752] focus:border-[#8c857e]' 
                    : 'bg-[#FAF9F6] border-[#E3E1DA] text-[#1A1817] placeholder:text-[#A39E98] focus:border-[#59534E]'
                }`}
              />

              <div className="flex items-center justify-between">
                <span className={`text-xs ${darkMode ? 'text-[#9c968f]' : 'text-[#8C8680]'}`}>
                  Reasoning via <strong className={`font-medium ${darkMode ? 'text-white' : 'text-[#2C2A29]'}`}>Qwen2.5</strong>
                </span>
                <button
                  type="submit"
                  disabled={isAsking || !scanResult}
                  className="bg-[#3B6E47] hover:bg-[#325E3C] text-white font-medium text-xs px-6 py-3 rounded-xl transition-all flex items-center gap-2 disabled:opacity-40 cursor-pointer shadow-lg"
                >
                  {isAsking ? (
                    <>
                      <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                      Thinking Deeply...
                    </>
                  ) : (
                    <>
                      Ask Assistant
                      <ArrowUp className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {askError && (
              <p className="mt-3 text-xs text-rose-500 flex items-start gap-1.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {askError}
              </p>
            )}
          </div>

          {/* Conversation History Feed */}
          <div className="flex flex-col gap-6">
            {conversations.length === 0 ? (
              <div className={`text-center py-20 font-serif text-sm border border-dashed rounded-2xl ${darkMode ? 'border-zinc-800 text-zinc-500 bg-[#0c0b0a]/50' : 'border-zinc-300 text-zinc-400 bg-white/50'}`}>
                Your conversation history and code analysis will appear here.
              </div>
            ) : (
              conversations.map((item, idx) => (
                <article key={idx} className={`border rounded-2xl p-6 transition-all duration-200 flex flex-col gap-5 ${
                  darkMode 
                    ? 'bg-[#11100e] border-[#24211f] shadow-[0_12px_40px_rgba(0,0,0,0.7)] ring-1 ring-white/5' 
                    : 'bg-white border-[#E8E6DF] shadow-xl shadow-black/5'
                }`}>
                  
                  {/* Question Heading */}
                  <div className={`flex items-start justify-between border-b pb-4 ${darkMode ? 'border-[#22201d]' : 'border-[#F0EFEB]'}`}>
                    <div>
                      <span className={`text-[10px] font-mono uppercase tracking-wider ${darkMode ? 'text-[#9c968f]' : 'text-[#7A7570]'}`}>You asked</span>
                      <h2 className={`text-base font-serif font-medium mt-1 ${darkMode ? 'text-white' : 'text-[#1A1817]'}`}>{item.question}</h2>
                    </div>
                    <span className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border shadow-xs ${darkMode ? 'bg-[#070706] border-[#282522] text-[#b8b2aa]' : 'bg-[#FAF9F6] border-[#E3E1DA] text-[#635E59]'}`}>
                      Match: {(item.score * 100).toFixed(0)}%
                    </span>
                  </div>

                  {/* File Source Badge */}
                  <div className={`flex items-center gap-2 text-xs font-mono px-3.5 py-2.5 rounded-xl border ${darkMode ? 'bg-[#070706] border-[#22201d] text-[#b8b2aa]' : 'bg-[#FAF9F6] border-[#E8E6DF] text-[#59534E]'}`}>
                    <span className={darkMode ? 'text-[#6c665f]' : 'text-[#A39E98]'}>Source file:</span>
                    <span className={`truncate font-medium ${darkMode ? 'text-white' : 'text-[#1A1817]'}`}>{item.file}</span>
                  </div>

                  {/* Retrieved Chunk Snippet */}
                  <div className="flex flex-col gap-1.5">
                    <span className={`text-[10px] font-mono uppercase tracking-wider ${darkMode ? 'text-[#9c968f]' : 'text-[#8C8680]'}`}>Exact Code Context Found</span>
                    <pre className={`border rounded-xl p-4 text-xs font-mono overflow-x-auto max-h-48 leading-relaxed shadow-inner ${darkMode ? 'bg-[#070706] border-[#282522] text-[#d6d4cf]' : 'bg-[#FAF9F6] border-[#E8E6DF] text-[#2C2A29]'}`}>
                      <code>{item.chunk}</code>
                    </pre>
                  </div>

                  {/* LLM Explanation */}
                  <div className={`border rounded-xl p-5 flex flex-col gap-2.5 shadow-md ${darkMode ? 'bg-[#131b15] border-[#1f3025]' : 'bg-[#F6F8F6] border-[#DCE6DE]'}`}>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Assistant Explanation
                    </span>
                    <div className={`text-sm leading-relaxed whitespace-pre-wrap ${darkMode ? 'text-[#E8E6DF]' : 'text-[#2C2A29]'}`}>
                      {item.answer}
                    </div>
                  </div>

                </article>
              ))
            )}
          </div>

        </div>

      </main>
    </div>
  );
}