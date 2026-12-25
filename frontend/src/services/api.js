const getHeaders = () => {
  const headers = {
    'Content-Type': 'application/json',
  };
  const key = localStorage.getItem('lilac_gemini_api_key');
  if (key) {
    headers['X-Gemini-Key'] = key;
  }
  return headers;
};

export const api = {
  // Notes CRUD
  async getNotes() {
    const res = await fetch('/api/notes', { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch notes");
    return res.json();
  },
  async getNote(id) {
    const res = await fetch(`/api/notes/${id}`, { headers: getHeaders() });
    if (!res.ok) throw new Error(`Failed to fetch note ${id}`);
    return res.json();
  },
  async createNote(note) {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(note)
    });
    if (!res.ok) throw new Error("Failed to plant note");
    return res.json();
  },
  async updateNote(id, note) {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(note)
    });
    if (!res.ok) throw new Error(`Failed to update note ${id}`);
    return res.json();
  },
  async deleteNote(id) {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error(`Failed to delete note ${id}`);
    return res.json();
  },

  // Connections CRUD
  async getConnections() {
    const res = await fetch('/api/connections', { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch connections");
    return res.json();
  },
  async createConnection(sourceId, targetId, label = '') {
    const res = await fetch('/api/connections', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ source_id: sourceId, target_id: targetId, label })
    });
    if (!res.ok) throw new Error("Failed to grow connection");
    return res.json();
  },
  async deleteConnection(sourceId, targetId) {
    const res = await fetch(`/api/connections?source_id=${sourceId}&target_id=${targetId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to sever connection");
    return res.json();
  },

  // Daily Seeds logs
  async getDailySeeds() {
    const res = await fetch('/api/daily-seeds', { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch daily logs");
    return res.json();
  },
  async createDailySeed(content) {
    const res = await fetch('/api/daily-seeds', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ content })
    });
    if (!res.ok) throw new Error("Failed to save daily seed log");
    return res.json();
  },

  // AI & Search operations
  async searchNotes(query, semantic = false) {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query, semantic })
    });
    if (!res.ok) throw new Error("Search query failed");
    return res.json();
  },
  async getSuggestions() {
    const res = await fetch('/api/ai/suggestions', {
      method: 'POST',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to retrieve AI connection suggestions");
    return res.json();
  },
  async getGaps() {
    const res = await fetch('/api/ai/gaps', {
      method: 'POST',
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to retrieve AI knowledge gaps");
    return res.json();
  },
  async generateLearningPath(topic) {
    const res = await fetch('/api/ai/learning-path', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ topic })
    });
    if (!res.ok) throw new Error("Failed to generate custom learning path");
    return res.json();
  }
};
