# ye batata hai table ka naam kya hoga aur uske andar kaun kaun se columns honge (aur unka type kya hoga) — ye class SQLAlchemy ko samajh aayegi aur SQLAlchemy automatically database mein table create kar dega jab init_db() chalega

from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.core.database import Base

class User(Base):

    # __tablename__ = "users" —> table jiska naam 'users' hai

    __tablename__ = "users"   

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)