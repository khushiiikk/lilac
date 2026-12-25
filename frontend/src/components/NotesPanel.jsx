import React, { useState, useEffect } from 'react';
import { Search, PlusCircle, Filter, Calendar, Tag, Trash2, Edit3 } from 'lucide-react';
import { api } from '../services/api';

const CATEGORIES = ['All', '🌱 Learning', '💡 Ideas', '📚 Research', '🧠 Personal Thoughts'];
const STATUSES = ['All', 'seed', 'growing', 'mature'];

const catStyle = (cat) => {
  if (cat.includes('Learning'))  return { bg: '#d1fae5', color: '#065f46' };
  if (cat.includes('Ideas'))     return { bg: '#ede9fe', color: '#5b21b6' };
  if (cat.includes('Research'))  return { bg: '#dbeafe', color: '#1e3a8a' };
  if (cat.includes('Thoughts'))  return { bg: '#fce7f3', color: '#9f1239' };
  return { bg: '#f3f4f6', color: '#374151' };
};

export default function NotesPanel({ onEdit, onNew, refresh }) {
  const [notes, setNotes]         = useState([]);
  const [filtered, setFiltered]   = useState([]);
  const [query, setQuery]         = useState('');
  const [cat, setCat]             = useState('All');
  const [status, setStatus]       = useState('All');
  const [semantic, setSemantic]   = useState(false);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading]     = useState(true);

  useEffect(() => { load(); }, [refresh]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getNotes();
      setNotes(res);
      applyFilters(res, query, cat, status);
    } finally { setLoading(false); }
  };

  const applyFilters = (src, q, c, s) => {
    let r = [...src];
    if (c !== 'All') r = r.filter(n => n.category === c);
    if (s !== 'All') r = r.filter(n => n.status === s);
    if (q.trim() && !semantic) {
      const t = q.toLowerCase();
      r = r.filter(n =>
        n.title.toLowerCase().includes(t) ||
        n.content.toLowerCase().includes(t) ||
        n.tags.toLowerCase().includes(t)
      );
    }
    setFiltered(r);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) { applyFilters(notes, '', cat, status); return; }
    if (semantic) {
      setSearching(true);
      try {
        const res = await api.searchNotes(query, true);
        setFiltered(res.map(r => r.note));
      } finally { setSearching(false); }
    } else {
      applyFilters(notes, query, cat, status);
    }
  };

  const onCat = (c)    => { setCat(c);    applyFilters(notes, query, c, status); };
  const onStat = (s)   => { setStatus(s); applyFilters(notes, query, cat, s); };

  const del = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Remove this note?')) return;
    await api.deleteNote(id);
    load();
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 280 }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', border: '3px solid #C8A2C8', borderTopColor: '#6A4C93', animation: 'spin-slow 0.8s linear infinite' }} />
    </div>
  );

  return (
    <div className="animate-fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 22, color: '#2D1B36', margin: 0 }}>Garden Notes 🌿</h2>
          <p style={{ fontSize: 12, color: '#8b7aa0', margin: '4px 0 0' }}>{filtered.length} of {notes.length} ideas in your garden</p>
        </div>
        <button onClick={onNew} className="btn-primary">
          <PlusCircle size={14} /> Plant New Seed
        </button>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, color: '#a87bc8', pointerEvents: 'none' }} />
          <input
            className="input-field"
            style={{ paddingLeft: 36, paddingRight: semantic ? 90 : 12 }}
            placeholder={semantic ? 'Ask anything semantically... (AI Mode)' : 'Search by keyword, tag, or content...'}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setSemantic(s => !s)}
            style={{
              position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
              fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
              border: 'none', cursor: 'pointer', transition: 'all 0.2s',
              background: semantic ? '#6A4C93' : 'rgba(106,76,147,0.12)',
              color: semantic ? 'white' : '#6A4C93',
            }}
          >
            {semantic ? '✨ AI ON' : '🤖 AI'}
          </button>
        </div>
        <button type="submit" className="btn-primary" disabled={searching} style={{ padding: '10px 20px' }}>
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Filter Row */}
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#a87bc8', marginRight: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Category</span>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => onCat(c)} style={{
              padding: '4px 10px', borderRadius: 99, fontSize: 10, fontWeight: 700, cursor: 'pointer', border: 'none',
              background: cat === c ? '#6A4C93' : 'rgba(106,76,147,0.08)',
              color: cat === c ? 'white' : '#513675',
              transition: 'all 0.2s'
            }}>{c}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#a87bc8', marginRight: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</span>
          {STATUSES.map(s => (
            <button key={s} onClick={() => onStat(s)} style={{
              padding: '4px 10px', borderRadius: 99, fontSize: 10, fontWeight: 700, cursor: 'pointer', border: 'none',
              background: status === s ? '#6A4C93' : 'rgba(106,76,147,0.08)',
              color: status === s ? 'white' : '#513675',
              transition: 'all 0.2s'
            }}>{s === 'seed' ? '🌱 Seed' : s === 'growing' ? '🌿 Growing' : s === 'mature' ? '🌳 Mature' : 'All'}</button>
          ))}
        </div>
      </div>

      {/* Notes Grid */}
      {filtered.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🌵</div>
          <p style={{ color: '#a87bc8', fontSize: 13, fontWeight: 600 }}>No notes found. Plant a new seed!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
          {filtered.map(note => {
            const cs = catStyle(note.category);
            return (
              <div
                key={note.id}
                className="card card-interactive animate-fadeIn"
                onClick={() => onEdit(note)}
                style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', overflow: 'hidden' }}
              >
                {/* Top strip */}
                <div style={{ height: 4, borderRadius: 99, background: cs.color, opacity: 0.35, position: 'absolute', top: 0, left: 0, right: 0 }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ ...cs, padding: '2px 8px', borderRadius: 99, fontSize: 9, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    {note.category.replace(/[^\w\s]/g,'').trim()}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 14 }}>{note.status === 'seed' ? '🌱' : note.status === 'growing' ? '🌿' : '🌳'}</span>
                    <button
                      onClick={e => del(note.id, e)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', padding: 2, borderRadius: 6, transition: 'color 0.2s' }}
                      onMouseOver={e=>e.currentTarget.style.color='#ef4444'}
                      onMouseOut={e=>e.currentTarget.style.color='#d1d5db'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: 14, color: '#2D1B36', margin: 0, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {note.title}
                </h3>

                <p style={{ fontSize: 11, color: '#8b7aa0', lineHeight: 1.55, margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {note.content}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid rgba(200,162,200,0.12)' }}>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {note.tags.split(',').filter(Boolean).slice(0,2).map((t,i) => (
                      <span key={i} style={{ background: 'rgba(200,162,200,0.15)', color: '#6A4C93', borderRadius: 99, padding: '2px 7px', fontSize: 9, fontWeight: 700 }}>
                        #{t.trim()}
                      </span>
                    ))}
                  </div>
                  <span style={{ fontSize: 9, color: '#c4b5d3', display: 'flex', alignItems: 'center', gap: 3 }}>
                    <Calendar size={9} />
                    {new Date(note.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
