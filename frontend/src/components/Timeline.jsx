import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Calendar, Clock, Tag, ArrowUpRight } from 'lucide-react';

export default function Timeline({ onEditNote }) {
  const [timelineData, setTimelineData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTimelineNotes();
  }, []);

  const fetchTimelineNotes = async () => {
    try {
      setLoading(true);
      const notes = await api.getNotes();
      
      // Sort notes by created_at descending
      const sorted = [...notes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      // Group by Month Year
      const grouped = {};
      sorted.forEach(note => {
        const date = new Date(note.created_at);
        const monthYear = date.toLocaleString('default', { month: 'long', year: 'numeric' });
        
        if (!grouped[monthYear]) {
          grouped[monthYear] = [];
        }
        grouped[monthYear].push(note);
      });
      
      setTimelineData(grouped);
    } catch (err) {
      console.error("Error fetching timeline data:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    } catch (e) {
      return '';
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'seed') return '🌱';
    if (status === 'growing') return '🌿';
    return '🌳';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-lilac"></div>
      </div>
    );
  }

  const months = Object.keys(timelineData);

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="pb-4 border-b border-lilac/20">
        <h2 className="text-xl font-bold text-darkplum font-display flex items-center">
          <Clock className="mr-2 text-deeppurple" size={24} />
          Knowledge Timeline View
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Trace the organic evolution of your learning journey from the day you planted your first idea.
        </p>
      </div>

      {months.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-2xl border border-lilac/20 text-xs text-gray-400 italic">
          No timeline records. Start creating notes and planting ideas to see your journey grow.
        </div>
      ) : (
        <div className="relative border-l-2 border-lilac/30 ml-4 md:ml-32 space-y-12">
          {months.map((monthYear, mIdx) => (
            <div key={mIdx} className="relative">
              {/* Month Indicator Bubble (Absolute positioned to the left) */}
              <div className="absolute -left-[14px] top-0 w-6 h-6 rounded-full border-4 border-deeppurple bg-softwhite z-10 shadow-sm flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-deeppurple"></span>
              </div>
              
              {/* Left Label for Desktop */}
              <div className="hidden md:block absolute -left-36 top-0 text-right w-28 text-xs font-bold text-deeppurple-dark font-display leading-tight">
                {monthYear}
              </div>

              {/* Month Group Title for Mobile */}
              <div className="md:hidden pl-4 mb-4 text-xs font-bold text-deeppurple-dark uppercase tracking-wider">
                {monthYear}
              </div>

              {/* Notes list under this month */}
              <div className="pl-4 md:pl-6 space-y-4">
                {timelineData[monthYear].map((note) => (
                  <div 
                    key={note.id}
                    onClick={() => onEditNote(note)}
                    className="group cursor-pointer bg-white p-5 rounded-2xl border border-lilac/15 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center space-x-2 text-[10px] font-semibold">
                        <span className="text-gray-400 flex items-center">
                          <Calendar size={11} className="mr-0.5" />
                          {formatTime(note.created_at)}
                        </span>
                        <span className="text-deeppurple/70">{note.category}</span>
                        <span className="text-gray-300">|</span>
                        <span>{getStatusIcon(note.status)} {note.status}</span>
                      </div>
                      
                      <h3 className="text-xs font-bold text-darkplum group-hover:text-deeppurple transition-colors flex items-center font-display">
                        {note.title}
                        <ArrowUpRight size={12} className="ml-1 text-gray-400 group-hover:text-deeppurple opacity-0 group-hover:opacity-100 transition-all" />
                      </h3>
                      
                      <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">
                        {note.content}
                      </p>

                      <div className="flex flex-wrap gap-1">
                        {note.tags.split(',').filter(Boolean).map((tag, tIdx) => (
                          <span key={tIdx} className="text-[9px] px-1.5 py-0.5 rounded-full bg-lilac/10 text-deeppurple-dark font-semibold">
                            #{tag.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
