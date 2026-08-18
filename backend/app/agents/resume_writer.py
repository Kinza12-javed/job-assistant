import json
from langchain_groq import ChatGroq
from app.core.config import settings

def get_llm():
    return ChatGroq(api_key=settings.groq_api_key, model="llama-3.3-70b-versatile", temperature=0.3)

async def write_resume(profile: dict, job_description: str, matched_skills: list) -> dict:
    llm = get_llm()

    prompt = f"""You are a senior professional resume writer. Build a resume tailored SPECIFICALLY
to the job description below, using ONLY information present in the user's profile. Do NOT invent,
assume, or add any skill, company, project, tool, achievement, or fact not explicitly in the profile.

CRITICAL — this must read like a resume written specifically for this one job, not a copy-paste of
the profile. A hiring manager should feel "this candidate tailored their resume for us." That means:
- Never repeat a sentence from the profile word-for-word. Rephrase everything in fresh wording.
- Emphasize and lead with whatever in the profile is most relevant to this specific job description.
- De-emphasize (but don't delete) profile content that has little to do with this job.
- Every fact must still trace back to something real in the profile — rewriting is about wording
  and emphasis, never about adding new claims.

Follow this exact section order and these rules:

1. OBJECTIVE — a short paragraph rewritten from scratch in your own words, tailored specifically to
   this job description. Never copy the profile's objective sentence-for-sentence.

2. TECHNICAL SKILLS — the profile already groups skills into categories. Keep categories that are
   relevant to this job as-is (using the profile's own category names). For any individual skill that
   is NOT relevant to this specific job (e.g. a general-purpose language/tool the job doesn't ask for),
   move it out of its category into a single catch-all category named exactly "Other Technical Skills"
   instead of leaving it under a category that implies it's a specialty. Also merge in any skills
   listed under the profile's separate "other_technical_skills" field into that same "Other Technical
   Skills" category. Do not drop any skill — every skill in the profile must appear somewhere.

3. WORK EXPERIENCE — only include this section if the profile actually has work_experience entries.
   Only include entries that are actually relevant to this job (same or related tech/domain) — if an
   entry has nothing to do with this job's core skills, leave it out entirely rather than forcing it
   in. For each entry you do include, reword the bullet points (2-4 short bullets) to highlight
   relevance to this job — never paste the profile's wording verbatim.

4. PROJECTS — group by category (use the profile's category names). Include ONLY projects that use
   skills/tech relevant to this job's core requirement (e.g. if the job is a Python role, leave out
   projects that are purely about an unrelated stack like Java, unless they also involve something
   relevant). Do not force in irrelevant projects just to fill space — a focused, shorter resume is
   better than a padded, unfocused one. Among the relevant ones, order with the MOST RELEVANT first.
   For each project, reword its bullet points into 2-4 short, punchy bullets that highlight relevance
   to this job — do not paste the profile's bullets verbatim, rewrite them while keeping the same facts.
   Exception: if excluding irrelevant projects would leave fewer than 2 projects total, include the
   next-most-relevant ones anyway so the resume doesn't look empty.

5. EDUCATION — keep degree, institute, status, and coursework as given.

6. SOFT SKILLS — keep as given.

USER PROFILE:
{json.dumps(profile, indent=2)}

JOB DESCRIPTION:
{job_description}

MATCHED SKILLS FOR THIS JOB:
{matched_skills}

Return JSON only, no other text, in this exact structure (omit "work_experience" entirely — i.e.
use an empty list — if the profile has none):
{{
  "professional_title": "...",
  "objective": "a tailored paragraph for this specific job, rewritten not copied",
  "skill_categories": [{{"category": "...", "skills": ["..."]}}],
  "work_experience": [{{"company": "...", "role": "...", "duration": "...", "bullets": ["...", "..."]}}],
  "projects": [{{"category": "...", "name": "...", "tech_used": ["..."], "bullets": ["...", "..."]}}],
  "education": [{{"degree": "...", "institute": "...", "status": "...", "coursework": "..."}}],
  "soft_skills": ["..."]
}}
"""

    response = await llm.ainvoke(prompt)
    text = response.content.strip()

    if text.startswith("```"):
        text = text.split("```")[1].replace("json", "", 1).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        print(f"Resume JSON parse failed. Raw AI response was:\n{text}")
        return {"error": "Failed to generate resume"}
