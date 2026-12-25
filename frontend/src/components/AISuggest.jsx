import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Bot, Link2, AlertTriangle, Compass, Check, X, Loader2, PlusCircle, ArrowRight, Sparkles, Lightbulb, ChevronRight } from 'lucide-react';

export default function AISuggest({ onRefreshMap }) {
  const [suggestions, setSuggestions]   = useState([]);
  const [gaps,         setGaps]         = useState([]);
  const [path,         setPath]         = useState(null);
  const [goal,         setGoal]         = useState('');
  const [ignored,      setIgnored]      = useState(new Set());
  const [loadS, setLoadS]   = useState(false);
  const [loadG, setLoadG]   = useState(false);
  const [loadP, setLoadP]   = useState(false);
  const [successMsg, setSuccessMsg]     = useState('');
  const isGemini = !!localStorage.getItem('lilac_gemini_api_key');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoadS(true); setLoadG(true);
    try {
      const [s, g] = await Promise.all([api.getSuggestions(), api.getGaps()]);
      setSuggestions(s); setGaps(g);
    } finally { setLoadS(false); setLoadG(false); }
  };

  const connect = async (s) => {
    await api.createConnection(s.source_id, s.target_id, s.reason?.slice(0,40));
    setSuggestions(p => p.filter(x => x.source_id !== s.source_id || x.target_id !== s.target_id));
    onRefreshMap();
  };

  const ignore = (s) => setIgnored(prev => new Set([...prev, `${s.source_id}-${s.target_id}`]));

  const visible = suggestions.filter(s => !ignored.has(`${s.source_id}-${s.target_id}`));

  const genPath = async e => {
    e.preventDefault();
    if (!goal.trim()) return;
    setLoadP(true); setPath(null);
    try { setPath(await api.generateLearningPath(goal)); }
    finally { setLoadP(false); }
  };

  const importPath = async () => {
    if (!path?.length) return;
    setLoadP(true);
    try {
      const ids = [];
      for (const step of path) {
        const r = await api.createNote({ title:step.title, content:`${step.description}\n\n*Learning path for: ${goal}*`, category:step.category||'🌱 Learning', tags:`${goal.replace(/\s+/g,'')},LearningPath`, status:'seed' });
        ids.push(r.id);
      }
      for (let i=0; i<ids.length-1; i++) await api.createConnection(ids[i],ids[i+1],'Roadmap Stage');
      setSuccessMsg(`✅ Imported ${path.length} notes into your garden!`);
      setPath(null); setGoal('');
      setTimeout(()=>setSuccessMsg(''),4000);
      onRefreshMap();
    } finally { setLoadP(false); }
  };

  return (
    <div className="animate-fadeIn" style={{ display:'flex', flexDirection:'column', gap:28 }}>

      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
        <div>
          <h2 style={{ fontFamily:'Outfit,sans-serif', fontWeight:800, fontSize:22, color:'#2D1B36', margin:0, display:'flex', alignItems:'center', gap:10 }}>
            <Bot color="#6A4C93" size={24} /> AI Studio
          </h2>
          <p style={{ fontSize:12, color:'#8b7aa0', margin:'4px 0 0' }}>
            Intelligent connections, knowledge gap detection, and custom learning roadmaps
          </p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <span style={{
            fontSize:10, fontWeight:700, padding:'4px 12px', borderRadius:99,
            background: isGemini ? '#dbeafe' : 'rgba(200,162,200,0.2)',
            color: isGemini ? '#1e40af' : '#6A4C93',
            border: isGemini ? '1px solid #93c5fd' : '1px solid rgba(200,162,200,0.4)'
          }}>
            {isGemini ? '✨ Gemini AI Active' : '🤖 Local Heuristic AI'}
          </span>
          <button onClick={fetchAll} style={{ background:'rgba(106,76,147,0.1)', border:'1px solid rgba(106,76,147,0.2)', color:'#6A4C93', padding:'6px 14px', borderRadius:10, fontSize:11, fontWeight:700, cursor:'pointer' }}>
            Re-analyze Garden
          </button>
        </div>
      </div>

      {/* Two-column main grid */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* Connection Suggestions */}
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:15, color:'#2D1B36', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Link2 size={16} color="#6A4C93" /> Suggested Connections
          </h3>
          {loadS ? (
            <div className="card" style={{ padding:40, display:'flex', justifyContent:'center' }}><Loader2 size={24} className="animate-spin-slow" color="#C8A2C8" /></div>
          ) : visible.length === 0 ? (
            <div className="card" style={{ padding:32, textAlign:'center', color:'#c4b5d3', fontSize:12, fontStyle:'italic' }}>
              No new suggestions. Your garden notes are either fully mapped or need more content variety.
            </div>
          ) : visible.map((s,i) => (
            <div key={i} className="card" style={{ padding:16, display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
                <span style={{ fontWeight:700, color:'#2D1B36', flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.source_title}</span>
                <span style={{ color:'#C8A2C8', fontWeight:900, flexShrink:0 }}>↔</span>
                <span style={{ fontWeight:700, color:'#2D1B36', flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', textAlign:'right' }}>{s.target_title}</span>
              </div>
              <p style={{ fontSize:11, color:'#8b7aa0', fontStyle:'italic', margin:0, lineHeight:1.5, background:'#f8f4ff', padding:'8px 12px', borderRadius:10 }}>
                "{s.reason}"
              </p>
              <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
                <button onClick={()=>ignore(s)} style={{ background:'none', border:'1px solid #e5e7eb', color:'#9ca3af', padding:'5px 12px', borderRadius:8, fontSize:10, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                  <X size={10} /> Ignore
                </button>
                <button onClick={()=>connect(s)} className="btn-primary" style={{ padding:'5px 14px', fontSize:10 }}>
                  <Check size={10} /> Approve
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Knowledge Gaps */}
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:15, color:'#2D1B36', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <AlertTriangle size={16} color="#6A4C93" /> Knowledge Gaps
          </h3>
          {loadG ? (
            <div className="card" style={{ padding:40, display:'flex', justifyContent:'center' }}><Loader2 size={24} className="animate-spin-slow" color="#C8A2C8" /></div>
          ) : gaps.map((g,i) => (
            <div key={i} className="card" style={{ padding:18, display:'flex', gap:14 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:'#fef3c7', color:'#92400e', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:2 }}>
                <Lightbulb size={18} />
              </div>
              <div style={{ flex:1 }}>
                <h4 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:12, color:'#2D1B36', margin:'0 0 6px' }}>{g.topic}</h4>
                <p style={{ fontSize:11, color:'#8b7aa0', lineHeight:1.55, margin:'0 0 8px' }}>{g.explanation}</p>
                <div style={{ background:'rgba(106,76,147,0.08)', borderRadius:8, padding:'6px 10px', fontSize:10, fontWeight:600, color:'#6A4C93' }}>
                  💡 {g.suggested_action}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Learning Path Generator */}
      <div className="card" style={{ padding:28 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'linear-gradient(135deg,#C8A2C8,#6A4C93)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Compass size={20} color="white" />
          </div>
          <div>
            <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:15, color:'#2D1B36', margin:0 }}>Learning Path Generator</h3>
            <p style={{ fontSize:11, color:'#8b7aa0', margin:0 }}>Enter a topic to get a custom multi-step learning roadmap seeded into your garden</p>
          </div>
        </div>

        <form onSubmit={genPath} style={{ display:'flex', gap:10, marginBottom:16 }}>
          <input
            className="input-field"
            style={{ flex:1 }}
            placeholder="e.g. Quantum Computing, System Design, Behavioral Psychology..."
            value={goal}
            onChange={e=>setGoal(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary" disabled={loadP||!goal.trim()}>
            {loadP ? <Loader2 size={14} className="animate-spin-slow" /> : <><Sparkles size={14}/> Generate</>}
          </button>
        </form>

        {successMsg && (
          <div style={{ background:'#d1fae5', border:'1px solid #a7f3d0', borderRadius:12, padding:'10px 16px', fontSize:11, color:'#065f46', fontWeight:600, marginBottom:16 }}>
            {successMsg}
          </div>
        )}

        {path && (
          <div className="animate-fadeIn" style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <h4 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:13, color:'#2D1B36', margin:0 }}>
                Roadmap for: <span style={{ color:'#6A4C93' }}>{goal}</span>
              </h4>
              <button onClick={importPath} className="btn-primary" disabled={loadP}>
                <PlusCircle size={13} /> Import into Garden
              </button>
            </div>
            <div style={{ position:'relative', paddingLeft:24, borderLeft:'2px solid rgba(200,162,200,0.35)' }}>
              {path.map((step,i) => (
                <div key={i} style={{ position:'relative', marginBottom:16 }}>
                  <div style={{ position:'absolute', left:-31, top:4, width:14, height:14, borderRadius:'50%', border:'2px solid #6A4C93', background:'white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, fontWeight:900, color:'#6A4C93' }}>
                    {i+1}
                  </div>
                  <div style={{ background:'white', border:'1px solid rgba(200,162,200,0.18)', borderRadius:12, padding:'12px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                      <span style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:12, color:'#2D1B36' }}>{step.title}</span>
                      <span style={{ background:'rgba(200,162,200,0.15)', color:'#6A4C93', borderRadius:99, padding:'1px 8px', fontSize:9, fontWeight:800 }}>
                        {step.category||'🌱 Learning'}
                      </span>
                    </div>
                    <p style={{ fontSize:11, color:'#8b7aa0', lineHeight:1.55, margin:0 }}>{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
