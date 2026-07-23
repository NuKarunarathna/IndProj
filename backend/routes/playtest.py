from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.player import GameSession
import uuid
import csv
import io
import os

router = APIRouter(prefix="/api/playtest", tags=["playtest"])

# ── Schemas ───────────────────────────────────────────────────────────────────

class PlaytestLoginRequest(BaseModel):
    code: str

class SelectPersonaRequest(BaseModel):
    session_id: str
    persona: str

# ── Valid personas ────────────────────────────────────────────────────────────

VALID_PERSONAS = [
    "Vault Master",
    "Cautious Novice",
    "Careless Clicker",
    "Social Engineering Victim",
    "Negligent Insider",
]

# ── Access code — change this to whatever you want ───────────────────────────
# Store in .env in production: os.getenv("PLAYTEST_CODE", "CIPHER2024")
PLAYTEST_CODE = os.getenv("PLAYTEST_CODE", "CIPHER2024")

# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/login")
def playtest_login(req: PlaytestLoginRequest, db: Session = Depends(get_db)):
    """
    Anonymous playtest login using a shared access code.
    No registration or personal data required.
    Returns a session_id to use throughout the playtest.
    """
    if req.code.strip().upper() != PLAYTEST_CODE.upper():
        raise HTTPException(status_code=401, detail="Invalid access code")

    # Create anonymous session
    session_id = "anon_" + str(uuid.uuid4())

    session = GameSession(
        session_id  = session_id,
        player_name = "Anonymous",
        is_playtest = 1,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "session_id": session_id,
        "message":    "Playtest session started",
    }


@router.post("/select-persona")
def select_persona(req: SelectPersonaRequest, db: Session = Depends(get_db)):
    """
    Saves the self-selected persona before the participant plays the games.
    This becomes the training label for the ML dataset.
    """
    if req.persona not in VALID_PERSONAS:
        raise HTTPException(status_code=400, detail="Invalid persona")

    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.is_playtest:
        raise HTTPException(status_code=403, detail="Not a playtest session")

    session.self_selected_persona = req.persona
    db.commit()

    return {
        "message": "Persona saved",
        "persona": req.persona,
    }


@router.get("/export-dataset")
def export_dataset(db: Session = Depends(get_db)):
    """
    Admin endpoint — exports all completed playtest sessions as a CSV file.
    A session is complete when it has all 6 ML features and a self-selected persona.
    """
    sessions = db.query(GameSession).filter(
        GameSession.is_playtest == 1,
        GameSession.self_selected_persona != None,
        GameSession.password_score != None,
        GameSession.phishing_score != None,
        GameSession.file_score != None,
    ).all()

    if not sessions:
        raise HTTPException(status_code=404, detail="No completed playtest sessions found")

    # Build CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)

    # Header row
    writer.writerow([
        "session_id",
        "self_selected_persona",
        "password_score",
        "phishing_score",
        "file_score",
        "phishing_caught",
        "phishing_missed",
        "file_wrong",
        "overall_score",
        "created_at",
    ])

    # Data rows
    for s in sessions:
        writer.writerow([
            s.session_id,
            s.self_selected_persona,
            s.password_score,
            s.phishing_score,
            s.file_score,
            s.phishing_caught,
            s.phishing_missed,
            s.file_wrong,
            s.overall_score,
            s.created_at,
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type   = "text/csv",
        headers      = {
            "Content-Disposition": "attachment; filename=cipher_city_playtest_dataset.csv"
        }
    )


@router.get("/status")
def playtest_status(db: Session = Depends(get_db)):
    """
    Returns how many playtest sessions have been collected so far.
    Useful to track progress toward the 100 target.
    """
    total = db.query(GameSession).filter(
        GameSession.is_playtest == 1
    ).count()

    completed = db.query(GameSession).filter(
        GameSession.is_playtest == 1,
        GameSession.self_selected_persona != None,
        GameSession.password_score != None,
        GameSession.phishing_score != None,
        GameSession.file_score != None,
    ).count()

    return {
        "total_sessions":     total,
        "completed_sessions": completed,
        "target":             100,
        "remaining":          max(0, 100 - completed),
        "progress_pct":       round((completed / 100) * 100, 1),
    }