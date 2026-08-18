from fastapi import APIRouter, Depends, HTTPException, Cookie
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict, Any
from app.core.database import get_db
from app.profiles.models import Profile
from app.auth.utils import decode_token

router = APIRouter(prefix="/profile", tags=["profile"])

class ProfileUpdate(BaseModel):
    professional_title: str = ""
    objective: str = ""
    contact_info: Dict[str, Any] = {}
    skill_categories: List[Dict[str, Any]] = []
    other_technical_skills: List[str] = []
    education: List[Dict[str, Any]] = []
    work_experience: List[Dict[str, Any]] = []
    projects: List[Dict[str, Any]] = []
    soft_skills: List[str] = []

# Ye sirf itna karta hai: cookie leke, kholta hai, aur sirf ek number (user_id) nikal ke deta hai.

def get_current_user_id(access_token: str = Cookie(None)) -> int:
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)
    return payload["user_id"]

# user_id: int = Depends(get_current_user_id)
# → Ye bol raha hai: "is route ke chalne se PEHLE, get_current_user_id function chala do, jo number wapas de, wo user_id mein daal do."
# → Database mein jaake poochta hai: "is user_id (jaise 5) ki koi profile row hai kya?"
# Agar profile mili hi nahi (user ne kabhi save nahi ki), to error mat do — bas ek khaali/default profile (ProfileUpdate(), sab fields khaali "", []) wapas bhej do. Frontend ko khaali form dikhega, crash nahi hoga.
## User ki profile dhundo aur dikhao (na mile to khaali form do)

@router.get("")
def get_profile(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        return ProfileUpdate()
    return profile

# data: ProfileUpdate → frontend jo naya data bhej raha hai (jaise updated education, skills), wo yahan aata hai.
# Nahi hai (pehli baar save kar raha) → naya khaali Profile banao, db.add() se database mein daalne ki taiyari karo
# Hai → to wahi purani wali use karo (agla step usay update karega)
## User ki profile naya banao (agar nahi hai) ya update karo (agar hai), phir save karo

@router.put("")
def update_profile(data: ProfileUpdate, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        profile = Profile(user_id=user_id)
        db.add(profile)

    for field, value in data.dict().items():
        setattr(profile, field, value)

    db.commit()
    db.refresh(profile)
    return profile