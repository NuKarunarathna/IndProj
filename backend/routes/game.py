from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.player import GameSession
from auth import get_current_user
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

# --- Scoring helper — converts any value to 0-10 scale ---

def to_10(value: float, max_value: float) -> float:
    """Converts a raw score to a 0-10 scale rounded to 1 decimal place."""
    if max_value == 0:
        return 0.0
    return round(min(10.0, max(0.0, (value / max_value) * 10)), 1)

# --- Routes ---

@router.post("/start")
def start_session(req: StartSessionRequest, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    session_id = str(uuid.uuid4())
    session = GameSession(
        session_id=session_id,
        player_name=current_user.email,
        user_id=current_user.id,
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

    # Convert password_score from 0-100 to 0-10
    session.password_score    = to_10(req.password_score, 100)
    session.avg_response_time = req.avg_response_time

    db.commit()
    return {
        "message":        "Password score saved",
        "password_score": session.password_score,
    }


@router.post("/submit/phishing")
def submit_phishing(req: PhishingSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Convert phishing_score from 0-100 to 0-10
    # phishing_caught max is 15 (15 total phishing emails across 3 phases)
    # phishing_missed max is 15
    session.phishing_score  = to_10(req.phishing_score, 100)
    session.phishing_caught = to_10(req.phishing_caught, 15)
    session.phishing_missed = to_10(req.phishing_missed, 15)

    db.commit()
    return {
        "message":        "Phishing score saved",
        "phishing_score": session.phishing_score,
    }


@router.post("/submit/files")
def submit_files(req: FileSubmitRequest, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Convert file_score from 0-100 to 0-10
    # file_correct max is 15, file_wrong max is 15
    session.file_score   = to_10(req.file_score, 100)
    session.file_correct = to_10(req.file_correct, 15)
    session.file_wrong   = to_10(req.file_wrong, 15)

    # Overall score — average of all 3 module scores (already on 0-10)
    pw = session.password_score or 0
    ph = session.phishing_score or 0
    fi = session.file_score     or 0
    session.overall_score = round((pw + ph + fi) / 3, 1)

    db.commit()
    return {
        "message":       "File score saved",
        "overall_score": session.overall_score,
    }


@router.get("/my-latest")
def my_latest(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    # Older sessions were stored under the account email before user_id existed.
    # Match only the verified account's email; never accept an email from the caller.
    from sqlalchemy import or_, and_, func

    session = (
        db.query(GameSession)
        .filter(
            or_(
                GameSession.user_id == current_user.id,
                and_(
                    GameSession.user_id.is_(None),
                    func.lower(GameSession.player_name) == current_user.email.lower(),
                ),
            ),
            GameSession.is_playtest == 0,
            GameSession.persona.isnot(None),
        )
        .order_by(GameSession.created_at.desc(), GameSession.id.desc())
        .first()
    )
    if session is None:
        return {"session": None}
    return {"session": {
        "session_id": session.session_id,
        "password_score": session.password_score,
        "phishing_score": session.phishing_score,
        "file_score": session.file_score,
        "overall_score": session.overall_score,
        "persona": session.persona,
        "training_module": session.training_module,
    }}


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