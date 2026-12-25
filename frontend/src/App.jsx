import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from './services/api';
import Dashboard from './components/Dashboard';
import Editor from './components/Editor';
import MindMap from './components/MindMap';
import AISuggest from './components/AISuggest';
import Timeline from './components/Timeline';
import Settings from './components/Settings';
import PublicView from './components/PublicView';
import NotesPanel from './components/NotesPanel';
import {
  LayoutDashboard, FileText, Network, Bot,
  Clock, Settings as SettingsIcon, LogOut,
  PlusCircle, ChevronRight, Sparkles, Zap, TreeDeciduous
} from 'lucide-react';

/* ─── Animated Canvas Tree ──────────────────────────── */
function GardenCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const resize = () => {
      canvas.width  = canvas.offsetWidth  * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    /* Floating particles */
    const particles = Array.from({ length: 22 }, () => ({
      x: Math.random() * 600,
      y: Math.random() * 480,
      r: Math.random() * 5 + 3,
      dx: (Math.random() - 0.5) * 0.35,
      dy: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.5 + 0.3,
      hue: Math.floor(Math.random() * 60) + 270 // purple range
    }));

    /* Recursive tree */
    const drawBranch = (x, y, len, angle, width, depth) => {
      if (depth === 0) return;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.lineWidth = width;
      const alpha = Math.min(0.85, depth / 9);
      ctx.strokeStyle = `rgba(106,76,147,${alpha})`;
      ctx.shadowColor = 'rgba(200,162,200,0.4)';
      ctx.shadowBlur = 6;
      ctx.lineCap = 'round';
      ctx.stroke();

      if (len < 14) {
        // Leaf glow
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,162,200,0.75)`;
        ctx.shadowColor = '#C8A2C8';
        ctx.shadowBlur = 12;
        ctx.fill();
        return;
      }
      drawBranch(ex, ey, len * 0.75, angle - 0.4, width * 0.65, depth - 1);
      drawBranch(ex, ey, len * 0.75, angle + 0.4, width * 0.65, depth - 1);
    };

    let t = 0;
    const W = () => canvas.offsetWidth;
    const H = () => canvas.offsetHeight;

    const render = () => {
      ctx.clearRect(0, 0, W(), H());
      t += 0.008;

      /* Soft radial bg */
      const grad = ctx.createRadialGradient(W()/2, H()/2, 0, W()/2, H()/2, W() * 0.7);
      grad.addColorStop(0, 'rgba(248,244,255,0.6)');
      grad.addColorStop(1, 'rgba(237,230,255,0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W(), H());

      /* Tree (gentle sway) */
      ctx.save();
      const sway = Math.sin(t) * 0.025;
      drawBranch(W() / 2, H() - 10, 80, -Math.PI / 2 + sway, 6, 9);
      ctx.restore();

      /* Particles */
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue},60%,72%,${p.alpha + Math.sin(t * 1.5) * 0.15})`;
        ctx.shadowColor = `hsl(${p.hue},60%,72%)`;
        ctx.shadowBlur = p.r * 3;
        ctx.fill();
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0 || p.x > W()) p.dx *= -1;
        if (p.y < 0 || p.y > H()) p.dy *= -1;
      });

      raf = requestAnimationFrame(render);
    };
    render();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

/* ─── Floating Note Card ─────────────────────────────── */
const FloatingCard = ({ text, emoji, style }) => (
  <div className="glass animate-float absolute rounded-2xl px-3 py-2 text-xs font-semibold" style={{ color: '#2D1B36', zIndex: 10, ...style }}>
    {emoji} {text}
  </div>
);

/* ─── Navigation items ───────────────────────────────── */
const NAV = [
  { id: 'dashboard', label: 'Dashboard',      icon: LayoutDashboard },
  { id: 'notes',     label: 'Garden Notes',   icon: FileText },
  { id: 'map',       label: 'Knowledge Map',  icon: Network },
  { id: 'ai',        label: 'AI Studio',      icon: Bot },
  { id: 'timeline',  label: 'Timeline',       icon: Clock },
  { id: 'settings',  label: 'Settings',       icon: SettingsIcon },
];

