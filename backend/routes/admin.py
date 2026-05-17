from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.user import User
from models.player import GameSession
from auth import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])

class AssignTrainingRequest(BaseModel):
    session_id: str
    training_module: str

@router.get("/employees")
def get_all_employees(db: Session = Depends(get_db), admin=Depends(require_admin)):
    users = db.query(User).filter(User.role == "employee").all()
    result = []
    for user in users:
        session = db.query(GameSession).filter(
            GameSession.player_name == user.email
        ).order_by(GameSession.created_at.desc()).first()
        result.append({
            "id":          user.id,
            "name":        user.name,
            "email":       user.email,
            "department":  user.department,
            "created_at":  user.created_at,
            "score":       session.overall_score if session else None,
            "persona":     session.persona if session else None,
            "password_score":  session.password_score if session else None,
            "phishing_score":  session.phishing_score if session else None,
            "file_score":      session.file_score if session else None,
            "training_assigned": session.training_module if session else None,
        })
    return result

@router.post("/assign-training")
def assign_training(req: AssignTrainingRequest, db: Session = Depends(get_db), admin=Depends(require_admin)):
    session = db.query(GameSession).filter(
        GameSession.session_id == req.session_id
    ).first()
    if not session:
        return {"message": "Session not found"}
    session.training_module = req.training_module
    db.commit()
    return {"message": f"Training '{req.training_module}' assigned"}