from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.player import GameSession
from ml.classifier import classify_persona
from auth import get_current_user

router = APIRouter(prefix="/api/ml", tags=["ml"])

class ClassifyRequest(BaseModel):
    session_id: str

@router.post("/classify")
def classify(req: ClassifyRequest, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not all([
        session.password_score is not None,
        session.phishing_score is not None,
        session.file_score    is not None,
    ]):
        raise HTTPException(status_code=400, detail="Complete all 3 modules first")

    persona = classify_persona(
        password_score  = session.password_score,
        phishing_score  = session.phishing_score,
        file_score      = session.file_score,
        phishing_caught = session.phishing_caught or 0,
        phishing_missed = session.phishing_missed or 0,
        file_wrong      = session.file_wrong      or 0,
    )

    session.persona = persona
    db.commit()

    return {
        "persona":        persona,
        "password_score": session.password_score,
        "phishing_score": session.phishing_score,
        "file_score":     session.file_score,
        "overall_score":  session.overall_score,
    }