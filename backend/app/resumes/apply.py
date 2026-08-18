from fastapi import APIRouter, Depends, HTTPException, Cookie, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
from app.core.database import get_db
from app.resumes.models import Resume
from app.jobs.models import Job
from app.profiles.models import Profile
from app.resumes.export.pdf_export import generate_pdf
from app.resumes.export.docx_export import generate_docx
from app.auth.utils import decode_token
from app.history.models import ApplicationHistory

router = APIRouter(prefix="/resumes", tags=["resumes"])

def get_current_user_id(access_token: str = Cookie(None)) -> int:
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)
    return payload["user_id"]

def get_resume_and_contact(resume_id: int, user_id: int, db: Session):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == user_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    contact_info = profile.contact_info if profile else {}
    return resume, contact_info

def log_history(user_id: int, resume: Resume, send_method: str, db: Session):
    entry = ApplicationHistory(
        user_id=user_id,
        job_id=resume.job_id,
        resume_id=resume.id,
        send_method=send_method,
        status="opened",
    )
    db.add(entry)
    db.commit()

@router.get("/{resume_id}/download/pdf")
def download_pdf(
    resume_id: int,
    inline: bool = Query(False),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    resume, contact_info = get_resume_and_contact(resume_id, user_id, db)
    pdf_bytes = generate_pdf(resume.content, contact_info)
    # "inline" = browser mein hi PDF preview karo (jaise iframe), "attachment" = force download
    disposition = "inline" if inline else "attachment"
    if not inline:
        log_history(user_id, resume, "pdf_download", db)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"{disposition}; filename=resume_{resume_id}.pdf"}
    )

@router.get("/{resume_id}/download/docx")
def download_docx(resume_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    resume, contact_info = get_resume_and_contact(resume_id, user_id, db)
    docx_bytes = generate_docx(resume.content, contact_info)
    log_history(user_id, resume, "docx_download", db)
    return StreamingResponse(
        io.BytesIO(docx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename=resume_{resume_id}.docx"}
    )

@router.get("/{resume_id}/apply-link")
def get_apply_link(resume_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == user_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    job = db.query(Job).filter(Job.id == resume.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    is_email = job.apply_target.startswith("mailto:")

    log_history(user_id, resume, "email" if is_email else "apply_link", db)

    return {
        "apply_target": job.apply_target,
        "is_email": is_email,
    }