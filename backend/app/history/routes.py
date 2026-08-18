from fastapi import APIRouter, Depends, HTTPException, Cookie
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.history.models import ApplicationHistory
from app.jobs.models import Job
from app.resumes.models import Resume
from app.auth.utils import decode_token

router = APIRouter(prefix="/history", tags=["history"])


def get_current_user_id(access_token: str = Cookie(None)) -> int:
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)
    return payload["user_id"]


# is user ne ab tak jitni jagah "Apply" kiya hai, unki list — sabse naya pehle
@router.get("")
def get_history(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    entries = (
        db.query(ApplicationHistory)
        .filter(ApplicationHistory.user_id == user_id)
        .order_by(ApplicationHistory.sent_at.desc())
        .all()
    )

    history = []
    for entry in entries:
        job = db.query(Job).filter(Job.id == entry.job_id).first()
        resume = db.query(Resume).filter(Resume.id == entry.resume_id).first()
        if not job or not resume:
            continue

        history.append({
            "id": entry.id,
            "resume_id": entry.resume_id,
            "job_title": job.title,
            "company": job.company,
            "send_method": entry.send_method,
            "sent_at": entry.sent_at,
            # job ki description resume/apply ke baad badal gayi ho to purana resume "outdated" hai
            "is_outdated": resume.job_description_hash_snapshot != job.description_hash,
        })

    return history
