import bcrypt
import jwt
from datetime import datetime, timedelta
from fastapi import HTTPException
from app.core.config import settings

# hash_password() — raw password leke usay encrypt karta hai (bcrypt library se). 

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

#verify_password() — login ke waqt use hota hai. User ne jo password type kiya, usay encrypted version se compare karta hai — batata hai match hai ya nahi (True/False).

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

# create_access_token() — ek JWT token banata hai jo 30 minute tak valid rahega (yaad hai humne pehle JWT discuss kiya tha — ye ek "digital ticket" hai jisse pata chalta hai user login hai).

def create_access_token(user_id: int) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.utcnow() + timedelta(minutes=30)
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")

# Har 30 min baad access token expire hoga, frontend chup-chaap refresh token bhej ke naya access token le lega — user ko pata bhi nahi chalega, dobara login nahi karna padega. Ye silsila 14 din tak chalta rahega. 14 din baad refresh token bhi expire ho jayega → ab user ko dobara (email/password se) login karna hoga.

def create_refresh_token(user_id: int) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.utcnow() + timedelta(days=14)
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")

# decode_token() — frontend se aane wala token leke check karta hai wo valid hai ya nahi
# Token ko header.payload.signature mein todna header + payload ko jwt_secret ke sath HMAC-SHA256 se dobara process kar ke naya signature banana. Us naye signature ko token ki asli signature se compare karna. Match nahi hua → error throw (InvalidSignatureError). Match ho gaya, lekin exp (expiry) nikal chuka → error throw (ExpiredSignatureError) Sab sahi → payload dictionary ({"user_id": ..., "exp": ...}) return kar deta hai
# Agar token expire ho chuka ho ya invalid ho, to yahin 401 error de deta hai
# (taake caller ko crash na ho, seedha "login dobara karo" wala jawab mile)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired, please log in again")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid authentication token")