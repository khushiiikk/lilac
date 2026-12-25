import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Search, Tag, EyeOff, Layers, BookOpen, Clock } from 'lucide-react';

// Custom lightweight markdown renderer for note previews
function renderMarkdown(text) {
  if (!text) return '<p class="text-gray-400 italic">No content in this seed...</p>';
  
  // Escape HTML
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Headers
  html = html.replace(/^### (.*?)$/gm, '<h4 class="text-sm font-bold text-darkplum mt-4 mb-2">$1</h4>');
  html = html.replace(/^## (.*?)$/gm, '<h3 class="text-base font-bold text-darkplum mt-5 mb-2">$1</h3>');
  html = html.replace(/^# (.*?)$/gm, '<h2 class="text-lg font-extrabold text-deeppurple mt-6 mb-3 font-display border-b border-lilac/20 pb-1">$1</h2>');

  // Code Blocks
  html = html.replace(/```([\s\S]*?)```/gm, (match, code) => {
    return `<pre class="my-4 p-3 bg-darkplum text-softwhite rounded-lg font-mono text-xs overflow-x-auto border border-lilac/30"><code>${code.trim()}</code></pre>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 bg-gray-100 font-mono text-xs rounded border border-gray-200">$1</code>');

  // Blockquotes
  html = html.replace(/^&gt; (.*?)$/gm, '<blockquote class="border-l-4 border-lilac bg-lilac/5 pl-4 py-2 my-4 italic text-gray-700 rounded-r">$1</blockquote>');

  // Bullet points
  html = html.replace(/^[-\*] (.*?)$/gm, '<li class="list-disc list-inside ml-4 text-xs text-gray-700 my-1">$1</li>');

  // Bold / Italics
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-darkplum">$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-deeppurple hover:underline font-semibold">$1</a>');

  const lines = html.split('\n');
  let finalHtml = '';
  let inList = false;

  lines.forEach(line => {
    if (line.startsWith('<li')) {
      if (!inList) {
        finalHtml += '<ul class="space-y-1 my-3">';
        inList = true;
      }
      finalHtml += line;
    } else {
      if (inList) {
        finalHtml += '</ul>';
        inList = false;
      }
      if (line.trim()) {
        if (line.startsWith('<h') || line.startsWith('<blockquote') || line.startsWith('<pre') || line.startsWith('<ul') || line.startsWith('</ul')) {
          finalHtml += line;
        } else {
          finalHtml += `<p class="text-xs leading-relaxed text-gray-700 my-2">${line}</p>`;
        }
      }
    }
  });

  if (inList) {
    finalHtml += '</ul>';
  }

  return finalHtml;
}

export default function PublicView({ onClose }) {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await api.getNotes();
      setNotes(res);
      setFilteredNotes(res);
      if (res.length > 0) {
        setSelectedNote(res[0]);
      }
    } catch (err) {
      console.error("Error fetching public notes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchAndFilter = (query, category) => {
    let result = [...notes];
    
    if (query.trim()) {
      const term = query.toLowerCase();
      result = result.filter(n => 
        n.title.toLowerCase().includes(term) || 
        n.content.toLowerCase().includes(term) ||
        n.tags.toLowerCase().includes(term)
      );
    }

    if (category !== 'All') {
      result = result.filter(n => n.category === category);
    }

    setFilteredNotes(result);
    if (result.length > 0) {
      // Keep selected note if it's in the filtered results, otherwise pick first filtered
      const matchesSelected = result.some(n => n.id === selectedNote?.id);
      if (!matchesSelected) {
        setSelectedNote(result[0]);
      }
    } else {
      setSelectedNote(null);
    }
  };

  const onSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    handleSearchAndFilter(val, activeCategory);
  };

  const onCategoryChange = (cat) => {
    setActiveCategory(cat);
    handleSearchAndFilter(searchQuery, cat);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-softwhite flex justify-center items-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-lilac"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-softwhite z-50 overflow-hidden flex flex-col font-sans animate-fadeIn">
      {/* Top Banner Bar */}
      <div className="p-4 bg-darkplum text-softwhite shadow-md flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-xl">🌿</span>
          <div>
            <h1 className="text-base font-extrabold tracking-tight font-display">My AI Learning Journey</h1>
            <p className="text-[10px] text-lilac-light font-semibold">Shared Public Knowledge Garden</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="px-4 py-2 bg-deeppurple hover:bg-deeppurple-dark text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-md transition-colors"
        >
          <EyeOff size={13} />
          <span>Exit Presentation</span>
        </button>
      </div>

      {/* Split Viewer */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Directory Search */}
        <div className="w-full md:w-80 bg-white border-r border-lilac/25 flex flex-col h-[40%] md:h-full overflow-hidden">
          
          {/* Search Inputs */}
          <div className="p-4 border-b border-lilac/15 space-y-3 bg-softwhite/30">
            <div className="flex items-center bg-white border border-lilac/25 rounded-xl shadow-sm overflow-hidden text-xs">
              <span className="px-3 text-gray-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={onSearchChange}
                className="w-full py-2 pr-3 focus:outline-none"
              />
            </div>
            
            {/* Category tabs scroll */}
            <div className="flex space-x-1 overflow-x-auto pb-1 text-[10px] scrollbar-thin">
              {['All', '🌱 Learning', '💡 Ideas', '📚 Research', '🧠 Personal Thoughts'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => onCategoryChange(cat)}
                  className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap border transition-all ${
                    activeCategory === cat 
                      ? 'bg-deeppurple text-white border-deeppurple shadow-sm' 
                      : 'bg-white border-lilac/10 text-gray-500 hover:text-darkplum'
                  }`}
                >
                  {cat.replace(/[^\w\s]/g, '').trim() || 'All'}
                </button>
              ))}
            </div>
          </div>

          {/* List Display */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {filteredNotes.length === 0 ? (
              <div className="text-center p-8 text-xs text-gray-400 italic">No notes found matching query.</div>
            ) : (
              filteredNotes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className={`p-4 cursor-pointer text-left transition-all ${
                    selectedNote?.id === note.id 
                      ? 'bg-lilac/10 border-l-4 border-deeppurple' 
                      : 'hover:bg-softwhite/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-xs font-bold text-darkplum truncate max-w-[170px]">{note.title}</h3>
                    <span className="text-[10px]">{note.status === 'seed' ? '🌱' : note.status === 'growing' ? '🌿' : '🌳'}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed mb-2">{note.content}</p>
                  <div className="flex items-center text-[9px] text-gray-400 justify-between">
                    <span className="font-semibold text-deeppurple-dark">{note.category}</span>
                    <span>{new Date(note.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Note Presentation Viewer */}
        <div className="flex-1 bg-white p-6 md:p-12 overflow-y-auto flex flex-col justify-between">
          {selectedNote ? (
            <div className="space-y-6 max-w-2xl mx-auto w-full animate-fadeIn">
              
              {/* Note Metadata Header */}
              <div className="space-y-3 pb-6 border-b border-lilac/15">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-gray-500">
                  <span className="flex items-center bg-gray-100 px-2 py-0.5 rounded-full">
                    <Layers size={11} className="mr-1" />
                    {selectedNote.category}
                  </span>
                  <span className="flex items-center bg-gray-100 px-2 py-0.5 rounded-full">
                    <BookOpen size={11} className="mr-1" />
                    Status: {selectedNote.status}
                  </span>
                  <span className="flex items-center bg-gray-100 px-2 py-0.5 rounded-full">
                    <Clock size={11} className="mr-1" />
                    Tended: {new Date(selectedNote.updated_at).toLocaleDateString()}
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold text-darkplum font-display tracking-tight">
                  {selectedNote.title}
                </h2>
                
                <div className="flex flex-wrap gap-1">
                  {selectedNote.tags.split(',').filter(Boolean).map((t, idx) => (
                    <span key={idx} className="text-[9px] px-2 py-0.5 rounded-full bg-lilac/15 text-deeppurple-dark font-bold">
                      #{t.trim()}
                    </span>
                  ))}
                </div>
              </div>

              {/* Parsed Note Markdown Content */}
              <div 
                className="prose prose-sm max-w-none text-xs leading-relaxed text-gray-700 space-y-4"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(selectedNote.content) }}
              />

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 space-y-2">
              <span className="text-3xl">📭</span>
              <div className="text-xs font-bold">No Note Selected</div>
            </div>
          )}
          
          {/* Footer Branding */}
          <div className="text-center text-[9px] text-gray-400 pt-12 mt-12 border-t border-gray-50">
            Lilac Personal Knowledge Garden — Grown with AI 🌿
          </div>
        </div>

      </div>
    </div>
  );
}
