from sqlalchemy import Column, Integer, String, Float, DateTime, JSON
from sqlalchemy.sql import func
from database import Base

class Player(Base):
    __tablename__ = "players"

    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String, nullable=False)
    session_id   = Column(String, unique=True, nullable=False)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

class GameSession(Base):
    __tablename__ = "game_sessions"

    id                  = Column(Integer, primary_key=True, index=True)
    session_id          = Column(String, index=True, nullable=False)
    player_name         = Column(String, nullable=False)
    user_id             = Column(Integer, nullable=True, index=True)

    # Module scores
    password_score      = Column(Float, default=0)
    phishing_score      = Column(Float, default=0)
    file_score          = Column(Float, default=0)

    # Behavioural features (ML inputs)
    phishing_caught     = Column(Integer, default=0)
    phishing_missed     = Column(Integer, default=0)
    file_correct        = Column(Integer, default=0)
    file_wrong          = Column(Integer, default=0)
    avg_response_time   = Column(Float, default=0)

    # ML output
    persona             = Column(String, nullable=True)
    training_module = Column(String, nullable=True)
    overall_score       = Column(Float, default=0)
    
    # Playtest fields
    self_selected_persona = Column(String, nullable=True)
    is_playtest           = Column(Integer, default=0)

    

    created_at          = Column(DateTime(timezone=True), server_default=func.now())

class PostTrainingAssessment(Base):
    __tablename__ = "post_training_assessments"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, nullable=False, index=True)
    answers = Column(JSON, nullable=False)
    password_score = Column(Float, nullable=False)
    phishing_score = Column(Float, nullable=False)
    file_score = Column(Float, nullable=False)
    overall_score = Column(Float, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )