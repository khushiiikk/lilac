import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Sprout, Leaf, TreeDeciduous, Plus, Calendar, ArrowRight, TrendingUp, Flame } from 'lucide-react';

export default function Dashboard({ onNewNote, onGoMap, refresh }) {
  const [stats,    setStats]    = useState({ seed:0, growing:0, mature:0, total:0 });
  const [cats,     setCats]     = useState([]);
  const [recent,   setRecent]   = useState([]);
  const [seedText, setSeedText] = useState('');
  const [seedCount, setSeedCount] = useState(0);
  const [msg,      setMsg]      = useState('');
  const [loading,  setLoading]  = useState(true);

  useEffect(() => { load(); }, [refresh]);

  const load = async () => {
    setLoading(true);
    try {
      const [notes, seeds] = await Promise.all([api.getNotes(), api.getDailySeeds()]);
      const c = { seed:0, growing:0, mature:0 };
      const catMap = {};
      notes.forEach(n => {
        if (c[n.status] !== undefined) c[n.status]++;
        catMap[n.category] = (catMap[n.category]||0)+1;
      });
      setStats({ ...c, total: notes.length });
      setCats(Object.entries(catMap).map(([k,v]) => ({ name:k, count:v, pct: notes.length ? Math.round(v/notes.length*100):0 })).sort((a,b)=>b.count-a.count));
      setRecent(notes.slice(0,4));
      setSeedCount(seeds.length);
    } finally { setLoading(false); }
  };

  const plantSeed = async e => {
    e.preventDefault();
    if (!seedText.trim()) return;
    await api.createDailySeed(seedText);
    const title = seedText.length > 30 ? seedText.slice(0,30)+'…' : seedText;
    await api.createNote({ title:`Seed: ${title}`, content:seedText, category:'🧠 Personal Thoughts', tags:'DailySeed', status:'seed' });
    setSeedText(''); setMsg('🌱 Seed planted successfully!');
    setTimeout(()=>setMsg(''), 3500);
    load();
  };

  const catColor = cat => {
    if (cat.includes('Learning')) return { bar:'#52b788', bg:'#d1fae5', text:'#065f46' };
    if (cat.includes('Ideas'))    return { bar:'#a87bc8', bg:'#ede9fe', text:'#5b21b6' };
    if (cat.includes('Research')) return { bar:'#60a5fa', bg:'#dbeafe', text:'#1e3a8a' };
    return { bar:'#f472b6', bg:'#fce7f3', text:'#9f1239' };
  };

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:280 }}>
      <div style={{ width:40, height:40, borderRadius:'50%', border:'3px solid #C8A2C8', borderTopColor:'#6A4C93', animation:'spin-slow 0.8s linear infinite' }} />
    </div>
  );

  return (
    <div className="animate-fadeIn" style={{ display:'flex', flexDirection:'column', gap:28 }}>

      {/* Hero welcome banner */}
      <div style={{
        borderRadius:24, overflow:'hidden', position:'relative',
        background:'linear-gradient(135deg,#2D1B36 0%,#513675 55%,#6A4C93 100%)',
        padding:'36px 40px', boxShadow:'0 12px 48px rgba(45,27,54,0.3)'
      }}>
        {/* Decorative orb */}
        <div style={{ position:'absolute', right:-40, top:-40, width:240, height:240, borderRadius:'50%', background:'radial-gradient(circle,rgba(200,162,200,0.18),transparent 70%)', pointerEvents:'none' }} />
        <div style={{ position:'relative', zIndex:1 }}>
          <p style={{ fontSize:11, fontWeight:700, color:'rgba(200,162,200,0.7)', textTransform:'uppercase', letterSpacing:'0.1em', margin:'0 0 10px' }}>🌿 Knowledge Garden</p>
          <h1 style={{ fontFamily:'Outfit,sans-serif', fontWeight:900, fontSize:'clamp(22px,3vw,32px)', color:'white', margin:'0 0 12px', lineHeight:1.15 }}>
            Welcome back, Gardener 🌱
          </h1>
          <p style={{ fontSize:13, color:'rgba(232,221,255,0.75)', maxWidth:480, margin:'0 0 24px', lineHeight:1.65 }}>
            Your garden has <strong style={{color:'#C8A2C8'}}>{stats.total}</strong> notes growing across different categories. 
            Keep planting seeds and connecting branches to grow your knowledge tree.
          </p>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            <button onClick={onNewNote} className="btn-primary" style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(8px)', border:'1px solid rgba(255,255,255,0.2)', boxShadow:'none' }}>
              <Plus size={14} /> Plant New Seed
            </button>
            <button onClick={onGoMap} style={{ background:'transparent', border:'1px solid rgba(200,162,200,0.3)', color:'rgba(232,221,255,0.8)', padding:'10px 18px', borderRadius:12, fontSize:12, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:6, transition:'all 0.2s' }}>
              View Mind Map <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:16 }}>
        {[
          { label:'Planted Seeds',   value:stats.seed,    icon:<Sprout size={22} />,       bg:'#fef9c3', color:'#854d0e', accent:'#ca8a04' },
          { label:'Growing Concepts',value:stats.growing, icon:<Leaf size={22} />,          bg:'#dcfce7', color:'#15803d', accent:'#16a34a' },
          { label:'Mature Knowledge',value:stats.mature,  icon:<TreeDeciduous size={22} />, bg:'#ede9fe', color:'#6d28d9', accent:'#7c3aed' },
          { label:'Total Garden Nodes',value:stats.total, icon:<TrendingUp size={22} />,    bg:'#dbeafe', color:'#1e40af', accent:'#2563eb' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding:'20px 24px', display:'flex', alignItems:'center', gap:14 }}>
            <div style={{ width:48, height:48, borderRadius:14, background:s.bg, color:s.color, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontFamily:'Outfit,sans-serif', fontWeight:900, fontSize:26, color:'#2D1B36', lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:10, color:'#8b7aa0', fontWeight:600, marginTop:2 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Two column layout */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* Daily Seed Logger */}
        <div className="card" style={{ padding:24 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:'linear-gradient(135deg,#C8A2C8,#6A4C93)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Flame size={18} color="white" />
            </div>
            <div>
              <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:14, color:'#2D1B36', margin:0 }}>Daily Knowledge Seed</h3>
              <p style={{ fontSize:10, color:'#a87bc8', margin:0 }}>{seedCount} seeds logged this session</p>
            </div>
          </div>
          <form onSubmit={plantSeed} style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <textarea
              className="input-field"
              rows={4}
              placeholder="What did you learn or discover today? Just one sentence is enough..."
              value={seedText}
              onChange={e => setSeedText(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={!seedText.trim()} style={{ alignSelf:'flex-end' }}>
              <Sprout size={14} /> Plant Seed
            </button>
          </form>
          {msg && (
            <div style={{ marginTop:10, background:'#d1fae5', border:'1px solid #a7f3d0', borderRadius:10, padding:'8px 14px', fontSize:11, color:'#065f46', fontWeight:600 }}>
              {msg}
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:14, color:'#2D1B36', margin:'0 0 16px' }}>🗂️ Garden Composition</h3>
          {cats.length === 0 ? (
            <p style={{ color:'#c4b5d3', fontSize:12, fontStyle:'italic' }}>No notes yet. Plant your first seed!</p>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {cats.map(c => {
                const cs = catColor(c.name);
                return (
                  <div key={c.name} style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:11, fontWeight:700, color:'#2D1B36' }}>{c.name}</span>
                      <span style={{ fontSize:10, color:'#a87bc8', fontWeight:600 }}>{c.count} notes ({c.pct}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width:`${c.pct}%`, background:cs.bar }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Notes */}
      <div className="card" style={{ padding:24 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <h3 style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:14, color:'#2D1B36', margin:0 }}>🕒 Recently Planted</h3>
          <button onClick={onNewNote} style={{ background:'none', border:'none', cursor:'pointer', fontSize:11, fontWeight:700, color:'#6A4C93', display:'flex', alignItems:'center', gap:4 }}>
            <Plus size={13} /> Add Note
          </button>
        </div>
        {recent.length === 0 ? (
          <p style={{ color:'#c4b5d3', fontSize:12, fontStyle:'italic', textAlign:'center', padding:'24px 0' }}>Your garden is empty. Plant the first seed!</p>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', gap:12 }}>
            {recent.map(n => {
              const cs = catColor(n.category);
              return (
                <div key={n.id} style={{ border:`1px solid rgba(200,162,200,0.2)`, borderRadius:14, padding:14, cursor:'pointer', transition:'all 0.2s' }}
                  onMouseOver={e=>e.currentTarget.style.background='#f8f4ff'}
                  onMouseOut={e=>e.currentTarget.style.background='white'}
                  onClick={onNewNote}
                >
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                    <span style={{ ...cs, borderRadius:99, padding:'2px 7px', fontSize:9, fontWeight:800, textTransform:'uppercase' }}>
                      {n.category.replace(/[^\w\s]/g,'').trim().split(' ')[0]}
                    </span>
                    <span>{n.status==='seed'?'🌱':n.status==='growing'?'🌿':'🌳'}</span>
                  </div>
                  <p style={{ fontFamily:'Outfit,sans-serif', fontWeight:700, fontSize:12, color:'#2D1B36', margin:'0 0 6px', lineHeight:1.3, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
                    {n.title}
                  </p>
                  <p style={{ fontSize:10, color:'#8b7aa0', lineHeight:1.5, margin:0, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
                    {n.content}
                  </p>
                  <div style={{ fontSize:9, color:'#c4b5d3', marginTop:8, display:'flex', alignItems:'center', gap:4 }}>
                    <Calendar size={9} />
                    {new Date(n.created_at).toLocaleDateString()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
