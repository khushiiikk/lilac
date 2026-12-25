import React, { useState, useEffect, useRef } from 'react';
import { Heading, List, Code, Quote, Link, Eye, Edit3, Save, Trash2, Tag, Calendar, Layers, Activity } from 'lucide-react';

// Custom lightweight markdown renderer for note previews
function renderMarkdown(text) {
  if (!text) return '<p class="text-gray-400 italic">Start typing to see a preview...</p>';
  
  // Escape HTML
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Headers (###, ##, #)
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

  // Bold
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-darkplum">$1</strong>');
  
  // Italics
  html = html.replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-deeppurple hover:underline font-semibold">$1</a>');

  // Replace double line breaks with paragraph tags, keeping list items grouped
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
        // Skip adding p tags to headers, quotes, pre blocks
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

export default function Editor({ activeNote, onSave, onDelete, onCancel }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('🌱 Learning');
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState('seed');
  const [mode, setMode] = useState('edit'); // edit | preview
  const textRef = useRef(null);

  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title || '');
      setContent(activeNote.content || '');
      setCategory(activeNote.category || '🌱 Learning');
      setTags(activeNote.tags || '');
      setStatus(activeNote.status || 'seed');
    } else {
      // Setup a blank new note template
      setTitle('');
      setContent('');
      setCategory('🌱 Learning');
      setTags('');
      setStatus('seed');
    }
    setMode('edit');
  }, [activeNote]);

  const insertFormat = (syntaxBefore, syntaxAfter = '') => {
    const textarea = textRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    const replacement = syntaxBefore + selectedText + syntaxAfter;

    setContent(text.substring(0, start) + replacement + text.substring(end));
    
    // Focus back on textarea
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + syntaxBefore.length, start + syntaxBefore.length + selectedText.length);
    }, 50);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      id: activeNote?.id,
      title: title.trim(),
      content,
      category,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean).join(','),
      status
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-lilac/20 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-12rem)] animate-fadeIn">
      {/* Editor Header Panel */}
      <div className="p-4 bg-softwhite border-b border-lilac/20 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center space-x-2 bg-white rounded-lg p-0.5 border border-lilac/20">
          <button
            onClick={() => setMode('edit')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1 transition-all ${
              mode === 'edit' ? 'bg-deeppurple text-white shadow-sm' : 'text-gray-500 hover:text-darkplum'
            }`}
          >
            <Edit3 size={13} />
            <span>Editor</span>
          </button>
          <button
            onClick={() => setMode('preview')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1 transition-all ${
              mode === 'preview' ? 'bg-deeppurple text-white shadow-sm' : 'text-gray-500 hover:text-darkplum'
            }`}
          >
            <Eye size={13} />
            <span>Preview</span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          {activeNote?.id && (
            <button
              onClick={() => onDelete(activeNote.id)}
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete Note"
            >
              <Trash2 size={16} />
            </button>
          )}
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100 rounded-xl transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim()}
            className="px-4 py-2 rounded-xl bg-deeppurple text-white font-semibold text-xs hover:bg-deeppurple-dark transition-colors flex items-center space-x-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={14} />
            <span>Save Note</span>
          </button>
        </div>
      </div>

      {/* Editor Layout Split Grid */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Main Writing Workstation */}
        <div className="flex-1 flex flex-col border-r border-lilac/10 p-6 overflow-y-auto">
          {mode === 'edit' ? (
            <div className="flex-1 flex flex-col space-y-4">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Name your note..."
                className="w-full text-xl font-bold tracking-tight text-darkplum focus:outline-none placeholder-gray-300 font-display border-b border-transparent focus:border-lilac/30 pb-2"
              />
              
              {/* Markdown Toolbar */}
              <div className="flex items-center space-x-1 border-b border-gray-100 pb-2 overflow-x-auto text-gray-400">
                <button 
                  onClick={() => insertFormat('# ', '\n')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="H1 Header"
                >
                  <Heading size={14} />
                </button>
                <button 
                  onClick={() => insertFormat('## ', '\n')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="H2 Header"
                >
                  <Heading size={12} />
                </button>
                <button 
                  onClick={() => insertFormat('- ')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="Bullet List"
                >
                  <List size={14} />
                </button>
                <span className="w-px h-4 bg-gray-200 mx-1"></span>
                <button 
                  onClick={() => insertFormat('**', '**')} 
                  className="p-1.5 rounded hover:bg-gray-100 font-bold hover:text-darkplum transition-colors" 
                  title="Bold (**)"
                >
                  B
                </button>
                <button 
                  onClick={() => insertFormat('*', '*')} 
                  className="p-1.5 rounded hover:bg-gray-100 italic hover:text-darkplum transition-colors" 
                  title="Italics (*)"
                >
                  I
                </button>
                <button 
                  onClick={() => insertFormat('>', ' ')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="Blockquote (>)"
                >
                  <Quote size={14} />
                </button>
                <button 
                  onClick={() => insertFormat('```\n', '\n```')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="Code Block (```)"
                >
                  <Code size={14} />
                </button>
                <button 
                  onClick={() => insertFormat('[', '](url)')} 
                  className="p-1.5 rounded hover:bg-gray-100 hover:text-darkplum transition-colors" 
                  title="Insert Link"
                >
                  <Link size={14} />
                </button>
              </div>

              <textarea
                ref={textRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Plant your thoughts here... Use markdown styles to format. Example: # Header, - list, `code`"
                className="w-full flex-1 focus:outline-none text-xs leading-relaxed text-gray-700 resize-none font-sans"
              />
            </div>
          ) : (
            <div className="flex-1 space-y-4">
              <h2 className="text-xl font-bold text-darkplum font-display pb-2 border-b border-lilac/30">{title || "Untitled Note"}</h2>
              <div 
                className="prose prose-sm max-w-none pb-8"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
              />
            </div>
          )}
        </div>

        {/* Sidebar note configuration settings */}
        <div className="w-full md:w-80 bg-softwhite/40 p-6 flex flex-col space-y-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Note Parameters</h3>

          {/* Category */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-600 flex items-center">
              <Layers size={13} className="mr-1.5 text-deeppurple" />
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-lilac/20 bg-white text-xs text-darkplum focus:outline-none focus:ring-2 focus:ring-lilac focus:border-transparent font-medium"
            >
              <option value="🌱 Learning">🌱 Learning</option>
              <option value="💡 Ideas">💡 Ideas</option>
              <option value="📚 Research">📚 Research</option>
              <option value="🧠 Personal Thoughts">🧠 Personal Thoughts</option>
            </select>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-600 flex items-center">
              <Activity size={13} className="mr-1.5 text-deeppurple" />
              Growth Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'seed', label: 'Seed', icon: '🌱', color: 'border-amber-200 bg-amber-50/20 text-amber-800' },
                { key: 'growing', label: 'Growing', icon: '🌿', color: 'border-green-200 bg-green-50/20 text-green-800' },
                { key: 'mature', label: 'Mature', icon: '🌳', color: 'border-purple-200 bg-purple-50/20 text-purple-800' }
              ].map(st => (
                <button
                  key={st.key}
                  onClick={() => setStatus(st.key)}
                  className={`p-2 rounded-xl border text-center text-xs font-semibold flex flex-col items-center justify-center space-y-1 transition-all ${
                    status === st.key 
                      ? 'border-deeppurple bg-deeppurple/10 text-deeppurple ring-2 ring-lilac/50' 
                      : 'border-lilac/10 bg-white text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <span className="text-sm">{st.icon}</span>
                  <span className="text-[10px]">{st.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-600 flex items-center">
              <Tag size={13} className="mr-1.5 text-deeppurple" />
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. AI, DeepLearning, Math"
              className="w-full p-2.5 rounded-xl border border-lilac/20 bg-white text-xs text-darkplum focus:outline-none focus:ring-2 focus:ring-lilac focus:border-transparent"
            />
            {/* Visual Tags display */}
            <div className="flex flex-wrap gap-1.5 pt-1.5">
              {tags.split(',')
                .map(t => t.trim())
                .filter(Boolean)
                .map((tag, idx) => (
                  <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-full bg-lilac/15 text-deeppurple text-[10px] font-semibold">
                    #{tag}
                  </span>
                ))
              }
            </div>
          </div>

          {/* Info Details */}
          {activeNote?.created_at && (
            <div className="pt-4 border-t border-lilac/10 space-y-2 text-[10px] text-gray-400">
              <div className="flex items-center justify-between">
                <span className="flex items-center">
                  <Calendar size={11} className="mr-1" />
                  Planted (Created)
                </span>
                <span>{new Date(activeNote.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center">
                  <Activity size={11} className="mr-1" />
                  Last Tended
                </span>
                <span>{new Date(activeNote.updated_at).toLocaleDateString()}</span>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
