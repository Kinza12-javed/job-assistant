from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

# database ke sath connection banata hai

is_sqlite = settings.database_url.startswith("sqlite")

# "check_same_thread" sirf SQLite ke liye chahiye — Postgres driver ye option
# samajhta hi nahi, isliye Postgres ke liye khaali connect_args bhejte hain
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# declarative_base() ek special class factory hai jo SQLAlchemy (Python library hai jo tumhe database se baat karne deti hai bina raw SQL likhe) library deti hai. jiske paas ye "power" hoti hai: "Jo bhi class mujhe (Base ko) inherit karegi, uske andar jitne bhi Column(...) likhe honge, unko main automatically database table ke columns samajh loonga."

Base = declarative_base()

# function har request ke liye ek database session kholta hai, kaam khatam hone pe band kar deta hai

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ye function saari tables (jo humne define ki hongi) database mein actually bana deta hai

def init_db():
    Base.metadata.create_all(bind=engine)
    _add_missing_columns()
    _backfill_null_json_columns()


# create_all() sirf NAYI tables banata hai — jo table pehle se ban chuki hai,
# usme naya column add nahi karta. Isliye jab kisi model mein naya field add
# ho, yahan uski entry daal do — purani (already-bani) DB delete kiye bina
# safely wo column add ho jayega.
def _add_missing_columns():
    migrations = [
        ("profiles", "other_technical_skills", "JSON"),
    ]
    with engine.connect() as conn:
        for table, column, col_type in migrations:
            if is_sqlite:
                existing_cols = [row[1] for row in conn.execute(text(f"PRAGMA table_info({table})"))]
            else:
                # Postgres mein column list nikalne ka tareeqa SQLite se alag hai —
                # PRAGMA ki jagah information_schema use karte hain
                existing_cols = [row[0] for row in conn.execute(
                    text("SELECT column_name FROM information_schema.columns WHERE table_name = :table"),
                    {"table": table}
                )]
            if column not in existing_cols:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"))
                conn.commit()


# jab column ALTER TABLE se add hota hai, purani rows mein uski value NULL reh jati hai
# (Python-side "default=[]" sirf naye INSERTs par lagta hai). Ye purani NULL values ko
# khaali list "[]" se replace kar deta hai, taake app crash na ho unhe padhte waqt.
def _backfill_null_json_columns():
    backfills = [
        ("profiles", "other_technical_skills", "[]"),
    ]
    with engine.connect() as conn:
        for table, column, empty_value in backfills:
            conn.execute(text(f"UPDATE {table} SET {column} = :val WHERE {column} IS NULL"), {"val": empty_value})
            conn.commit()