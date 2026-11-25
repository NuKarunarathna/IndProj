
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.player import GameSession, PostTrainingAssessment
from auth import get_current_user

router = APIRouter(
    prefix="/api/assessment",
    tags=["Post-training assessment"]
)

QUESTIONS = [
    # Password security
    {"id": "P1", "area": "password", "question": "Which password is strongest?", "options": ["Welcome123", "Password@1", "River!Cloud92#Lamp", "12345678"], "correct": 2},
    {"id": "P2", "area": "password", "question": "What is the safest way to manage multiple passwords?", "options": ["Reuse one password", "Use a password manager", "Write them on a public note", "Share them with a colleague"], "correct": 1},
    {"id": "P3", "area": "password", "question": "What does multi-factor authentication provide?", "options": ["A second verification factor", "A faster internet connection", "Automatic file backups", "A public password"], "correct": 0},
    {"id": "P4", "area": "password", "question": "What should you do if your password appears in a breach?", "options": ["Ignore it", "Post it online", "Change it and any reused passwords", "Disable all updates"], "correct": 2},
    {"id": "P5", "area": "password", "question": "Why should passwords be unique for each account?", "options": ["To prevent one breach affecting other accounts", "To make passwords shorter", "To remove the need for MFA", "To improve download speeds"], "correct": 0},

    # Phishing awareness
    {"id": "H1", "area": "phishing", "question": "An unexpected email urgently requests your login details. What should you do?", "options": ["Reply with your password", "Verify through an official channel", "Click the link immediately", "Forward it to everyone"], "correct": 1},
    {"id": "H2", "area": "phishing", "question": "Which is a common phishing warning sign?", "options": ["Unexpected urgency and suspicious links", "A normal calendar reminder", "A known contact's verified message", "A scheduled system update"], "correct": 0},
    {"id": "H3", "area": "phishing", "question": "How should you verify a suspicious website?", "options": ["Trust its logo", "Use a known official address independently", "Trust any HTTPS website", "Enter your password to test it"], "correct": 1},
    {"id": "H4", "area": "phishing", "question": "What should you do with a suspicious attachment?", "options": ["Open it to investigate", "Disable antivirus", "Report it without opening it", "Send it to your personal email"], "correct": 2},
    {"id": "H5", "area": "phishing", "question": "A caller claims to be IT support and asks for your MFA code. What should you do?", "options": ["Give them the code", "Refuse and verify through official IT support", "Send a screenshot", "Turn off MFA"], "correct": 1},

    # Secure file handling
    {"id": "F1", "area": "files", "question": "What should you check before sharing a confidential document?", "options": ["The recipient and access permissions", "The file colour", "The filename length", "The screen brightness"], "correct": 0},
    {"id": "F2", "area": "files", "question": "What is the safest way to share sensitive company files?", "options": ["Public social media", "An approved access-controlled platform", "An unknown file-sharing site", "A public link without restrictions"], "correct": 1},
    {"id": "F3", "area": "files", "question": "What does least-privilege access mean?", "options": ["Everyone receives administrator access", "Only necessary access is granted", "Files are always public", "Permissions never expire"], "correct": 1},
    {"id": "F4", "area": "files", "question": "What should you do if you accidentally send a sensitive file to the wrong person?", "options": ["Ignore the incident", "Delete your email history", "Report it promptly using the incident process", "Post about it publicly"], "correct": 2},
    {"id": "F5", "area": "files", "question": "What should you do with an unexpected executable file from an unknown sender?", "options": ["Run it immediately", "Disable security software", "Avoid running it and report it", "Share it with colleagues"], "correct": 2},
]

ANSWER_KEY = {q["id"]: q["correct"] for q in QUESTIONS}
AREAS = ("password", "phishing", "files")


class AssessmentSubmission(BaseModel):
    session_id: str
    answers: dict[str, int]


def get_owned_session(session_id, user, db):
    session = db.query(GameSession).filter(
        GameSession.session_id == session_id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Game session does not exist"
        )

    email = getattr(user, "email", None)
    name = getattr(user, "name", None)

    valid_identifiers = {
        value.strip().casefold()
        for value in (email, name)
        if isinstance(value, str) and value.strip()
    }

    session_player = (session.player_name or "").strip().casefold()

    if session_player not in valid_identifiers:
        # Temporary diagnostics for local development.
        # Do not log these identifiers in production.
        print("=== ASSESSMENT OWNERSHIP DEBUG ===")
        print("Stored player name:", repr(session.player_name))
        print("Authenticated email:", repr(email))
        print("Authenticated name:", repr(name))
        print("==================================")

        raise HTTPException(
            status_code=403,
            detail="This session does not belong to your account"
        )

    if not session.persona:
        raise HTTPException(
            status_code=400,
            detail="Complete persona prediction first"
        )

    return session


@router.get("/questions")
def get_questions(current_user=Depends(get_current_user)):
    return [
        {
            "id": q["id"],
            "area": q["area"],
            "question": q["question"],
            "options": q["options"]
        }
        for q in QUESTIONS
    ]


@router.get("/result/{session_id}")
def get_result(
    session_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    get_owned_session(session_id, current_user, db)

    result = db.query(PostTrainingAssessment).filter(
        PostTrainingAssessment.session_id == session_id
    ).first()

    if not result:
        return {"completed": False}

    return {
        "completed": True,
        "password_score": result.password_score,
        "phishing_score": result.phishing_score,
        "file_score": result.file_score,
        "overall_score": result.overall_score
    }


@router.post("/submit")
def submit_assessment(
    data: AssessmentSubmission,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    session = get_owned_session(data.session_id, current_user, db)

    existing = db.query(PostTrainingAssessment).filter(
        PostTrainingAssessment.session_id == data.session_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Assessment already submitted"
        )

    if set(data.answers.keys()) != set(ANSWER_KEY.keys()):
        raise HTTPException(
            status_code=400,
            detail="All 15 questions must be answered"
        )

    if any(
        type(answer) is not int or answer not in range(4)
        for answer in data.answers.values()
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid answer selection"
        )

    scores = {}

    for area in AREAS:
        questions = [
            q for q in QUESTIONS
            if q["area"] == area
        ]

        correct = sum(
            data.answers[q["id"]] == q["correct"]
            for q in questions
        )

        scores[area] = round(
            correct / len(questions) * 100,
            1
        )

    overall = round(sum(scores.values()) / 3, 1)

    result = PostTrainingAssessment(
        session_id=session.session_id,
        answers=data.answers,
        password_score=scores["password"],
        phishing_score=scores["phishing"],
        file_score=scores["files"],
        overall_score=overall
    )

    db.add(result)
    db.commit()

    return {
        "message": "Assessment saved",
        "completed": True,
        "password_score": scores["password"],
        "phishing_score": scores["phishing"],
        "file_score": scores["files"],
        "overall_score": overall
    }
