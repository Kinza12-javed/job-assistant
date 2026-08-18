from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import io

DARK_GREEN = RGBColor(0x1F, 0x3D, 0x2B)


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


# section heading ke neeche ek patli horizontal line (border) daal deta hai —
# python-docx mein "<hr>" jaisi cheez nahi hoti, isliye paragraph ki bottom-border
# XML property use karte hain
def _add_bottom_border(paragraph, color="1F3D2B"):
    p = paragraph._p
    pPr = p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), color)
    pBdr.append(bottom)
    pPr.append(pBdr)


def _add_heading(doc, text):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(13)
    run.font.color.rgb = DARK_GREEN
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(4)
    _add_bottom_border(p)
    return p


def generate_docx(resume_content: dict, contact_info: dict) -> bytes:
    doc = Document()

    # poore document ka default font "Times New Roman" set kar dete hain (Word ka
    # "Normal" style) — jo bhi run apna font khud specify nahi karta, wo isay use karega
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Times New Roman"
    normal_style.font.size = Pt(11)

    # ----- HEADER: naam, professional title, contact line -----
    name_para = doc.add_paragraph()
    name_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    name_run = name_para.add_run(contact_info.get("full_name", ""))
    name_run.bold = True
    name_run.font.size = Pt(22)
    name_run.font.color.rgb = DARK_GREEN

    title_para = doc.add_paragraph()
    title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_run = title_para.add_run(resume_content.get("professional_title", ""))
    title_run.italic = True

    contact_line_parts = [
        contact_info.get("email", ""),
        contact_info.get("phone", ""),
        contact_info.get("linkedin", ""),
        contact_info.get("location", ""),
    ]
    contact_line = " | ".join([p for p in contact_line_parts if p])
    contact_para = doc.add_paragraph()
    contact_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    contact_run = contact_para.add_run(contact_line)
    contact_run.font.size = Pt(9)
    _add_bottom_border(contact_para)

    # ----- OBJECTIVE -----
    _add_heading(doc, "OBJECTIVE")
    doc.add_paragraph(resume_content.get("objective", ""))

    # ----- TECHNICAL SKILLS -----
    skill_categories = resume_content.get("skill_categories", [])
    other_technical_skills = resume_content.get("other_technical_skills", [])
    if skill_categories or other_technical_skills:
        _add_heading(doc, "TECHNICAL SKILLS")
        for cat in skill_categories:
            p = doc.add_paragraph()
            p.add_run(f'{cat.get("category", "")}: ').bold = True
            p.add_run(", ".join(cat.get("skills", [])))
        # AI kabhi kabhi "other_technical_skills" ko alag key ki tarah bhejta hai
        # (skill_categories ke andar merge kiye bina) — isay bhi render kar dete hain
        if other_technical_skills:
            p = doc.add_paragraph()
            p.add_run("Other Technical Skills: ").bold = True
            p.add_run(", ".join(other_technical_skills))

    # ----- WORK EXPERIENCE (sirf tab jab profile mein ho) -----
    work_experience = resume_content.get("work_experience", [])
    if work_experience:
        _add_heading(doc, "WORK EXPERIENCE")
        for job in work_experience:
            p = doc.add_paragraph()
            p.add_run(f'{job.get("role", "")} — {job.get("company", "")} | {job.get("duration", "")}').bold = True
            for bullet in job.get("bullets", []):
                doc.add_paragraph(bullet, style="List Bullet")

    # ----- PROJECTS — category ke hisaab se grouped -----
    projects = resume_content.get("projects", [])
    if projects:
        _add_heading(doc, "PROJECTS")
        for category, proj_list in _group_by_category(projects):
            cat_para = doc.add_paragraph()
            cat_run = cat_para.add_run(category.upper())
            cat_run.bold = True
            cat_run.font.color.rgb = DARK_GREEN
            for proj in proj_list:
                p = doc.add_paragraph()
                p.add_run(f'{proj.get("name", "")} | ').bold = True
                tech_run = p.add_run(", ".join(proj.get("tech_used", [])))
                tech_run.italic = True
                for bullet in proj.get("bullets", []):
                    doc.add_paragraph(bullet, style="List Bullet")

    # ----- EDUCATION -----
    education = resume_content.get("education", [])
    if education:
        _add_heading(doc, "EDUCATION")
        for edu in education:
            p = doc.add_paragraph()
            p.add_run(f'{edu.get("degree", "")} — {edu.get("institute", "")} | {edu.get("status", "")}').bold = True
            if edu.get("coursework"):
                doc.add_paragraph(f'Relevant coursework: {edu.get("coursework", "")}')

    # ----- SOFT SKILLS -----
    soft_skills = resume_content.get("soft_skills", [])
    if soft_skills:
        _add_heading(doc, "SOFT SKILLS")
        doc.add_paragraph(" • ".join(soft_skills))

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer.read()
