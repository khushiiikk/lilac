import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  Handle,
  Position
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { api } from '../services/api';
import { Eye, Edit, Trash2, Link2, Info, Search, HelpCircle } from 'lucide-react';

// Custom Node Component representing a Seed/Plant in the Garden
const GardenNode = ({ data }) => {
  const { title, category, status, isSelected } = data;
  
  // Decide styling based on category and status
  const categoryColors = {
    '🌱 Learning': {
      bg: 'bg-emerald-50/90',
      border: 'border-emerald-400',
      text: 'text-emerald-900',
      glow: 'shadow-emerald-100',
      badge: 'bg-emerald-100 text-emerald-800'
    },
    '💡 Ideas': {
      bg: 'bg-purple-50/90',
      border: 'border-lilac',
      text: 'text-purple-900',
      glow: 'shadow-purple-100',
      badge: 'bg-purple-100 text-purple-800'
    },
    '📚 Research': {
      bg: 'bg-sky-50/90',
      border: 'border-sky-400',
      text: 'text-sky-900',
      glow: 'shadow-sky-100',
      badge: 'bg-sky-100 text-sky-800'
    },
    '🧠 Personal Thoughts': {
      bg: 'bg-rose-50/90',
      border: 'border-rose-400',
      text: 'text-rose-900',
      glow: 'shadow-rose-100',
      badge: 'bg-rose-100 text-rose-800'
    }
  };

  const style = categoryColors[category] || {
    bg: 'bg-white',
    border: 'border-gray-300',
    text: 'text-gray-800',
    glow: 'shadow-gray-100',
    badge: 'bg-gray-100 text-gray-800'
  };

  const statusIcons = {
    seed: '🌱',
    growing: '🌿',
    mature: '🌳'
  };

  return (
    <div 
      className={`px-4 py-3.5 rounded-2xl border-2 ${style.bg} ${style.border} ${style.text} shadow-md transition-all duration-300 flex flex-col items-center justify-center min-w-[140px] max-w-[200px] text-center ${
        isSelected ? 'ring-4 ring-deeppurple scale-105 shadow-xl' : 'hover:scale-102 hover:shadow-lg'
      }`}
    >
      {/* Input handles for connections */}
      <Handle type="target" position={Position.Top} className="!bg-deeppurple" />
      <Handle type="source" position={Position.Bottom} className="!bg-deeppurple" />
      <Handle type="target" position={Position.Left} className="!bg-deeppurple" />
      <Handle type="source" position={Position.Right} className="!bg-deeppurple" />

      {/* Node Content */}
      <span className="text-xl mb-1 filter drop-shadow-sm">{statusIcons[status] || '🌱'}</span>
      <div className="font-bold text-xs leading-tight tracking-tight font-display mb-1 truncate w-full">
        {title}
      </div>
      <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-extrabold tracking-wider uppercase ${style.badge}`}>
        {category.replace(/[^\w\s]/g, '').trim()}
      </span>
    </div>
  );
};

export default function MindMap({ onEditNote, refreshTrigger }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [rawNotes, setRawNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isManualConnectOpen, setIsManualConnectOpen] = useState(false);
  const [connectSource, setConnectSource] = useState('');
  const [connectTarget, setConnectTarget] = useState('');
  const [connectingNotesList, setConnectingNotesList] = useState([]);

  // Bind custom node types
  const nodeTypes = useMemo(() => ({
    gardenNode: GardenNode
  }), []);

  // Fetch map details
  const loadMapData = useCallback(async () => {
    try {
      const notes = await api.getNotes();
      const connections = await api.getConnections();
      setRawNotes(notes);
      setConnectingNotesList(notes);

      // Layout Notes in Clusters based on Category
      // Coordinates of category cluster centers
      const clusterCenters = {
        '🌱 Learning': { x: 100, y: 100 },
        '💡 Ideas': { x: 650, y: 100 },
        '📚 Research': { x: 100, y: 500 },
        '🧠 Personal Thoughts': { x: 650, y: 500 }
      };

      // Count notes per category for radial offsets
      const catCount = {};

      const formattedNodes = notes.map((note, index) => {
        const cat = note.category;
        const center = clusterCenters[cat] || { x: 300, y: 300 };
        
        catCount[cat] = (catCount[cat] || 0) + 1;
        const noteIndexInCat = catCount[cat];
        
        // Arrange nodes of same category in a circle around the cluster center
        const angle = (noteIndexInCat * 2 * Math.PI) / 8; // Max 8 nodes radial offset, then wraps
        const radius = 120 + Math.floor((noteIndexInCat - 1) / 8) * 60;
        
        const posX = center.x + Math.cos(angle) * radius;
        const posY = center.y + Math.sin(angle) * radius;

        return {
          id: note.id.toString(),
          type: 'gardenNode',
          position: { x: posX, y: posY },
          data: { 
            title: note.title, 
            category: note.category, 
            status: note.status,
            isSelected: selectedNote?.id === note.id
          }
        };
      });

      // Format connection links
      const formattedEdges = connections.map((conn) => ({
        id: `e-${conn.source_id}-${conn.target_id}`,
        source: conn.source_id.toString(),
        target: conn.target_id.toString(),
        label: conn.label || '',
        animated: true,
        style: { stroke: '#C8A2C8', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#6A4C93',
          width: 15,
          height: 15
        }
      }));

      setNodes(formattedNodes);
      setEdges(formattedEdges);
    } catch (err) {
      console.error("Error loading map data:", err);
    }
  }, [selectedNote, setNodes, setEdges]);

  useEffect(() => {
    loadMapData();
  }, [refreshTrigger, loadMapData]);

  // Click handler on nodes
  const onNodeClick = useCallback((event, node) => {
    const noteId = parseInt(node.id);
    const matched = rawNotes.find(n => n.id === noteId);
    if (matched) {
      setSelectedNote(matched);
      // Highlight selected node
      setNodes(nds => nds.map(n => ({
        ...n,
        data: {
          ...n.data,
          isSelected: n.id === node.id
        }
      })));
    }
  }, [rawNotes, setNodes]);

  // Handle Drag connections directly in React Flow canvas
  const onConnect = useCallback(async (params) => {
    const sourceId = parseInt(params.source);
    const targetId = parseInt(params.target);
    if (sourceId && targetId) {
      try {
        await api.createConnection(sourceId, targetId, 'Related Branch');
        loadMapData();
      } catch (err) {
        console.error("Failed to save connection:", err);
      }
    }
  }, [loadMapData]);

  // Handle node search / search mapping focus
  const handleSearchFocus = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    const term = searchQuery.toLowerCase();
    const found = rawNotes.find(n => n.title.toLowerCase().includes(term) || n.content.toLowerCase().includes(term));
    if (found) {
      setSelectedNote(found);
      // Highlight in nodes array
      setNodes(nds => nds.map(n => ({
        ...n,
        data: {
          ...n.data,
          isSelected: n.id === found.id.toString()
        }
      })));
    }
  };

  const handleManualConnection = async (e) => {
    e.preventDefault();
    if (!connectSource || !connectTarget || connectSource === connectTarget) return;

    try {
      await api.createConnection(parseInt(connectSource), parseInt(connectTarget), 'Related Branch');
      setIsManualConnectOpen(false);
      setConnectSource('');
      setConnectTarget('');
      loadMapData();
    } catch (err) {
      console.error("Error creating connection:", err);
    }
  };

  const handleSeverConnection = async () => {
    if (!selectedNote) return;
    // Find any connection details relating to selectedNote
    const edgesToDelete = edges.filter(e => e.source === selectedNote.id.toString() || e.target === selectedNote.id.toString());
    
    if (edgesToDelete.length === 0) return;
    
    // Deletes the first edge found (simpler UI; we delete connections by matching IDs)
    const edge = edgesToDelete[0];
    try {
      await api.deleteConnection(parseInt(edge.source), parseInt(edge.target));
      setSelectedNote(null);
      loadMapData();
    } catch (err) {
      console.error("Failed to sever connection:", err);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row bg-white rounded-2xl border border-lilac/20 shadow-sm overflow-hidden h-[calc(100vh-12rem)] animate-fadeIn">
      
      {/* Mind Map Canvas Area */}
      <div className="flex-1 relative h-2/3 lg:h-full bg-softwhite/10">
        
        {/* Map Header Toolbar */}
        <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2 items-center">
          <form onSubmit={handleSearchFocus} className="flex bg-white/80 backdrop-blur border border-lilac/30 rounded-xl shadow-sm overflow-hidden text-xs">
            <input
              type="text"
              placeholder="Find node in garden..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-2 w-48 focus:outline-none"
            />
            <button type="submit" className="px-3 bg-lilac/20 text-deeppurple hover:bg-lilac/30 transition-colors">
              <Search size={14} />
            </button>
          </form>

          <button
            onClick={() => setIsManualConnectOpen(true)}
            className="px-3 py-2 bg-white/80 backdrop-blur hover:bg-lilac/10 text-xs font-bold text-deeppurple border border-lilac/30 rounded-xl shadow-sm flex items-center space-x-1"
          >
            <Link2 size={13} />
            <span>Connect Notes</span>
          </button>
        </div>

        {/* Legend Information panel */}
        <div className="absolute bottom-4 left-4 z-10 p-3 bg-white/80 backdrop-blur border border-lilac/20 rounded-xl shadow-sm text-[10px] space-y-1.5 hidden md:block">
          <div className="font-bold text-darkplum mb-1">Garden Map Guide</div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <span>🌱 Learning</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
            <span>💡 Ideas</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
            <span>📚 Research</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
            <span>🧠 Thoughts</span>
          </div>
          <div className="text-gray-400 pt-1 flex items-center">
            <HelpCircle size={10} className="mr-0.5" />
            Drag handles to link ideas!
          </div>
        </div>

        {/* React Flow Component */}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          className="w-full h-full"
        >
          <Controls />
          <MiniMap nodeColor={(node) => {
            if (node.data?.category?.includes('Learning')) return '#a7f3d0';
            if (node.data?.category?.includes('Ideas')) return '#e9d5ff';
            if (node.data?.category?.includes('Research')) return '#bae6fd';
            return '#fecdd3';
          }} />
          <Background color="#ccc" gap={16} />
        </ReactFlow>
      </div>

      {/* Connection Drawer Side Panel */}
      <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-lilac/20 flex flex-col h-1/3 lg:h-full bg-softwhite/30 overflow-y-auto">
        {selectedNote ? (
          <div className="p-6 flex flex-col h-full justify-between space-y-6 animate-fadeIn">
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                  selectedNote.category.includes('Learning') ? 'bg-green-100 text-green-800' :
                  selectedNote.category.includes('Ideas') ? 'bg-purple-100 text-purple-800' :
                  selectedNote.category.includes('Research') ? 'bg-blue-100 text-blue-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {selectedNote.category}
                </span>
                <span className="text-xs">{selectedNote.status === 'seed' ? '🌱 Seed' : selectedNote.status === 'growing' ? '🌿 Growing' : '🌳 Mature'}</span>
              </div>
              
              <h3 className="text-lg font-bold text-darkplum font-display leading-tight">{selectedNote.title}</h3>
              <p className="text-xs text-gray-600 line-clamp-6 leading-relaxed">{selectedNote.content}</p>
              
              <div className="flex flex-wrap gap-1">
                {selectedNote.tags.split(',').filter(Boolean).map((t, idx) => (
                  <span key={idx} className="text-[10px] px-2 py-0.5 bg-white border border-lilac/20 rounded-full text-deeppurple">
                    #{t.trim()}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-lilac/10">
              <button
                onClick={() => onEditNote(selectedNote)}
                className="w-full py-2.5 rounded-xl bg-deeppurple hover:bg-deeppurple-dark text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-sm"
              >
                <Edit size={13} />
                <span>Tend to Note (Edit)</span>
              </button>
              
              {edges.some(e => e.source === selectedNote.id.toString() || e.target === selectedNote.id.toString()) && (
                <button
                  onClick={handleSeverConnection}
                  className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5"
                >
                  <Trash2 size={13} />
                  <span>Sever Next Connection</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center flex flex-col items-center justify-center h-full text-gray-400 space-y-3">
            <Info size={32} className="text-lilac" />
            <div className="text-xs font-bold">Select a Note Node</div>
            <p className="text-[11px] max-w-xs leading-normal">
              Click a plant node on the visual canvas to see its concepts, modify it, or manage its connection branches.
            </p>
          </div>
        )}
      </div>

      {/* Manual Connection Overlay Modal */}
      {isManualConnectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-darkplum/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white p-6 rounded-2xl border border-lilac/30 shadow-2xl w-full max-w-md space-y-4">
            <h3 className="text-lg font-bold text-darkplum font-display">Grow a Connection Branch</h3>
            <p className="text-xs text-gray-500">
              Select two notes to visually connect them in the garden network with a relation line.
            </p>
            <form onSubmit={handleManualConnection} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600">Source Note</label>
                <select
                  value={connectSource}
                  onChange={(e) => setConnectSource(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-lilac/20 text-xs text-darkplum focus:outline-none"
                  required
                >
                  <option value="">-- Select Source Note --</option>
                  {connectingNotesList.map(n => (
                    <option key={n.id} value={n.id}>{n.title} ({n.category})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600">Target Note</label>
                <select
                  value={connectTarget}
                  onChange={(e) => setConnectTarget(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-lilac/20 text-xs text-darkplum focus:outline-none"
                  required
                >
                  <option value="">-- Select Target Note --</option>
                  {connectingNotesList.map(n => (
                    <option key={n.id} value={n.id}>{n.title} ({n.category})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsManualConnectOpen(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-500 rounded-xl text-xs hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!connectSource || !connectTarget || connectSource === connectTarget}
                  className="px-4 py-2 bg-deeppurple hover:bg-deeppurple-dark text-white rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Grow Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
