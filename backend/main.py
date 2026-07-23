from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, run_migrations
from routes import game, auth, admin, ml, training, playtest

app = FastAPI(title="Cipher City API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
run_migrations()

app.include_router(auth.router)
app.include_router(game.router)
app.include_router(admin.router)
app.include_router(ml.router)
app.include_router(training.router)
app.include_router(playtest.router)

@app.get("/")
def root():
    return {"message": "Cipher City backend running"}