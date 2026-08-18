from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from datetime import datetime
from app.core.database import Base

class ApplicationHistory(Base):
    __tablename__ = "applications_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    send_method = Column(String, default="opened")
    status = Column(String, default="opened")
    sent_at = Column(DateTime, default=datetime.utcnow)