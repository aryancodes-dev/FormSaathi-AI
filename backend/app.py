from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="FormSaathi AI Demo API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class ChatRequest(BaseModel):
    message: str
    language: Optional[str] = "auto"
    history: Optional[list] = []

@app.get("/")
def health():
    return {"status": "ok", "service": "FormSaathi AI", "demo_mode": True}

@app.post("/chat")
def chat(req: ChatRequest):
    text = (req.message or "").lower()
    if any(x in text for x in ["lakshmir", "লক্ষ্মীর", "लक्ष्मी"]):
        reply = ("Lakshmir Bhandar is a West Bengal scheme intended to provide financial support to eligible women. "
                 "Eligibility and benefit amounts can change, so verify current details on the official state portal or at a government service centre. "
                 "I can help you prepare: first, check eligibility; next, gather identity, bank and other documents requested by the official application; "
                 "then follow the official submission process. I cannot submit an application for you.")
        checklist = ["Confirm current eligibility on an official source", "Keep identity proof ready", "Keep bank details/documentation requested by the official process", "Use the official portal or authorized service centre"]
    elif any(x in text for x in ["scholarship", "student", "স্কলার", "छात्र", "विद्यार्थी"]):
        reply = ("I can help you understand scholarship options. Start by confirming your course, state, category only if you choose to share it, and household-income criteria from the official scholarship notice. "
                 "Don't share Aadhaar numbers, passwords, OTPs, or bank account numbers here. Once you have a scheme name or notice, I can explain it in simpler language.")
        checklist = ["Course and institution details", "Read eligibility and deadline in the official notice", "Prepare only documents explicitly required", "Apply through the official portal"]
    elif any(x in text for x in ["pension", "বয়স্ক", "वृद्ध", "old age"]):
        reply = ("Pension programs usually have eligibility rules based on factors such as age, residence and income, which vary by scheme. "
                 "Let's identify the exact program and confirm its latest requirements from an official source before you apply.")
        checklist = ["Identify the exact pension scheme", "Check current eligibility", "Prepare the documents listed officially", "Apply or seek help at an authorized office"]
    elif any(x in text for x in ["document", "notice", "form", "pdf", "ডকুমেন্ট", "दस्तावेज"]):
        reply = ("I can explain a form or official notice in simple language. Please upload it only in a future version that supports secure document handling, or paste a section with personal details removed. "
                 "I will explain the terms and identify what the instructions ask you to do.")
        checklist = ["Remove personal details before sharing text", "Paste the confusing section", "Check the official source and deadline", "Ask for a simpler explanation if needed"]
    else:
        reply = ("I can help you understand public services, government schemes, eligibility, documents and application steps. Tell me what you're trying to do and which state you are in. "
                 "I'll break it into small steps, and we'll verify important rules with official sources. Please don't share OTPs, passwords, Aadhaar numbers or bank account details.")
        checklist = ["Tell me the service or scheme", "Share your state (no sensitive details)", "I'll explain the process in simple steps", "Verify final rules with an official source"]
    return {"reply": reply, "checklist": checklist, "demo_mode": True}
