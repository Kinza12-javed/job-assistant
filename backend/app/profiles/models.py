from sqlalchemy import Column, Integer, ForeignKey, JSON, DateTime
from datetime import datetime
from app.core.database import Base

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    professional_title = Column(JSON, default="")
    objective = Column(JSON, default="")
    contact_info = Column(JSON, default={})
    skill_categories = Column(JSON, default=[])
    other_technical_skills = Column(JSON, default=[])
    education = Column(JSON, default=[])
    work_experience = Column(JSON, default=[])
    projects = Column(JSON, default=[])
    soft_skills = Column(JSON, default=[])
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)