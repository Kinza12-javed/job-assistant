from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import init_db
from app.auth.routes import router as auth_router
from app.profiles.routes import router as profiles_router
from app.jobs.routes import router as jobs_router
from app.resumes.routes import router as resumes_router
from app.resumes.apply import router as apply_router
from app.history.routes import router as history_router



app = FastAPI(title="AI Job Application Assistant")

# Tumne routes.py mein router = APIRouter(...) banaya, aur usme /signup, /login jaise routes define kiye. Lekin ye file khud se koi server nahi chalati — ye sirf ek "plan/list" hai routes ka, kisi ko isay actual app mein "plug in" karna padega.Ye asal mein "plug in" karne wala step hai.

app.include_router(auth_router)
app.include_router(profiles_router)
app.include_router(jobs_router)
app.include_router(resumes_router)
app.include_router(apply_router)
app.include_router(history_router)

# app.add_middleware(CORSMiddleware, ...) — ye zaroori hai taako frontend backend se baat kar sake —
# browsers by default security ki wajah se alag origins ke beech communication block karte hain,
# ye us restriction ko controlled tareeqe se allow karta hai.
#
# "environment" ke hisaab se allowed list badalti hai:
# - laptop pe (development) -> sirf localhost allowed, taake koi bhi live backend ko localhost
#   se hit na kar sake
# - Render pe (production)  -> sirf asal Vercel URL allowed, localhost bilkul allow nahi
if settings.environment == "production":
    allowed_origins = [settings.frontend_url] if settings.frontend_url else []
else:
    allowed_origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# @app.on_event("startup") — ye kehta hai "jab server start ho, ye function chalao" — jo init_db() chalata hai (tables ban jati hain)

@app.on_event("startup")
def on_startup():
    init_db()

# @app.get("/") — ye ek route banata hai — jab koi browser http://localhost:8000/ pe jaye, ye function chalega aur simple JSON response dega (health check — "server zinda hai" confirm karne ke liye)

@app.get("/")
def health_check():
    return {"status": "ok", "service": "job-assistant-api", "version": "0.1.0"}