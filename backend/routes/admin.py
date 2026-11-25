from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models.user import User
from models.player import GameSession, PostTrainingAssessment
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

@router.get("/training-evaluation")
def training_evaluation(
    db: Session = Depends(get_db),
    admin=Depends(require_admin)
):
    assessments = db.query(PostTrainingAssessment).all()
    results = []

    for assessment in assessments:
        session = db.query(GameSession).filter(
            GameSession.session_id == assessment.session_id,
            GameSession.is_playtest == 0
        ).first()

        if not session:
            continue

        before = {
            "password": round((session.password_score or 0) * 10, 1),
            "phishing": round((session.phishing_score or 0) * 10, 1),
            "files": round((session.file_score or 0) * 10, 1)
        }

        after = {
            "password": assessment.password_score,
            "phishing": assessment.phishing_score,
            "files": assessment.file_score
        }

        before_overall = round(sum(before.values()) / 3, 1)
        after_overall = assessment.overall_score

        results.append({
            "session_id": session.session_id,
            "player_name": session.player_name,
            "persona": session.persona,
            "before": before,
            "after": after,
            "before_overall": before_overall,
            "after_overall": after_overall,
            "difference": round(after_overall - before_overall, 1)
        })

    def average(values):
        return round(sum(values) / len(values), 1) if values else 0

    domains = {}
    for area in ("password", "phishing", "files"):
        domains[area] = {
            "before": average([r["before"][area] for r in results]),
            "after": average([r["after"][area] for r in results])
        }

    return {
        "total_completed": len(results),
        "average_before": average([r["before_overall"] for r in results]),
        "average_after": average([r["after_overall"] for r in results]),
        "average_difference": average([r["difference"] for r in results]),
        "domains": domains,
        "participants": results
    }