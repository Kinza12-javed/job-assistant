from fastapi import APIRouter, Depends, HTTPException, Response, Cookie
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from app.core.config import settings
from app.core.database import get_db
from app.auth.models import User
from app.auth.utils import hash_password, verify_password, create_access_token, create_refresh_token, decode_token

router = APIRouter(prefix="/auth", tags=["auth"])

# cookie ki apni expiry (seconds mein) — JWT ke andar wale "exp" (utils.py) ke barabar
# honi zaroori hai, warna cookie khud "session cookie" ban jati hai aur browser band
# karte hi delete ho jati hai, chahe token abhi bhi valid ho
ACCESS_TOKEN_MAX_AGE = 30 * 60          # 30 minute
REFRESH_TOKEN_MAX_AGE = 14 * 24 * 60 * 60  # 14 din

# laptop pe (development): samesite="lax", secure=False — http://localhost pe bhi kaam karega
# Render pe (production): samesite="none", secure=True — cross-domain (vercel <-> onrender) ke liye zaroori
IS_PRODUCTION = settings.environment == "production"
COOKIE_SAMESITE = "none" if IS_PRODUCTION else "lax"
COOKIE_SECURE = IS_PRODUCTION

class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# 1️⃣ SIGNUP flow — jab naya user register karta hai
# User "Sign Up" dabata hai (naam, email, password)
#         │
#         ▼
# ① get_db()              [database.py] → database se connection kholta hai
#         │
#         ▼
# ② signup()               [routes.py] → ye main function hai, saara kaam yahi coordinate karta hai
#         │
#         ├─▶ ③ db.query(User).filter(...)   → check karta hai email pehle se hai kya
#         │
#         ├─▶ ④ hash_password(password)      [utils.py] → password ko bcrypt se encrypt karta hai
#         │        (andar: bcrypt.hashpw())
#         │
#         ├─▶ ⑤ User(...)                    [models.py] → naya row (object) banata hai (abhi save nahi hua)
#         │
#         ├─▶ ⑥ db.commit()                  → row ko actually database mein save karta hai
#         │        (yahan database khud id aur created_at generate karta hai)
#         │
#         └─▶ ⑦ db.refresh(new_user)         → database se wapas naya id/created_at padh ke laata hai
#         │
#         ▼
# ⑧ return {...}           → JSON response frontend ko wapas
# Chain: get_db → signup → hash_password → User → commit → refresh → return


@router.post("/signup", status_code=201)
def signup(data: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password)
    )
    db.add(new_user) # make new_user ready to be saved in db (model.py mein define kiya hai)
    db.commit()  # to save in db
    db.refresh(new_user)  # new id and created_at wapas fetch karta hai.
    return {"user": {"id": new_user.id, "name": new_user.name, "email": new_user.email, "created_at": new_user.created_at}}


#2️⃣ LOGIN flow — jab existing user login karta hai
# User email/password bhejta hai
#         │
#         ▼
# ① get_db()               [database.py]
#         │
#         ▼
# ② login()                [routes.py] → main coordinator
#         │
#         ├─▶ ③ db.query(User).filter(...)   → email se user dhundta hai
#         │
#         ├─▶ ④ verify_password(password, hash)  [utils.py] → bcrypt.checkpw()
#         │        typed password ko hash se compare karta hai (True/False)
#         │
#         │   ❌ agar False/user nahi mila → HTTPException(401) → yahin ruk jata hai
#         │
#         ├─▶ ⑤ create_access_token(user.id)   [utils.py] → jwt.encode() → 30-min token
#         │
#         ├─▶ ⑥ create_refresh_token(user.id)  [utils.py] → jwt.encode() → 14-din token
#         │
#         ├─▶ ⑦ response.set_cookie(...)  x2   → dono tokens ko cookie mein daal deta hai
#         │
#         ▼
# ⑧ return {...}            → user ka basic info JSON mein wapas
# Chain: get_db → login → verify_password → create_access_token → create_refresh_token → set_cookie → return


