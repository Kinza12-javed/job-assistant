from sqlalchemy import Column, Integer, String, JSON, DateTime, ForeignKey
from datetime import datetime
from app.core.database import Base

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    job_description_hash_snapshot = Column(String, default="")
    content = Column(JSON, default={})
    matched_skills = Column(JSON, default=[])
    missing_skills = Column(JSON, default=[])
    flagged_items = Column(JSON, default=[])
    status = Column(String, default="draft")
    created_at = Column(DateTime, default=datetime.utcnow)