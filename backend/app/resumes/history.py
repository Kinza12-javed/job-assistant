from fastapi import APIRouter, Depends, HTTPException, Cookie
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.resumes.models import Resume
from app.jobs.models import Job
from app.auth.utils import decode_token

router = APIRouter(prefix="/history", tags=["history"])


def get_current_user_id(access_token: str = Cookie(None)) -> int:
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)
    return payload["user_id"]


# is user ke saare resumes, unki job info ke sath, sabse naye pehle
@router.get("")
def get_history(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    resumes = db.query(Resume).filter(Resume.user_id == user_id).order_by(Resume.created_at.desc()).all()

    history = []
    for resume in resumes:
        job = db.query(Job).filter(Job.id == resume.job_id).first()
        if not job:
            continue

        history.append({
            "id": resume.id,
            "resume_id": resume.id,
            "job_title": job.title,
            "company": job.company,
            "send_method": "email" if job.apply_target.startswith("mailto:") else "website",
            "sent_at": resume.created_at,
            # job ka description resume banne ke baad badla to purana resume "outdated" hai
            "is_outdated": resume.job_description_hash_snapshot != job.description_hash,
        })

    return history
