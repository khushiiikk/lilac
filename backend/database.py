import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lilac.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create notes table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT NOT NULL,
        tags TEXT NOT NULL, -- comma separated tags
        status TEXT NOT NULL, -- seed, growing, mature
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )
    """)
    
    # Create connections table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS connections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source_id INTEGER NOT NULL,
        target_id INTEGER NOT NULL,
        label TEXT,
        weight REAL DEFAULT 1.0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (source_id) REFERENCES notes (id) ON DELETE CASCADE,
        FOREIGN KEY (target_id) REFERENCES notes (id) ON DELETE CASCADE,
        UNIQUE(source_id, target_id)
    )
    """)
    
    # Create daily_seeds table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS daily_seeds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """)
    
    conn.commit()
    
    # Seed data if table is empty
    cursor.execute("SELECT COUNT(*) FROM notes")
    if cursor.fetchone()[0] == 0:
        seed_data(cursor)
        conn.commit()
        
    conn.close()

def seed_data(cursor):
    now = datetime.now().isoformat()
    
    # Default notes
    notes = [
        (
            "Machine Learning Basics",
            "Machine learning (ML) is a branch of artificial intelligence (AI) and computer science that focuses on using data and algorithms to enable systems to learn in a way that imitates human learning, gradually improving its accuracy.\n\nUnlike traditional programming where rules are hardcoded, ML algorithms build a mathematical model based on sample data ('training data') to make predictions or decisions.",
            "🌱 Learning",
            "AI,ML,Algorithms",
            "growing",
            now,
            now
        ),
        (
            "Neural Networks",
            "Neural networks, also known as Artificial Neural Networks (ANNs), are a subset of machine learning and are at the heart of deep learning algorithms.\n\nTheir structure is inspired by the human brain, mimicking the way biological neurons signal to one another. They consist of an input layer, one or more hidden layers, and an output layer. Each node (artificial neuron) connects to another and has an associated weight and threshold.",
            "🌱 Learning",
            "AI,DeepLearning,NeuralNetworks",
            "growing",
            now,
            now
        ),
        (
            "Deep Learning vs. Machine Learning",
            "Deep learning is a subfield of machine learning, which is a subfield of artificial intelligence.\n\nWhile classical machine learning algorithms can learn from structured data with manual feature engineering, deep learning uses multi-layered neural networks to automatically discover features and representations from raw unstructured data (such as images, audio, or text).",
            "🌱 Learning",
            "AI,DeepLearning,ML",
            "mature",
            now,
            now
        ),
        (
            "Solar Energy Conversion",
            "Solar energy conversion refers to the technologies used to capture sunlight and convert it into usable forms of energy, such as electricity or heat.\n\nPhotovoltaic (PV) cells convert sunlight directly into electricity using the photovoltaic effect. Solar thermal systems capture heat from sunlight to heat water or drive turbines. It represents a clean, renewable energy source.",
            "📚 Research",
            "Energy,Solar,Physics,Technology",
            "mature",
            now,
            now
        ),
        (
            "Photosynthesis Mechanisms",
            "Photosynthesis is the biological process by which green plants, algae, and some bacteria convert light energy, usually from the sun, into chemical energy in the form of glucose.\n\nThe light-dependent reactions capture solar energy using chlorophyll and convert it to chemical energy (ATP and NADPH), releasing oxygen. The Calvin cycle uses that chemical energy to fix carbon dioxide into sugars.",
            "📚 Research",
            "Biology,Energy,Science",
            "growing",
            now,
            now
        ),
        (
            "AI Startup Idea: Auto-Garden",
            "A productivity and journaling software application that uses local AI models to auto-tag and organize personal thoughts, mapping out an interactive cognitive mind map.\n\nIt suggests cross-disciplinary connections (e.g. connecting a note on biology with one on solar energy or software design) to help founders and writers generate creative combinations. Let's call it 'Lilac'.",
            "💡 Ideas",
            "Startup,AI,Project,Lilac",
            "seed",
            now,
            now
        ),
        (
            "Journal: Initial Thoughts on Lilac",
            "Today I am starting to design Lilac, a Personal Knowledge Garden. I want to build a platform that focuses on long-term knowledge growth rather than transactional, throwaway note-taking.\n\nNotes shouldn't just sit in rigid nested folders; they should connect and branch like plants in a digital garden. The mind map must feel alive with animations.",
            "🧠 Personal Thoughts",
            "Journal,Lilac,Productivity",
            "seed",
            now,
            now
        )
    ]
    
    cursor.executemany("""
    INSERT INTO notes (title, content, category, tags, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    """, notes)
    
    # Insert connection edges matching the seeded notes
    # IDs will be 1 to 7 since it's a fresh DB
    connections = [
        (1, 2, "Core Subfield", 1.2, now),
        (2, 3, "Advanced Form", 1.5, now),
        (4, 5, "Sunlight Conversion", 1.0, now),
        (6, 7, "Project Context", 1.1, now),
        (1, 3, "Comparison", 1.0, now)
    ]
    
    cursor.executemany("""
    INSERT INTO connections (source_id, target_id, label, weight, created_at)
    VALUES (?, ?, ?, ?, ?)
    """, connections)

# Notes CRUD Operations
def get_all_notes():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM notes ORDER BY updated_at DESC")
    notes = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return notes

def get_note_by_id(note_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM notes WHERE id = ?", (note_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def create_note(title, content, category, tags, status):
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    cursor.execute("""
    INSERT INTO notes (title, content, category, tags, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (title, content, category, tags, status, now, now))
    note_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return note_id

def update_note(note_id, title, content, category, tags, status):
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    cursor.execute("""
    UPDATE notes 
    SET title = ?, content = ?, category = ?, tags = ?, status = ?, updated_at = ?
    WHERE id = ?
    """, (title, content, category, tags, status, now, note_id))
    rows_affected = cursor.rowcount
    conn.commit()
    conn.close()
    return rows_affected > 0

def delete_note(note_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    # Connections are deleted cascade because of the foreign keys, but let's be safe
    cursor.execute("DELETE FROM connections WHERE source_id = ? OR target_id = ?", (note_id, note_id))
    cursor.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    rows_affected = cursor.rowcount
    conn.commit()
    conn.close()
    return rows_affected > 0

# Connections CRUD Operations
def get_all_connections():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM connections")
    connections = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return connections

def create_connection(source_id, target_id, label=None, weight=1.0):
    if source_id == target_id:
        return False
    # Always insert in sorted order of ids to avoid duplicate undirected edges
    s_id, t_id = min(source_id, target_id), max(source_id, target_id)
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    try:
        cursor.execute("""
        INSERT OR IGNORE INTO connections (source_id, target_id, label, weight, created_at)
        VALUES (?, ?, ?, ?, ?)
        """, (s_id, t_id, label, weight, now))
        success = cursor.rowcount > 0
        conn.commit()
    except sqlite3.Error:
        success = False
    conn.close()
    return success

def delete_connection(source_id, target_id):
    s_id, t_id = min(source_id, target_id), max(source_id, target_id)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM connections WHERE source_id = ? AND target_id = ?", (s_id, t_id))
    rows_affected = cursor.rowcount
    conn.commit()
    conn.close()
    return rows_affected > 0

# Daily Seeds Operations
def get_all_daily_seeds():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM daily_seeds ORDER BY created_at DESC")
    seeds = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return seeds

def create_daily_seed(content):
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    cursor.execute("INSERT INTO daily_seeds (content, created_at) VALUES (?, ?)", (content, now))
    seed_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return seed_id
