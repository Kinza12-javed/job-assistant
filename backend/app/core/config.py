from pydantic_settings import BaseSettings

# ek "blueprint" bana rahe hain jo .env file ki values ko Python variables mein badal dega

class Settings(BaseSettings):
    groq_api_key: str = ""
    mistral_api_key: str = ""
    jsearch_api_key: str = ""
    adzuna_app_id: str = ""
    adzuna_app_key: str = ""
    jwt_secret: str = "temporary-secret-change-later"
    database_url: str = "sqlite:///./job_assistant.db"
    # production frontend ka URL (Vercel se milega) — deploy ke waqt env var se set hoga
    frontend_url: str = ""
    # "development" (laptop pe) ya "production" (Render pe) — Render ke dashboard
    # mein ENVIRONMENT=production set karenge, laptop pe khaali/default rahega
    environment: str = "development"

# class Config: env_file = ".env" — batata hai "values .env file se lo"

    class Config:
        env_file = ".env"

# ek object banaya jisse hum poore project mein settings access kar sakein

settings = Settings()