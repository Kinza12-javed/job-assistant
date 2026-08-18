# universal Job format — Adzuna aur JSearch dono APIs ka data isi shape mein convert hota hai

from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime
from app.core.database import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    external_id = Column(String, index=True)
    title = Column(String, nullable=False)
    company = Column(String, default="Unknown")
    description = Column(Text, default="")
    location = Column(String, default="")
    source = Column(String, nullable=False)
    apply_type = Column(String, default="form")
    apply_target = Column(String, default="")
    description_hash = Column(String, index=True)
    fetched_at = Column(DateTime, default=datetime.utcnow)