/* ─── App Root ───────────────────────────────────────── */
export default function App() {
  const [tab, setTab]             = useState('home');
  const [notes, setNotes]         = useState([]);
  const [activeNote, setActiveNote] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [publicView, setPublicView] = useState(false);
  const [publicShared, setPublicShared] = useState(false);
  const [refresh, setRefresh]     = useState(0);

  const bump = useCallback(() => setRefresh(r => r + 1), []);

  useEffect(() => {
    api.getNotes().then(setNotes).catch(console.error);
    setPublicShared(localStorage.getItem('lilac_public_shared') === 'true');
  }, [refresh]);

  const openNew  = () => { setActiveNote(null); setEditorOpen(true); };
  const openEdit = (n)  => { setActiveNote(n);   setEditorOpen(true); };

  const saveNote = async (data) => {
    try {
      if (data.id) await api.updateNote(data.id, data);
      else         await api.createNote(data);
      setEditorOpen(false); setActiveNote(null); bump();
    } catch (e) { console.error(e); }
  };

  const deleteNote = async (id) => {
    if (!confirm('Remove this note from the garden?')) return;
    try { await api.deleteNote(id); setEditorOpen(false); setActiveNote(null); bump(); }
    catch (e) { console.error(e); }
  };

  const setShared = (v) => { setPublicShared(v); localStorage.setItem('lilac_public_shared', v); };

  /* ─── Public Presentation ─────────────── */
  if (publicView) return <PublicView onClose={() => setPublicView(false)} />;

  /* ─── Landing Page ────────────────────── */
  if (tab === 'home') return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(160deg,#FAF8FF 0%,#ede6ff 50%,#FAF8FF 100%)', fontFamily: 'Inter,sans-serif' }}>

      {/* ── Header ── */}
      <header style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 20, color: '#2D1B36' }}>
          <span style={{ fontSize: 26 }}>🌿</span>
          <span>lilac<span style={{ color: '#6A4C93' }}>.garden</span></span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setTab('map')} className="btn-secondary" style={{ fontFamily: 'Outfit,sans-serif' }}>Explore Map</button>
          <button onClick={() => setTab('dashboard')} className="btn-primary" style={{ fontFamily: 'Outfit,sans-serif' }}>
            Enter Garden <ChevronRight size={14} />
          </button>
        </div>
      </header>

      {/* ── Hero ── */}
      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 32px 80px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 60 }}>
        {/* Left copy */}
        <div style={{ flex: '1 1 380px', maxWidth: 560 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'rgba(106,76,147,0.1)', border: '1px solid rgba(106,76,147,0.2)',
            borderRadius: 99, padding: '5px 14px',
            fontSize: 10, fontWeight: 800, letterSpacing: '0.08em',
            color: '#6A4C93', textTransform: 'uppercase', marginBottom: 24
          }}>
            <Sparkles size={11} /> AI-Powered Knowledge Garden
          </span>

          <h1 style={{ fontSize: 'clamp(36px,5vw,64px)', fontFamily: 'Outfit,sans-serif', fontWeight: 900, lineHeight: 1.08, color: '#2D1B36', margin: '0 0 24px' }}>
            Grow your ideas.<br />
            <span style={{ background: 'linear-gradient(135deg,#C8A2C8,#6A4C93)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Connect thoughts.
            </span><br />
            Build a garden.
          </h1>

          <p style={{ fontSize: 15, lineHeight: 1.7, color: '#7c6a8e', maxWidth: 460, margin: '0 0 36px' }}>
            Don't just archive notes — plant seeds that grow into interconnected trees of knowledge. 
            Lilac uses Python AI to surface hidden connections, detect gaps, and map your custom learning path.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button onClick={() => setTab('dashboard')} className="btn-primary" style={{ padding: '14px 28px', fontSize: 13, borderRadius: 14 }}>
              <TreeDeciduous size={16} /> Start Growing
            </button>
            <button onClick={() => setTab('map')} className="btn-secondary" style={{ padding: '14px 28px', fontSize: 13, borderRadius: 14 }}>
              <Network size={16} /> Explore Mind Map
            </button>
          </div>

          {/* Feature Pills */}
          <div style={{ display: 'flex', gap: 8, marginTop: 32, flexWrap: 'wrap' }}>
            {['🌱 Note Seeds', '🕸️ Knowledge Map', '🤖 AI Suggestions', '📊 Growth Tracking', '⏳ Timeline View'].map(f => (
              <span key={f} style={{
                background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(200,162,200,0.35)',
                borderRadius: 99, padding: '4px 12px', fontSize: 10, fontWeight: 600, color: '#513675',
                backdropFilter: 'blur(6px)'
              }}>{f}</span>
            ))}
          </div>
        </div>

        {/* Right: Animated Garden Canvas */}
        <div style={{ flex: '1 1 360px', position: 'relative', height: 440, minWidth: 320 }}>
          <div style={{
            width: '100%', height: '100%', borderRadius: 28,
            border: '1px solid rgba(200,162,200,0.3)',
            boxShadow: '0 24px 80px rgba(106,76,147,0.2)',
            overflow: 'hidden', background: 'linear-gradient(145deg,#ffffff,#f8f4ff)',
            position: 'relative'
          }}>
            <GardenCanvas />

            {/* Floating note labels */}
            <FloatingCard emoji="🌱" text="Machine Learning Basics" style={{ top: 28, left: 20, animationDelay: '0s' }} />
            <FloatingCard emoji="🌿" text="Neural Networks" style={{ top: '42%', left: 16, animationDelay: '1.2s' }} />
            <FloatingCard emoji="🌳" text="Solar → Photosynthesis link" style={{ bottom: 60, right: 16, animationDelay: '2.1s' }} />
            <FloatingCard emoji="💡" text="Startup: Auto-Garden" style={{ top: 28, right: 16, animationDelay: '0.7s' }} />
          </div>

          {/* Decorative orb */}
          <div style={{
            position: 'absolute', bottom: -40, right: -40, width: 200, height: 200,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(200,162,200,0.3) 0%, transparent 70%)',
            filter: 'blur(30px)', pointerEvents: 'none', zIndex: -1
          }} />
        </div>
      </main>

      {/* ── Stats Bar ── */}
      <div style={{ background: 'linear-gradient(135deg,#2D1B36,#513675)', padding: '32px 32px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 24 }}>
          {[
            { label: 'Note Seeds', value: notes.filter(n=>n.status==='seed').length, icon: '🌱' },
            { label: 'Growing Ideas', value: notes.filter(n=>n.status==='growing').length, icon: '🌿' },
            { label: 'Mature Concepts', value: notes.filter(n=>n.status==='mature').length, icon: '🌳' },
            { label: 'Total Garden Nodes', value: notes.length, icon: '🏡' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28 }}>{s.icon}</div>
              <div style={{ fontSize: 36, fontWeight: 900, color: '#C8A2C8', fontFamily: 'Outfit,sans-serif', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11, color: 'rgba(200,162,200,0.6)', fontWeight: 500, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Feature Cards ── */}
      <section style={{ maxWidth: 1280, margin: '0 auto', padding: '72px 32px' }}>
        <h2 style={{ textAlign: 'center', fontFamily: 'Outfit,sans-serif', fontWeight: 800, fontSize: 32, color: '#2D1B36', marginBottom: 8 }}>
          Everything you need to grow 🌿
        </h2>
        <p style={{ textAlign: 'center', color: '#8b7aa0', fontSize: 14, marginBottom: 48 }}>
          A complete knowledge operating system powered by Python AI
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 20 }}>
          {[
            { icon: '📝', title: 'Rich Text Editor', desc: 'Write with markdown support — headings, code blocks, lists, quotes, and live preview side-by-side.', color: '#ede9fe' },
            { icon: '🕸️', title: 'Visual Mind Map', desc: 'See all your notes as an interactive node graph. Drag connections, zoom, and click to explore.', color: '#d1fae5' },
            { icon: '🤖', title: 'AI Suggestions', desc: 'Python heuristics find hidden note connections. Upgrade with your Gemini API key for deep semantic analysis.', color: '#dbeafe' },
            { icon: '📊', title: 'Growth Dashboard', desc: 'Track seeds, growing concepts, and matured knowledge with a live stats dashboard and daily logger.', color: '#fef3c7' },
            { icon: '⏳', title: 'Knowledge Timeline', desc: 'Trace your learning journey month by month — see how your understanding evolved over time.', color: '#fce7f3' },
            { icon: '🌐', title: 'Public Garden Share', desc: 'Showcase your knowledge journey publicly with a beautiful read-only presentation viewer.', color: '#ecfdf5' },
          ].map(f => (
            <div key={f.title} className="card" style={{ padding: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, marginBottom: 14 }}>
                {f.icon}
              </div>
              <h3 style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: 15, color: '#2D1B36', margin: '0 0 8px' }}>{f.title}</h3>
              <p style={{ fontSize: 12, color: '#8b7aa0', lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ textAlign: 'center', padding: '24px 32px', borderTop: '1px solid rgba(200,162,200,0.2)', fontSize: 11, color: '#b39cc0' }}>
        Lilac Garden © 2026 — Built with React + Python FastAPI + Gemini AI 🌿
      </footer>
    </div>
  );

  /* ─── App Shell ───────────────────────── */
  const renderContent = () => {
    switch (tab) {
      case 'dashboard': return <Dashboard onNewNote={openNew} onGoMap={() => setTab('map')} refresh={refresh} />;
      case 'notes':     return <NotesPanel notes={notes} onEdit={openEdit} onNew={openNew} refresh={refresh} />;
      case 'map':       return <MindMap onEditNote={openEdit} refreshTrigger={refresh} />;
      case 'ai':        return <AISuggest onRefreshMap={bump} />;
      case 'timeline':  return <Timeline onEditNote={openEdit} />;
      case 'settings':  return <Settings onTogglePublicView={() => setPublicView(true)} isPublicShared={publicShared} onSetPublicShared={setShared} />;
      default:          return null;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#FAF8FF' }}>

      {/* ── Sidebar ── */}
      <aside className="sidebar" style={{ width: 232, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'sticky', top: 0, height: '100vh', flexShrink: 0 }}>
        <div style={{ padding: '28px 16px 0' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 4px 28px', fontFamily: 'Outfit,sans-serif', fontWeight: 900, fontSize: 18, color: 'white', borderBottom: '1px solid rgba(200,162,200,0.1)', marginBottom: 16 }}>
            <span style={{ fontSize: 22 }}>🌿</span>
            <span>lilac<span style={{ color: '#C8A2C8' }}>.garden</span></span>
          </div>

          {/* New note CTA */}
          <button onClick={openNew} className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 20, fontSize: 11 }}>
            <PlusCircle size={14} /> Plant New Seed
          </button>

          {/* Nav */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {NAV.map(({ id, label, icon: Icon }) => (
              <button key={id} className={`nav-item ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom */}
        <div style={{ padding: '16px', borderTop: '1px solid rgba(200,162,200,0.08)' }}>
          <button className="nav-item" onClick={() => setTab('home')} style={{ width: '100%', color: 'rgba(253,164,175,0.7)' }}>
            <LogOut size={14} /> Leave Garden
          </button>
        </div>
      </aside>

      {/* ── Main panel ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar */}
        <header style={{
          padding: '14px 28px', background: 'rgba(250,248,255,0.85)',
          backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(200,162,200,0.18)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 20
        }}>
          <div style={{ fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: 16, color: '#2D1B36', display: 'flex', alignItems: 'center', gap: 8 }}>
            {NAV.find(n => n.id === tab) && React.createElement(NAV.find(n=>n.id===tab).icon, { size: 18, color: '#6A4C93' })}
            <span style={{ textTransform: 'capitalize' }}>{tab === 'ai' ? 'AI Studio' : tab}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 600, background: 'rgba(106,76,147,0.1)', color: '#6A4C93', padding: '3px 10px', borderRadius: 99, border: '1px solid rgba(106,76,147,0.2)' }}>
              <Zap size={10} style={{ display: 'inline', marginRight: 3 }} />
              {notes.length} notes
            </span>
            <button onClick={openNew} className="btn-primary" style={{ padding: '7px 14px', fontSize: 11 }}>
              <PlusCircle size={13} /> New Note
            </button>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, padding: '28px 32px', overflowY: 'auto', maxWidth: 1200, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
          {renderContent()}
        </main>
      </div>

      {/* ── Editor Slide-out ── */}
      {editorOpen && (
        <div
          className="editor-overlay-bg animate-fadeIn"
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}
          onClick={e => { if (e.target === e.currentTarget) setEditorOpen(false); }}
        >
          <div className="animate-slideIn" style={{ width: '100%', maxWidth: 860, height: '100%', boxShadow: '-8px 0 48px rgba(45,27,54,0.25)' }}>
            <Editor
              activeNote={activeNote}
              onSave={saveNote}
              onDelete={deleteNote}
              onCancel={() => { setEditorOpen(false); setActiveNote(null); }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
