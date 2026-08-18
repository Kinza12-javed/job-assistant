from fastapi import APIRouter, Depends, HTTPException, Cookie
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from pydantic import BaseModel
from typing import Any, Dict
from app.core.database import get_db
from app.resumes.models import Resume
from app.jobs.models import Job
from app.profiles.models import Profile
from app.agents.graph import resume_graph
from app.auth.utils import decode_token


class ResumeContentUpdate(BaseModel):
    content: Dict[str, Any]

router = APIRouter(prefix="/resumes", tags=["resumes"])

def get_current_user_id(access_token: str = Cookie(None)) -> int:
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)
    return payload["user_id"]

@router.post("/generate")
async def generate_resume(
    job_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Please complete your profile first")

    profile_dict = {
        "professional_title": profile.professional_title,
        "objective": profile.objective,
        "contact_info": profile.contact_info,
        "skill_categories": profile.skill_categories,
        "other_technical_skills": profile.other_technical_skills or [],
        "education": profile.education,
        "work_experience": profile.work_experience,
        "projects": profile.projects,
        "soft_skills": profile.soft_skills,
    }

    initial_state = {
        "job_description": job.description,
        "profile": profile_dict,
        "retry_count": 0,
    }

    result = await resume_graph.ainvoke(initial_state)

    new_resume = Resume(
        user_id=user_id,
        job_id=job_id,
        job_description_hash_snapshot=job.description_hash,
        content=result.get("draft_resume", {}),
        matched_skills=result.get("matched_skills", []),
        missing_skills=result.get("missing_skills", []),
        flagged_items=result.get("flagged_items", []),
        status="draft",
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)

    return new_resume

@router.get("/{resume_id}")
def get_resume(resume_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == user_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume

# user resume review page se manually content edit kar ke yahan save karta hai
@router.put("/{resume_id}")
def update_resume(
    resume_id: int,
    data: ResumeContentUpdate,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == user_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    resume.content = data.content
    flag_modified(resume, "content")
    db.commit()
    db.refresh(resume)
    return resume

@router.get("")
def list_resumes(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    return db.query(Resume).filter(Resume.user_id == user_id).order_by(Resume.created_at.desc()).all()