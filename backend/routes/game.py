from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.player import GameSession
import uuid

router = APIRouter(prefix="/api/game", tags=["game"])

# --- Schemas ---

class StartSessionRequest(BaseModel):
    player_name: str

class PasswordSubmitRequest(BaseModel):
    session_id: str
    password_score: float
    avg_response_time: float

class PhishingSubmitRequest(BaseModel):
    session_id: str
    phishing_score: float
    phishing_caught: int
    phishing_missed: int

class FileSubmitRequest(BaseModel):
    session_id: str
    file_score: float
    file_correct: int
    file_wrong: int

# --- Routes ---

@router.post("/start")
def start_session(req: StartSessionRequest, db: Session = Depends(get_db)):
    session_id = str(uuid.uuid4())
    session = GameSession(
        session_id=session_id,
        player_name=req.player_name,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session_id, "message": "Session started"}


@router.post("/submit/password")
def submit_password(req: PasswordSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.password_score = req.password_score
    session.avg_response_time = req.avg_response_time
    db.commit()
    return {"message": "Password score saved"}


@router.post("/submit/phishing")
def submit_phishing(req: PhishingSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.phishing_score  = req.phishing_score
    session.phishing_caught = req.phishing_caught
    session.phishing_missed = req.phishing_missed
    db.commit()
    return {"message": "Phishing score saved"}


@router.post("/submit/files")
def submit_files(req: FileSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session.file_score   = req.file_score
    session.file_correct = req.file_correct
    session.file_wrong   = req.file_wrong
    overall = round(
        (session.password_score + session.phishing_score + session.file_score) / 3
    )
    session.overall_score = overall
    db.commit()
    return {"message": "File score saved", "overall_score": overall}


@router.get("/session/{session_id}")
def get_session(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "session_id":        session.session_id,
        "player_name":       session.player_name,
        "password_score":    session.password_score,
        "phishing_score":    session.phishing_score,
        "file_score":        session.file_score,
        "overall_score":     session.overall_score,
        "phishing_caught":   session.phishing_caught,
        "phishing_missed":   session.phishing_missed,
        "file_correct":      session.file_correct,
        "file_wrong":        session.file_wrong,
        "avg_response_time": session.avg_response_time,
        "persona":           session.persona,
    }