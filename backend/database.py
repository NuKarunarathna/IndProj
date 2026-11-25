from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./ciphercity.db"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ── Migration — adds playtest columns if they don't exist yet ─────────────────
def run_migrations():
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE game_sessions ADD COLUMN self_selected_persona TEXT DEFAULT NULL"))
            conn.commit()
        except:
            pass

        try:
            conn.execute(text("ALTER TABLE game_sessions ADD COLUMN is_playtest INTEGER DEFAULT 0"))
            conn.commit()
        except:
            pass
        # Link new authenticated game sessions to a stable user account.
        try:
            conn.execute(text("ALTER TABLE game_sessions ADD COLUMN user_id INTEGER"))
            conn.commit()
        except Exception:
            pass
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_game_sessions_user_id ON game_sessions (user_id)"))
        conn.commit()
