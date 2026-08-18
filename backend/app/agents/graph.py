from langgraph.graph import StateGraph, END
from typing import TypedDict, List
from app.agents.job_analyzer import analyze_job
from app.agents.skill_matcher import match_skills
from app.agents.resume_writer import write_resume
from app.agents.reviewer import review_resume

class ResumeState(TypedDict):
    job_description: str
    profile: dict
    required_skills: List[str]
    matched_skills: List[str]
    missing_skills: List[str]
    should_block: bool
    draft_resume: dict
    fabrication_found: bool
    flagged_items: List[str]
    retry_count: int
    final_status: str

async def job_analyzer_node(state: ResumeState) -> ResumeState:
    result = await analyze_job(state["job_description"])
    state["required_skills"] = result.get("required_skills", [])
    return state

def skill_matcher_node(state: ResumeState) -> ResumeState:
    profile_skills = []
    for cat in state["profile"].get("skill_categories", []):
        profile_skills.extend(cat.get("skills", []))
    # ".get(key, [])" ka default sirf tab lagta hai jab key missing ho — agar
    # purane profile record mein ye field NULL/None hai (key maujood, value None),
    # to ".get" None hi de deta, "or []" se dono cases (missing ya None) handle ho jate hain
    profile_skills.extend(state["profile"].get("other_technical_skills") or [])

    result = match_skills(state["required_skills"], profile_skills)
    state["matched_skills"] = result["matched_skills"]
    state["missing_skills"] = result["missing_skills"]
    state["should_block"] = result["should_block"]
    return state

async def resume_writer_node(state: ResumeState) -> ResumeState:
    result = await write_resume(state["profile"], state["job_description"], state["matched_skills"])
    state["draft_resume"] = result
    state["fabrication_found"] = "error" in result
    return state

def reviewer_node(state: ResumeState) -> ResumeState:
    if "error" in state["draft_resume"]:
        # resume_writer AI JSON parse fail hui thi — is khaali/broken content ko
        # review mein "clean" mark mat karo, warna ye "approved" ban kar save ho jayega.
        # fabrication_found True hi rehne do taake retry ho.
        state["flagged_items"] = ["Resume generation failed, retrying"]
        return state

    result = review_resume(state["draft_resume"], state["profile"])
    state["fabrication_found"] = result["fabrication_found"]
    state["flagged_items"] = result["flagged_items"]
    return state

def route_after_reviewer(state: ResumeState) -> str:
    if not state["fabrication_found"]:
        state["final_status"] = "approved"
        return "end"
    if state["retry_count"] >= 5:
        state["final_status"] = "needs_manual_review"
        return "end"
    state["retry_count"] += 1
    return "retry"

def build_graph():
    graph = StateGraph(ResumeState)

    graph.add_node("job_analyzer", job_analyzer_node)
    graph.add_node("skill_matcher", skill_matcher_node)
    graph.add_node("resume_writer", resume_writer_node)
    graph.add_node("reviewer", reviewer_node)

    graph.set_entry_point("job_analyzer")
    graph.add_edge("job_analyzer", "skill_matcher")
    # missing skills (chahe 100% missing hi kyun na ho) resume ko block nahi karti —
    # keyword-matching kabhi bhi confidently nahi bata sakti "bilkul relevant nahi hai",
    # isliye hamesha resume banate hain, missing skills sirf resume ke top par info ke tor par dikhti hain
    graph.add_edge("skill_matcher", "resume_writer")

    graph.add_conditional_edges(
        "reviewer",
        route_after_reviewer,
        {"retry": "resume_writer", "end": END}
    )

    return graph.compile()

resume_graph = build_graph()
