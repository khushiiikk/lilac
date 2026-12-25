from fastapi import FastAPI, HTTPException, Header, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import database
import ai_service

app = FastAPI(
    title="Lilac Personal Knowledge Garden API",
    description="Backend service managing SQLite data and AI computations",
    version="1.0.0"
)

# Enable CORS for frontend development server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB on startup
@app.on_event("startup")
def startup_event():
    database.init_db()

# Pydantic Schemas
class NoteCreate(BaseModel):
    title: str
    content: str
    category: str
    tags: str
    status: str

class ConnectionCreate(BaseModel):
    source_id: int
    target_id: int
    label: Optional[str] = None

class DailySeedCreate(BaseModel):
    content: str

class SearchRequest(BaseModel):
    query: str
    semantic: bool = False

class LearningPathRequest(BaseModel):
    topic: str

# API Routes
@app.get("/")
def read_root():
    return {"status": "healthy", "service": "Lilac Personal Knowledge Garden"}

# Notes Endpoint
@app.get("/api/notes")
def get_notes():
    return database.get_all_notes()

@app.get("/api/notes/{note_id}")
def get_note(note_id: int):
    note = database.get_note_by_id(note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note

@app.post("/api/notes", status_code=201)
def create_new_note(note: NoteCreate):
    if not note.title.strip():
        raise HTTPException(status_code=400, detail="Note title cannot be empty")
    note_id = database.create_note(
        title=note.title,
        content=note.content,
        category=note.category,
        tags=note.tags,
        status=note.status
    )
    return {"id": note_id, "message": "Note planted successfully"}

@app.put("/api/notes/{note_id}")
def update_existing_note(note_id: int, note: NoteCreate):
    updated = database.update_note(
        note_id=note_id,
        title=note.title,
        content=note.content,
        category=note.category,
        tags=note.tags,
        status=note.status
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Note not found or no changes made")
    return {"message": "Note updated successfully"}

@app.delete("/api/notes/{note_id}")
def delete_existing_note(note_id: int):
    deleted = database.delete_note(note_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Note not found")
    return {"message": "Note deleted successfully"}

# Connections Endpoint
@app.get("/api/connections")
def get_connections():
    return database.get_all_connections()

@app.post("/api/connections")
def create_new_connection(conn: ConnectionCreate):
    success = database.create_connection(
        source_id=conn.source_id,
        target_id=conn.target_id,
        label=conn.label
    )
    if not success:
        raise HTTPException(status_code=400, detail="Failed to create connection (might already exist or note IDs are invalid)")
    return {"message": "Connection grown successfully"}

@app.delete("/api/connections")
def delete_existing_connection(source_id: int, target_id: int):
    deleted = database.delete_connection(source_id, target_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Connection not found")
    return {"message": "Connection cut successfully"}

# Daily Seeds Endpoint
@app.get("/api/daily-seeds")
def get_daily_seeds():
    return database.get_all_daily_seeds()

@app.post("/api/daily-seeds")
def create_new_daily_seed(seed: DailySeedCreate):
    if not seed.content.strip():
        raise HTTPException(status_code=400, detail="Daily seed content cannot be empty")
    seed_id = database.create_daily_seed(seed.content)
    return {"id": seed_id, "message": "Daily seed logged"}

# AI Features Endpoints
@app.post("/api/search")
def search_notes(req: SearchRequest, x_gemini_key: Optional[str] = Header(None)):
    notes = database.get_all_notes()
    
    if req.semantic:
        if x_gemini_key and x_gemini_key.strip() and x_gemini_key != "null":
            # Real AI Semantic search
            return ai_service.search_notes_gemini(req.query, notes, x_gemini_key)
        else:
            # Fallback to local semantic heuristic search
            return ai_service.search_notes_locally(req.query, notes)
    else:
        # Standard keyword search
        return ai_service.search_notes_locally(req.query, notes)

@app.post("/api/ai/suggestions")
def get_ai_suggestions(x_gemini_key: Optional[str] = Header(None)):
    notes = database.get_all_notes()
    connections = database.get_all_connections()
    
    if x_gemini_key and x_gemini_key.strip() and x_gemini_key != "null":
        return ai_service.suggest_connections_gemini(notes, connections, x_gemini_key)
    else:
        return ai_service.suggest_connections_locally(notes, connections)

@app.post("/api/ai/gaps")
def get_ai_gaps(x_gemini_key: Optional[str] = Header(None)):
    notes = database.get_all_notes()
    
    if x_gemini_key and x_gemini_key.strip() and x_gemini_key != "null":
        return ai_service.detect_knowledge_gaps_gemini(notes, x_gemini_key)
    else:
        return ai_service.detect_knowledge_gaps_locally(notes)

@app.post("/api/ai/learning-path")
def generate_path(req: LearningPathRequest, x_gemini_key: Optional[str] = Header(None)):
    if x_gemini_key and x_gemini_key.strip() and x_gemini_key != "null":
        return ai_service.generate_learning_path_gemini(req.topic, x_gemini_key)
    else:
        return ai_service.generate_learning_path_locally(req.topic)
