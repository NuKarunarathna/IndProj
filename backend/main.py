from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, run_migrations
from routes import game, auth, admin, ml, training, playtest, post_assessment
from starlette.middleware.base import BaseHTTPMiddleware

app = FastAPI(title="Cipher City API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )
        response.headers["Cache-Control"] = "no-store"

        return response


app.add_middleware(SecurityHeadersMiddleware)

Base.metadata.create_all(bind=engine)
run_migrations()

app.include_router(auth.router)
app.include_router(game.router)
app.include_router(admin.router)
app.include_router(ml.router)
app.include_router(training.router)
app.include_router(playtest.router)
app.include_router(post_assessment.router)

@app.get("/")
def root():
    return {"message": "Cipher City backend running"}