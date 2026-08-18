import json
from langchain_groq import ChatGroq
from app.core.config import settings

# ek function jo Groq ka AI model "taiyar" karta hai use karne ke liye.

def get_llm():
    return ChatGroq(api_key=settings.groq_api_key, model="llama-3.3-70b-versatile", temperature=0)

# ye function job description (text) leta hai, aur ek dictionary wapas deta hai (structured data)

async def analyze_job(job_description: str) -> dict:
    llm = get_llm()

    prompt = f"""You extract structured job requirements from a job description.
Return JSON only, no other text: {{"required_skills": ["skill1", "skill2"], "seniority": "junior/mid/senior"}}

Job Description:
{job_description}
"""

    # AI ko prompt bhejte hain, jawab ka wait karte hain
    response = await llm.ainvoke(prompt)
    # AI ka jawab nikaal ke extra spaces hata dete hain
    text = response.content.strip()

    if text.startswith("```"):
        text = text.split("```")[1].replace("json", "", 1).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"required_skills": [], "seniority": "unknown"}



        