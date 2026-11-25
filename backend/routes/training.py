from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.player import GameSession
from auth import get_current_user

router = APIRouter(prefix="/api/training", tags=["training"])

TRAINING_MODULES = {
    "Security-Conscious Defender": [
        {
            "id": "vm1",
            "title": "Advanced Threat Hunting",
            "duration": "5 min",
            "type": "scenario",
            "content": "You receive an email from your CEO asking you to urgently transfer funds. The email looks legitimate. What do you do?",
            "options": [
                {"text": "Transfer immediately — it's the CEO", "correct": False, "feedback": "This is CEO fraud. Always verify via phone call before any financial transfer."},
                {"text": "Call the CEO directly to verify", "correct": True,  "feedback": "Correct! Always verify unusual requests through a separate channel."},
                {"text": "Reply to the email asking for confirmation", "correct": False, "feedback": "Replying to the same email doesn't help — the attacker controls it."},
            ]
        },
        {
            "id": "vm2",
            "title": "Zero-Day Awareness",
            "duration": "4 min",
            "type": "scenario",
            "content": "A colleague shares a USB drive saying it has important project files. You don't recognise the drive.",
            "options": [
                {"text": "Plug it in — it's from a colleague", "correct": False, "feedback": "Unknown USB drives are a major attack vector. Never plug in unverified drives."},
                {"text": "Report it to IT security first", "correct": True,  "feedback": "Correct! Always report suspicious physical media to IT before using it."},
                {"text": "Scan it with antivirus then use it", "correct": False, "feedback": "Antivirus may not detect all threats on a malicious drive."},
            ]
        },
    ],
    "Credential Security Risk": [
        {
            "id": "cn1",
            "title": "Password Manager Basics",
            "duration": "3 min",
            "type": "scenario",
            "content": "You have 15 different work accounts. What is the best way to manage their passwords?",
            "options": [
                {"text": "Use the same strong password for all", "correct": False, "feedback": "One breach exposes all accounts. Never reuse passwords."},
                {"text": "Use a password manager to generate unique passwords", "correct": True,  "feedback": "Correct! Password managers are the gold standard for password hygiene."},
                {"text": "Write them in a notebook kept at your desk", "correct": False, "feedback": "Physical notes are easily stolen or photographed."},
            ]
        },
        {
            "id": "cn2",
            "title": "Spotting Suspicious Emails",
            "duration": "4 min",
            "type": "scenario",
            "content": "You get an email from 'support@amaz0n-help.net' saying your account is locked. It has your name and looks real.",
            "options": [
                {"text": "Click the link and reset your password", "correct": False, "feedback": "The domain 'amaz0n-help.net' is fake. Never click links in suspicious emails."},
                {"text": "Check the sender domain carefully — it looks fake", "correct": True,  "feedback": "Correct! Always inspect the full sender domain, not just the display name."},
                {"text": "Forward it to a colleague to check", "correct": False, "feedback": "Forwarding a phishing email can spread the risk. Report it to IT instead."},
            ]
        },
    ],
    "Phishing-Susceptible User": [
        {
            "id": "cc1",
            "title": "Why Passwords Matter",
            "duration": "3 min",
            "type": "scenario",
            "content": "Your password is 'John1990'. A hacker runs a dictionary attack. How long does it take to crack?",
            "options": [
                {"text": "Several years — it has numbers", "correct": False, "feedback": "Dictionary attacks try common patterns like name+year in seconds."},
                {"text": "Under 1 second with modern tools", "correct": True,  "feedback": "Correct! Name+year combinations are cracked almost instantly. Use random passphrases instead."},
                {"text": "About a week", "correct": False, "feedback": "Much faster than that — modern hardware cracks billions of guesses per second."},
            ]
        },
        {
            "id": "cc2",
            "title": "Phishing Red Flags",
            "duration": "4 min",
            "type": "scenario",
            "content": "An email says: 'URGENT: Your account will be DELETED in 24 hours. Click HERE immediately!' What is this?",
            "options": [
                {"text": "A legitimate security warning", "correct": False, "feedback": "Legitimate services never threaten deletion via urgent emails."},
                {"text": "A phishing attempt using urgency as a trigger", "correct": True,  "feedback": "Correct! Urgency and fear are the top psychological tricks used in phishing."},
                {"text": "Probably spam but harmless", "correct": False, "feedback": "Clicking any link in such an email can install malware or steal credentials."},
            ]
        },
        {
            "id": "cc3",
            "title": "Safe Browsing Habits",
            "duration": "3 min",
            "type": "scenario",
            "content": "You're about to enter your work login on a website. The URL shows 'http://' not 'https://'. What do you do?",
            "options": [
                {"text": "Log in — the site looks normal", "correct": False, "feedback": "HTTP sites are unencrypted. Your credentials can be intercepted in transit."},
                {"text": "Stop — never enter credentials on HTTP sites", "correct": True,  "feedback": "Correct! Always check for HTTPS and a padlock before entering any credentials."},
                {"text": "It's fine if you trust the company", "correct": False, "feedback": "Trust doesn't protect against network interception. Always use HTTPS."},
            ]
        },
    ],
    "File Security Risk": [
        {
            "id": "sev1",
            "title": "Recognising Pretexting",
            "duration": "4 min",
            "type": "scenario",
            "content": "Someone calls claiming to be from IT support and asks for your password to 'fix an urgent server issue'.",
            "options": [
                {"text": "Give it — they're from IT", "correct": False, "feedback": "Legitimate IT staff never ask for your password. This is a classic pretexting attack."},
                {"text": "Refuse and report the call to IT directly", "correct": True,  "feedback": "Correct! Hang up and call IT through the official number to verify."},
                {"text": "Give a fake password to test them", "correct": False, "feedback": "Don't engage — report it immediately through official channels."},
            ]
        },
        {
            "id": "sev2",
            "title": "Vishing Awareness",
            "duration": "3 min",
            "type": "scenario",
            "content": "A caller says they're from your bank and need to verify your account. They already know your name and partial account number.",
            "options": [
                {"text": "Continue — they know my details so they must be real", "correct": False, "feedback": "Attackers buy personal data. Knowing your name/partial details proves nothing."},
                {"text": "Hang up and call the bank's official number", "correct": True,  "feedback": "Correct! Always terminate suspicious calls and use official contact details."},
                {"text": "Ask them security questions", "correct": False, "feedback": "You confirming any details helps the attacker build a fuller profile."},
            ]
        },
    ],
    "Foundational Security Learner": [
        {
            "id": "ni1",
            "title": "Data Classification Basics",
            "duration": "3 min",
            "type": "scenario",
            "content": "A contractor asks you to email them the customer database to complete a project. Your manager hasn't approved this.",
            "options": [
                {"text": "Send it — the project is urgent", "correct": False, "feedback": "Sending restricted data without approval is a serious data breach regardless of urgency."},
                {"text": "Get explicit written approval before sharing anything", "correct": True,  "feedback": "Correct! Always get documented approval before sharing restricted or confidential data."},
                {"text": "Send a sample with some names removed", "correct": False, "feedback": "Partial data can still cause a breach. Always get approval first."},
            ]
        },
        {
            "id": "ni2",
            "title": "Clean Desk Policy",
            "duration": "3 min",
            "type": "scenario",
            "content": "You print a confidential report and leave it on your desk overnight. Is this a problem?",
            "options": [
                {"text": "No — the office is locked at night", "correct": False, "feedback": "Cleaners, maintenance, and other staff may access the office. Always secure printed documents."},
                {"text": "Yes — confidential documents must be locked away or shredded", "correct": True,  "feedback": "Correct! Clean desk policy requires all sensitive documents to be secured when unattended."},
                {"text": "Only if it has personal data on it", "correct": False, "feedback": "All confidential documents require secure storage regardless of their exact content."},
            ]
        },
        {
            "id": "ni3",
            "title": "Secure File Sharing",
            "duration": "4 min",
            "type": "scenario",
            "content": "You need to share a large confidential file with a partner company. What is the safest method?",
            "options": [
                {"text": "Email it as an attachment", "correct": False, "feedback": "Email attachments can be intercepted and have no access controls once sent."},
                {"text": "Use a company-approved encrypted file sharing platform", "correct": True,  "feedback": "Correct! Approved platforms provide encryption, access controls, and audit trails."},
                {"text": "Upload to a personal Google Drive and share the link", "correct": False, "feedback": "Personal cloud services are not approved for confidential company data."},
            ]
        },
    ],
}

@router.get("/modules/{persona}")
def get_training_modules(persona: str, current_user=Depends(get_current_user)):
    modules = TRAINING_MODULES.get(persona)
    if not modules:
        raise HTTPException(status_code=404, detail="No training found for this persona")
    return {"persona": persona, "modules": modules}

@router.get("/my-modules")
def get_my_modules(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    session = db.query(GameSession).filter(
        GameSession.player_name == current_user.email
    ).order_by(GameSession.created_at.desc()).first()
    if not session or not session.persona:
        raise HTTPException(status_code=404, detail="Complete the game first to unlock training")
    modules = TRAINING_MODULES.get(session.persona, [])
    return {
        "persona": session.persona,
        "modules": modules,
        "overall_score": session.overall_score,
    }