@router.post("/login")
def login(data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    response.set_cookie("access_token", access_token, httponly=True, samesite=COOKIE_SAMESITE, secure=COOKIE_SECURE, max_age=ACCESS_TOKEN_MAX_AGE)
    response.set_cookie("refresh_token", refresh_token, httponly=True, samesite=COOKIE_SAMESITE, secure=COOKIE_SECURE, max_age=REFRESH_TOKEN_MAX_AGE)
    return {"user": {"id": user.id, "name": user.name, "email": user.email}}


#3️⃣ REFRESH flow — jab access_token expire ho jata hai (30 min baad)
#Browser khud cookie mein se refresh_token attach karke bhejta hai
#         │
#         ▼
# ① refresh()               [routes.py] → main coordinator
#         │
#         ├─▶ ② decode_token(refresh_token)   [utils.py] → jwt.decode()
#         │        cookie ke andar wala token kholta hai, check karta hai valid hai kya
#         │        andar se {"user_id": 5, "exp": ...} milta hai
#         │
#         ├─▶ ③ create_access_token(payload["user_id"])   [utils.py] → naya 30-min token
#         │
#         ├─▶ ④ response.set_cookie("access_token", ...)   → naya token cookie mein set
#         │
#         ▼
# ⑤ return {"status": "refreshed"}
# Chain: refresh → decode_token → create_access_token → set_cookie → return
# (Note: get_db yahan use nahi ho raha — refresh sirf token check karta hai, database ko touch nahi karta)


@router.post("/refresh")
def refresh(response: Response, refresh_token: str = Cookie(None)):
    if not refresh_token:
        raise HTTPException(status_code=401, detail="No refresh token")
    payload = decode_token(refresh_token)
    new_access_token = create_access_token(payload["user_id"])
    response.set_cookie("access_token", new_access_token, httponly=True, samesite=COOKIE_SAMESITE, secure=COOKIE_SECURE, max_age=ACCESS_TOKEN_MAX_AGE)
    return {"status": "refreshed"}


# Ye route hai /auth/me (GET request pe chalta hai — matlab sirf data maangna hai, kuch save nahi karna).
# access_token: str = Cookie(None)
# Yaad hai humne bola tha — browser khud apne locker se cookie nikal ke request ke sath bhej deta hai? Ye line wahi cookie pakadti hai.
# FastAPI ko ye keh raha hai: "jab request aaye, uske andar se access_token naam ki cookie nikal ke is variable mein daal do."
# Cookie(None) → agar cookie mili nahi to None (khaali) de dena, error mat dena
# Ye db: Session = Depends(get_db) bhi wahi hai jo humne pehle dekha — database connection khol deta hai
# Cookie mil gayi — ab usko kholte hain. Yaad hai token ek encrypted-jaisi lambi string hoti hai ("eyJhbGc...xyz"), jisme andar chhupa hota hai {"user_id": 5, "exp": ...}.
# decode_token() (jo utils.py mein hai) is string ko kholta hai aur wapas Python dictionary deta hai:
# payload = {"user_id": 5, "exp": 1234567890}
#  user = db.query(User).filter(User.id == payload["user_id"]).first()
# Ab humein sirf ek number mila hai (user_id = 5) — naam, email kuch nahi mila abhi. Isliye database mein jaake poochte hain: "id number 5 wala user dhundo."
# payload["user_id"] → dictionary se 5 nikala
# db.query(User).filter(User.id == 5) → users table mein id=5 wali row dhundo
# .first() → wo row (ya None agar nahi mili) de do
# (INSHORT: Agar token valid hai aur user database mein hai, to hum uska naam/email wapas bhej denge. Agar token invalid hai ya user nahi mila, to 401 error throw karenge.
# Isi endpoint ko useAuthGuard call karta hai — agar 200 mile to "login sahi hai" samajh kar page dikhata hai, agar 401 mile to /login bhej deta hai.)


@router.get("/me")
def get_me(access_token: str = Cookie(None), db: Session = Depends(get_db)):
    if not access_token: # agar cookie nahi mili to user ko 401 error throw kar do
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(access_token)  #
    user = db.query(User).filter(User.id == payload["user_id"]).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {"id": user.id, "name": user.name, "email": user.email}


# 4️⃣ LOGOUT flow — dono cookies (access_token, refresh_token) clear kar deta hai
@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"status": "logged out"}