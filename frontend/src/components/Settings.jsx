import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Settings as SettingsIcon, Key, Database, Share2, Eye, ShieldAlert, Download, Upload, CheckCircle } from 'lucide-react';

export default function Settings({ onTogglePublicView, isPublicShared, onSetPublicShared }) {
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    const key = localStorage.getItem('lilac_gemini_api_key');
    if (key) {
      setApiKey(key);
      setKeySaved(true);
    }
  }, []);

  const handleSaveKey = (e) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    
    localStorage.setItem('lilac_gemini_api_key', apiKey.trim());
    setKeySaved(true);
    triggerSuccess('Gemini API key configured successfully! Real AI features are now activated.');
  };

  const handleDeleteKey = () => {
    localStorage.removeItem('lilac_gemini_api_key');
    setApiKey('');
    setKeySaved(false);
    triggerSuccess('Gemini API key removed. Lilac has reverted to local heuristic AI mode.');
  };

  const triggerSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 4500);
  };

  const handleExportData = async () => {
    try {
      const notes = await api.getNotes();
      const connections = await api.getConnections();
      const exportObject = {
        app: "Lilac Personal Knowledge Garden",
        exported_at: new Date().toISOString(),
        notes,
        connections
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObject, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `lilac_garden_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      triggerSuccess('Your knowledge garden data has been compiled and downloaded as JSON!');
    } catch (err) {
      console.error("Export failed:", err);
      setErrorMessage('Failed to compile data export.');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current.click();
  };

  const handleImportData = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importData = JSON.parse(event.target.result);
        if (!importData.notes || !importData.connections) {
          throw new Error("Invalid backup file structure.");
        }

        let importedNotesCount = 0;
        let importedConnsCount = 0;

        // Post notes to backend
        // Maintain a mapping from old note IDs to newly generated note IDs
        const idMapping = {};

        for (const note of importData.notes) {
          const res = await api.createNote({
            title: note.title,
            content: note.content,
            category: note.category,
            tags: note.tags,
            status: note.status
          });
          idMapping[note.id] = res.id;
          importedNotesCount++;
        }

        // Post connections using mapped IDs
        for (const conn of importData.connections) {
          const newSourceId = idMapping[conn.source_id];
          const newTargetId = idMapping[conn.target_id];
          if (newSourceId && newTargetId) {
            await api.createConnection(newSourceId, newTargetId, conn.label || 'Imported Link');
            importedConnsCount++;
          }
        }

        triggerSuccess(`Import successful! Seeded ${importedNotesCount} notes and grew ${importedConnsCount} connection branches.`);
      } catch (err) {
        console.error("Import failed:", err);
        setErrorMessage('Failed to import file. Make sure it is a valid Lilac JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="pb-4 border-b border-lilac/20">
        <h2 className="text-xl font-bold text-darkplum font-display flex items-center">
          <SettingsIcon className="mr-2 text-deeppurple" size={24} />
          Garden Config & Settings
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Configure security, external AI capabilities, backups, and public garden sharing.
        </p>
      </div>

      {/* Success/Error Alerts */}
      {successMessage && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-800 rounded-2xl text-xs flex items-center space-x-2 animate-fadeIn">
          <CheckCircle size={16} className="text-green-600" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs flex items-center space-x-2 animate-fadeIn">
          <ShieldAlert size={16} className="text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Gemini API Key Box */}
      <div className="p-6 rounded-2xl bg-white border border-lilac/25 shadow-sm space-y-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Key size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-darkplum font-display">Gemini AI Model Configurations</h3>
            <p className="text-[10px] text-gray-500">Provide a Gemini API Key to enable genuine semantic search, logical gap analysis, and dynamic learning roads.</p>
          </div>
        </div>

        <form onSubmit={handleSaveKey} className="space-y-4 pt-2">
          <div className="flex flex-col md:flex-row gap-2">
            <input
              type="password"
              placeholder={keySaved ? "••••••••••••••••••••••••••••••••" : "Paste your Google Gemini API Key..."}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              disabled={keySaved}
              className="flex-1 p-2.5 rounded-xl border border-lilac/20 text-xs text-darkplum focus:outline-none focus:ring-2 focus:ring-lilac focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400"
              required
            />
            {keySaved ? (
              <button
                type="button"
                onClick={handleDeleteKey}
                className="px-4 py-2.5 rounded-xl bg-red-50 text-red-600 border border-red-100 text-xs font-semibold hover:bg-red-100 transition-colors"
              >
                Delete Key
              </button>
            ) : (
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-deeppurple text-white text-xs font-semibold hover:bg-deeppurple-dark transition-colors shadow-sm"
              >
                Save API Key
              </button>
            )}
          </div>
          <div className="p-3 bg-softwhite rounded-xl text-[10px] text-gray-500 leading-normal border border-lilac/10 flex items-start space-x-2">
            <ShieldAlert size={14} className="text-deeppurple flex-shrink-0 mt-0.5" />
            <span>
              Your API Key is saved locally in your browser's <code>localStorage</code> and is transmitted securely directly to the backend server in request headers. It is never stored on the server's disk.
            </span>
          </div>
        </form>
      </div>

      {/* Database Backup Box */}
      <div className="p-6 rounded-2xl bg-white border border-lilac/25 shadow-sm space-y-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-purple-50 text-deeppurple rounded-lg">
            <Database size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-darkplum font-display">Database Backup & Restores</h3>
            <p className="text-[10px] text-gray-500">Import or export your entire knowledge garden data (notes, statuses, and mind map connection edges).</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            onClick={handleExportData}
            className="px-4 py-2.5 rounded-xl border border-lilac/20 hover:bg-lilac/5 text-darkplum text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Download size={14} />
            <span>Export Garden (JSON)</span>
          </button>
          
          <button
            onClick={handleImportClick}
            className="px-4 py-2.5 rounded-xl border border-lilac/20 hover:bg-lilac/5 text-darkplum text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Upload size={14} />
            <span>Import Backup (JSON)</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportData}
            accept=".json"
            className="hidden"
          />
        </div>
      </div>

      {/* Public Share Box */}
      <div className="p-6 rounded-2xl bg-white border border-lilac/25 shadow-sm space-y-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Share2 size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-darkplum font-display">Public Presentation Sharing</h3>
            <p className="text-[10px] text-gray-500">Allow others to explore a read-only presentation of your knowledge garden.</p>
          </div>
        </div>

        <div className="pt-2 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-700">Enable Public Share Mode</span>
            <button
              onClick={() => onSetPublicShared(!isPublicShared)}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                isPublicShared ? 'bg-deeppurple' : 'bg-gray-200'
              }`}
            >
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                isPublicShared ? 'left-7' : 'left-1'
              }`}></span>
            </button>
          </div>

          {isPublicShared && (
            <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-3 animate-fadeIn">
              <p className="text-[10px] text-gray-600 leading-normal">
                Your garden sharing is active! You can view the shareable presentation link by clicking the button below:
              </p>
              <button
                onClick={onTogglePublicView}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-colors"
              >
                <Eye size={13} />
                <span>View Shareable Garden</span>
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
