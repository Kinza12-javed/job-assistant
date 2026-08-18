from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.colors import HexColor
import io

DARK_GREEN = HexColor("#1F3D2B")


# projects/work-experience ko unki "category" ke hisaab se group karta hai, order wahi
# rehta hai jis order mein AI ne unhe bheja tha (most-relevant-first order preserve hota hai)
def _group_by_category(items):
    groups = {}
    order = []
    for item in items:
        cat = item.get("category") or "Other"
        if cat not in groups:
            groups[cat] = []
            order.append(cat)
        groups[cat].append(item)
    return [(cat, groups[cat]) for cat in order]


def generate_pdf(resume_content: dict, contact_info: dict) -> bytes:

    # ye ek "virtual file" hai jo memory RAM mein rehti hai (disk pe save nahi hoti)
    buffer = io.BytesIO()

    # ye reportlab ka "PDF banane wala engine" hai, jo humare buffer mein likhega
    doc = SimpleDocTemplate(
        buffer, pagesize=letter,
        topMargin=0.5*inch, bottomMargin=0.5*inch,
        leftMargin=0.6*inch, rightMargin=0.6*inch,
    )

    # Alag alag text styles taiyar karte hain — Times-Roman (serif) font family,
    # taake ek traditional/professional resume jaisa dikhe (reportlab ke built-in fonts
    # mein Times-Roman/Times-Bold/Times-Italic already available hain, koi extra file
    # install karne ki zaroorat nahi)
    styles = getSampleStyleSheet()
    name_style = ParagraphStyle("Name", parent=styles["Heading1"], alignment=TA_CENTER, fontName="Times-Bold", fontSize=20, textColor=DARK_GREEN, spaceAfter=2)
    title_style = ParagraphStyle("Title", parent=styles["Italic"], alignment=TA_CENTER, fontName="Times-Italic", fontSize=11, textColor=HexColor("#444444"))
    contact_style = ParagraphStyle("Contact", parent=styles["Normal"], alignment=TA_CENTER, fontName="Times-Roman", fontSize=9, textColor=HexColor("#444444"), spaceBefore=4)
    heading_style = ParagraphStyle("SectionHeading", parent=styles["Heading2"], fontName="Times-Bold", fontSize=12, textColor=DARK_GREEN, spaceBefore=14, spaceAfter=4)
    category_style = ParagraphStyle("Category", parent=styles["Normal"], fontName="Times-Bold", fontSize=10, textColor=DARK_GREEN, spaceBefore=6, spaceAfter=2)
    body_style = ParagraphStyle("Body", parent=styles["Normal"], fontName="Times-Roman", fontSize=10.5, leading=14)
    bullet_style = ParagraphStyle("Bullet", parent=body_style, leftIndent=14, spaceAfter=2)

    elements = []

    # ----- HEADER: naam, professional title, contact line -----
    elements.append(Paragraph(contact_info.get("full_name", ""), name_style))
    elements.append(Paragraph(resume_content.get("professional_title", ""), title_style))

    contact_line_parts = [
        contact_info.get("email", ""),
        contact_info.get("phone", ""),
        contact_info.get("linkedin", ""),
        contact_info.get("location", ""),
    ]
    contact_line = " | ".join([p for p in contact_line_parts if p])
    elements.append(Paragraph(contact_line, contact_style))
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(width="100%", thickness=1, color=DARK_GREEN, spaceAfter=6))

    def section_heading(text):
        elements.append(Paragraph(text, heading_style))
        elements.append(HRFlowable(width="100%", thickness=0.6, color=DARK_GREEN, spaceAfter=6))

    # ----- OBJECTIVE -----
    section_heading("OBJECTIVE")
    elements.append(Paragraph(resume_content.get("objective", ""), body_style))

    # ----- TECHNICAL SKILLS -----
    skill_categories = resume_content.get("skill_categories", [])
    other_technical_skills = resume_content.get("other_technical_skills", [])
    if skill_categories or other_technical_skills:
        section_heading("TECHNICAL SKILLS")
        for cat in skill_categories:
            line = f'<b>{cat.get("category", "")}:</b> {", ".join(cat.get("skills", []))}'
            elements.append(Paragraph(line, body_style))
        # AI kabhi kabhi "other_technical_skills" ko alag key ki tarah bhejta hai
        # (skill_categories ke andar merge kiye bina) — isay bhi render kar dete hain
        if other_technical_skills:
            line = f'<b>Other Technical Skills:</b> {", ".join(other_technical_skills)}'
            elements.append(Paragraph(line, body_style))

    # ----- WORK EXPERIENCE (sirf tab jab profile mein ho) -----
    work_experience = resume_content.get("work_experience", [])
    if work_experience:
        section_heading("WORK EXPERIENCE")
        for job in work_experience:
            job_title = f'<b>{job.get("role", "")}</b> — {job.get("company", "")} | {job.get("duration", "")}'
            elements.append(Paragraph(job_title, body_style))
            for bullet in job.get("bullets", []):
                elements.append(Paragraph(f'• {bullet}', bullet_style))
            elements.append(Spacer(1, 4))

    # ----- PROJECTS — category ke hisaab se grouped -----
    projects = resume_content.get("projects", [])
    if projects:
        section_heading("PROJECTS")
        for category, proj_list in _group_by_category(projects):
            elements.append(Paragraph(f'<b>{category.upper()}</b>', category_style))
            for proj in proj_list:
                proj_title = f'<b>{proj.get("name", "")}</b> | <i>{", ".join(proj.get("tech_used", []))}</i>'
                elements.append(Paragraph(proj_title, body_style))
                for bullet in proj.get("bullets", []):
                    elements.append(Paragraph(f'• {bullet}', bullet_style))
                elements.append(Spacer(1, 4))

    # ----- EDUCATION -----
    education = resume_content.get("education", [])
    if education:
        section_heading("EDUCATION")
        for edu in education:
            edu_line = f'<b>{edu.get("degree", "")}</b> — {edu.get("institute", "")} | {edu.get("status", "")}'
            elements.append(Paragraph(edu_line, body_style))
            if edu.get("coursework"):
                elements.append(Paragraph(f'Relevant coursework: {edu.get("coursework", "")}', bullet_style))

    # ----- SOFT SKILLS -----
    soft_skills = resume_content.get("soft_skills", [])
    if soft_skills:
        section_heading("SOFT SKILLS")
        elements.append(Paragraph(" • ".join(soft_skills), body_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer.read()
