"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { authFetch } from "../../lib/authFetch";
import { useAuthGuard } from "../../lib/useAuthGuard";

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

const EMPTY_CONTENT = {
  professional_title: "",
  objective: "",
  skill_categories: [],
  work_experience: [],
  projects: [],
  education: [],
  soft_skills: [],
};

export default function ResumeReviewPage() {
  const params = useParams();
  const router = useRouter();
  const checking = useAuthGuard();
  const resumeId = params.id;

  const [resume, setResume] = useState<any>(null);
  const [applyInfo, setApplyInfo] = useState<any>(null);
  const [contactInfo, setContactInfo] = useState<any>(null);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState<any>(EMPTY_CONTENT);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (checking) return;

    authFetch(`http://localhost:8000/resumes/${resumeId}`)
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          return null;
        }
        if (!res.ok) throw new Error("Failed to load resume");
        return res.json();
      })
      .then((data) => {
        if (data) setResume(data);
      })
      .catch(() => setError("Could not reach the server. Is the backend running?"));

    authFetch(`http://localhost:8000/resumes/${resumeId}/apply-link`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setApplyInfo(data);
      })
      .catch(() => {
        /* apply link is a nice-to-have; ignore failures here */
      });

    // resume ke "content" mein naam nahi hota (wo profile ke contact_info mein hai) —
    // isliye full name dikhane ke liye profile ko alag se fetch karna padta hai
    authFetch("http://localhost:8000/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setContactInfo(data.contact_info || {});
      })
      .catch(() => {
        /* naam optional hai on-screen, fail ho to bhi page chalta rahe */
      });
  }, [resumeId, router, checking]);

  function handleDownload(format: "pdf" | "docx") {
    window.open(`http://localhost:8000/resumes/${resumeId}/download/${format}`, "_blank");
  }

  function handleApply() {
    if (applyInfo?.apply_target) {
      window.open(applyInfo.apply_target, "_blank");
    }
  }

  function draft(key: string) {
    return drafts[key] || "";
  }

  function setDraft(key: string, value: string) {
    setDrafts((d) => ({ ...d, [key]: value }));
  }

  function startEditing() {
    const content = resume.content || {};
    setEditContent({
      professional_title: content.professional_title ?? "",
      objective: content.objective ?? "",
      skill_categories: content.skill_categories ?? [],
      work_experience: content.work_experience ?? [],
      projects: content.projects ?? [],
      education: content.education ?? [],
      soft_skills: content.soft_skills ?? [],
    });
    setSaveError("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setSaveError("");
  }

  async function saveEdits() {
    setSaving(true);
    setSaveError("");
    try {
      const res = await authFetch(`http://localhost:8000/resumes/${resumeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent }),
      });
      if (res.ok) {
        const data = await res.json();
        setResume(data);
        setEditing(false);
      } else {
        const data = await res.json().catch(() => ({}));
        setSaveError(data.detail || "Failed to save changes. Please try again.");
      }
    } catch (err) {
      setSaveError("Could not reach the server. Is the backend running?");
    } finally {
      setSaving(false);
    }
  }

  // ---- skill categories ----
  function addCategory() {
    setEditContent({ ...editContent, skill_categories: [...editContent.skill_categories, { category: "", skills: [] }] });
  }
  function removeCategory(i: number) {
    setEditContent({ ...editContent, skill_categories: editContent.skill_categories.filter((_: any, idx: number) => idx !== i) });
  }
  function updateCategoryName(i: number, name: string) {
    const updated = [...editContent.skill_categories];
    updated[i] = { ...updated[i], category: name };
    setEditContent({ ...editContent, skill_categories: updated });
  }
  function addSkill(i: number) {
    const key = `skill-${i}`;
    const val = draft(key).trim();
    if (!val) return;
    const updated = [...editContent.skill_categories];
    updated[i] = { ...updated[i], skills: [...updated[i].skills, val] };
    setEditContent({ ...editContent, skill_categories: updated });
    setDraft(key, "");
  }
  function removeSkill(i: number, si: number) {
    const updated = [...editContent.skill_categories];
    updated[i] = { ...updated[i], skills: updated[i].skills.filter((_: any, idx: number) => idx !== si) };
    setEditContent({ ...editContent, skill_categories: updated });
  }

  // ---- work experience ----
  function addWorkExperience() {
    setEditContent({ ...editContent, work_experience: [...editContent.work_experience, { company: "", role: "", duration: "", bullets: [] }] });
  }
  function removeWorkExperience(i: number) {
    setEditContent({ ...editContent, work_experience: editContent.work_experience.filter((_: any, idx: number) => idx !== i) });
  }
  function updateWorkField(i: number, field: string, value: string) {
    const updated = [...editContent.work_experience];
    updated[i] = { ...updated[i], [field]: value };
    setEditContent({ ...editContent, work_experience: updated });
  }
  function addWorkBullet(i: number) {
    const key = `work-bullet-${i}`;
    const val = draft(key).trim();
    if (!val || editContent.work_experience[i].bullets.length >= 4) return;
    const updated = [...editContent.work_experience];
    updated[i] = { ...updated[i], bullets: [...updated[i].bullets, val] };
    setEditContent({ ...editContent, work_experience: updated });
    setDraft(key, "");
  }
  function removeWorkBullet(i: number, bi: number) {
    const updated = [...editContent.work_experience];
    updated[i] = { ...updated[i], bullets: updated[i].bullets.filter((_: any, idx: number) => idx !== bi) };
    setEditContent({ ...editContent, work_experience: updated });
  }

  // ---- projects ----
  function addProject() {
    setEditContent({ ...editContent, projects: [...editContent.projects, { category: "", name: "", tech_used: [], bullets: [] }] });
  }
  function removeProject(i: number) {
    setEditContent({ ...editContent, projects: editContent.projects.filter((_: any, idx: number) => idx !== i) });
  }
  function updateProjectField(i: number, field: string, value: string) {
    const updated = [...editContent.projects];
    updated[i] = { ...updated[i], [field]: value };
    setEditContent({ ...editContent, projects: updated });
  }
  function addTech(i: number) {
    const key = `tech-${i}`;
    const val = draft(key).trim();
    if (!val) return;
    const updated = [...editContent.projects];
    updated[i] = { ...updated[i], tech_used: [...updated[i].tech_used, val] };
    setEditContent({ ...editContent, projects: updated });
    setDraft(key, "");
  }
  function removeTech(i: number, ti: number) {
    const updated = [...editContent.projects];
    updated[i] = { ...updated[i], tech_used: updated[i].tech_used.filter((_: any, idx: number) => idx !== ti) };
    setEditContent({ ...editContent, projects: updated });
  }
  function addProjBullet(i: number) {
    const key = `proj-bullet-${i}`;
    const val = draft(key).trim();
    if (!val || editContent.projects[i].bullets.length >= 4) return;
    const updated = [...editContent.projects];
    updated[i] = { ...updated[i], bullets: [...updated[i].bullets, val] };
    setEditContent({ ...editContent, projects: updated });
    setDraft(key, "");
  }
  function removeProjBullet(i: number, bi: number) {
    const updated = [...editContent.projects];
    updated[i] = { ...updated[i], bullets: updated[i].bullets.filter((_: any, idx: number) => idx !== bi) };
    setEditContent({ ...editContent, projects: updated });
  }

  // ---- education ----
  function addEducation() {
    setEditContent({ ...editContent, education: [...editContent.education, { degree: "", institute: "", status: "", coursework: "" }] });
  }
  function removeEducation(i: number) {
    setEditContent({ ...editContent, education: editContent.education.filter((_: any, idx: number) => idx !== i) });
  }
  function updateEducationField(i: number, field: string, value: string) {
    const updated = [...editContent.education];
    updated[i] = { ...updated[i], [field]: value };
    setEditContent({ ...editContent, education: updated });
  }

  // ---- soft skills ----
  function addSoftSkill() {
    const val = draft("soft-skill").trim();
    if (!val) return;
    setEditContent({ ...editContent, soft_skills: [...editContent.soft_skills, val] });
    setDraft("soft-skill", "");
  }
  function removeSoftSkill(i: number) {
    setEditContent({ ...editContent, soft_skills: editContent.soft_skills.filter((_: any, idx: number) => idx !== i) });
  }

  if (checking) return <p className="p-8 text-gray-500">Loading...</p>;
  if (error) return <p className="p-8 text-red-600">{error}</p>;
  if (!resume) return <p className="p-8">Loading...</p>;

  const content = resume.content || {};

  const inputClass = "border border-gray-300 rounded-lg px-4 py-2 w-full focus:outline-none focus:border-[#1F3D2B]";
  const labelClass = "text-sm font-medium text-gray-600 mb-1 block";
  const sectionTitleClass = "text-lg font-bold text-[#1F3D2B] mb-4 mt-6";
  const tagClass = "flex items-center gap-2 bg-[#F7F8F3] border border-gray-200 rounded-full px-3 py-1 text-sm text-gray-700";
  const removeTagClass = "text-gray-400 hover:text-red-500 font-bold";
  const addRowClass = "flex gap-2 mt-3";
  const smallAddBtnClass = "bg-[#1F3D2B] text-white text-sm font-semibold rounded-lg px-4 py-2 hover:opacity-90 shrink-0";
  const bigAddBtnClass = "bg-white text-[#1F3D2B] border-2 border-[#1F3D2B] text-sm font-semibold rounded-lg px-4 py-2 hover:bg-[#1F3D2B] hover:text-white transition-colors";
  const removeEntryBtnClass = "text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors";

  return (
    <div className="flex min-h-screen bg-[#F7F8F3]">
      <Sidebar />
      <main className="flex-1 py-10 px-6 md:px-10 md:ml-64">
      <div className="max-w-3xl mx-auto">

        {resume.missing_skills?.length > 0 && (
          <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg p-4 mb-4">
            <strong>Missing skills for this job:</strong> {resume.missing_skills.join(", ")}
          </div>
        )}

        {resume.flagged_items?.length > 0 && (
          <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg p-4 mb-4">
            <strong>Please review these items:</strong>
            <ul className="list-disc ml-5 mt-1">
              {resume.flagged_items.map((item: string, i: number) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {!editing ? (
          <>
            <div className="bg-white rounded-2xl shadow-md p-10">
              {contactInfo?.full_name && (
                <h1 className="text-2xl font-bold text-center text-[#1F3D2B]">
                  {contactInfo.full_name}
                </h1>
              )}
              <p className="text-center text-gray-600 italic">
                {content.professional_title}
              </p>

              {contactInfo && (
                <p className="text-center text-gray-500 text-sm mt-1">
                  {[
                    contactInfo.email,
                    contactInfo.phone,
                    contactInfo.linkedin,
                    contactInfo.location,
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </p>
              )}

              <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Objective</h2>
              <p className="text-gray-700">{content.objective}</p>

              {(content.skill_categories?.length > 0 || content.other_technical_skills?.length > 0) && (
                <>
                  <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Technical Skills</h2>
                  {content.skill_categories?.map((cat: any, i: number) => (
                    <p key={i} className="text-gray-700">
                      <strong>{cat.category}:</strong> {cat.skills?.join(", ")}
                    </p>
                  ))}
                  {content.other_technical_skills?.length > 0 && (
                    <p className="text-gray-700">
                      <strong>Other Technical Skills:</strong> {content.other_technical_skills.join(", ")}
                    </p>
                  )}
                </>
              )}

              {content.work_experience?.length > 0 && (
                <>
                  <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Work Experience</h2>
                  {content.work_experience.map((job: any, i: number) => (
                    <div key={i} className="mb-3">
                      <p className="font-semibold">{job.role} — {job.company} | {job.duration}</p>
                      <ul className="list-disc ml-5 text-gray-700">
                        {job.bullets?.map((bullet: string, bi: number) => (
                          <li key={bi}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </>
              )}

              <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Projects</h2>
              {content.projects?.map((proj: any, i: number) => (
                <div key={i} className="mb-3">
                  <p className="font-semibold">{proj.name} — {proj.tech_used?.join(", ")}</p>
                  <ul className="list-disc ml-5 text-gray-700">
                    {proj.bullets?.map((bullet: string, bi: number) => (
                      <li key={bi}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ))}

              <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Education</h2>
              {content.education?.map((edu: any, i: number) => (
                <p key={i} className="text-gray-700">
                  {edu.degree} — {edu.institute} | {edu.status}
                </p>
              ))}

              {content.soft_skills?.length > 0 && (
                <>
                  <h2 className="text-lg font-semibold text-[#1F3D2B] mt-6">Soft Skills</h2>
                  <p className="text-gray-700">{content.soft_skills.join(" • ")}</p>
                </>
              )}
            </div>

            <div className="flex gap-3 mt-6 justify-center flex-wrap">
              <button
                onClick={() => handleDownload("pdf")}
                className="bg-[#1F3D2B] text-white font-semibold rounded-full px-6 py-2 hover:opacity-90"
              >
                Download PDF
              </button>
              <button
                onClick={() => handleDownload("docx")}
                className="bg-[#1F3D2B] text-white font-semibold rounded-full px-6 py-2 hover:opacity-90"
              >
                Download Word
              </button>
              <button
                onClick={handleApply}
                className="bg-white text-[#1F3D2B] border-2 border-[#1F3D2B] font-semibold rounded-full px-6 py-2 hover:bg-[#1F3D2B] hover:text-white transition-colors"
              >
                {applyInfo?.is_email ? "Open Email to Apply" : "Go to Job & Apply"}
              </button>
            </div>

            <div className="flex justify-center mt-4">
              <button
                onClick={startEditing}
                className="text-[#1F3D2B] font-semibold underline text-sm hover:opacity-80"
              >
                Edit Resume
              </button>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl shadow-md p-8">
            <h1 className="text-xl font-bold text-[#1F3D2B]">Edit Resume</h1>
            <p className="text-sm text-gray-500 mt-1">
              Make any changes below, then save. This only edits this one resume — your profile stays as-is.
            </p>

            <div>
              <label className={labelClass}>Professional Title</label>
              <input
                value={editContent.professional_title}
                onChange={(e) => setEditContent({ ...editContent, professional_title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="mt-4">
              <label className={labelClass}>Objective</label>
              <textarea
                value={editContent.objective}
                onChange={(e) => setEditContent({ ...editContent, objective: e.target.value })}
                rows={4}
                className={inputClass}
              />
            </div>

            <h2 className={sectionTitleClass}>Technical Skills</h2>
            {editContent.skill_categories.map((cat: any, i: number) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                <div className="flex gap-2 items-center mb-3">
                  <input
                    placeholder="Category name"
                    value={cat.category}
                    onChange={(e) => updateCategoryName(i, e.target.value)}
                    className={inputClass}
                  />
                  <button type="button" onClick={() => removeCategory(i)} className={removeEntryBtnClass} title="Remove category">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {cat.skills.map((skill: string, si: number) => (
                    <span key={si} className={tagClass}>
                      {skill}
                      <button type="button" onClick={() => removeSkill(i, si)} className={removeTagClass}>×</button>
                    </span>
                  ))}
                </div>
                <div className={addRowClass}>
                  <input
                    placeholder="Add a skill"
                    value={draft(`skill-${i}`)}
                    onChange={(e) => setDraft(`skill-${i}`, e.target.value)}
                    className={inputClass}
                  />
                  <button type="button" onClick={() => addSkill(i)} className={smallAddBtnClass}>Add</button>
                </div>
              </div>
            ))}
            <button type="button" onClick={addCategory} className={bigAddBtnClass}>+ Add Category</button>

            <h2 className={sectionTitleClass}>Work Experience</h2>
            {editContent.work_experience.map((job: any, i: number) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                <div className="flex justify-end mb-2">
                  <button type="button" onClick={() => removeWorkExperience(i)} className={removeEntryBtnClass} title="Remove">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className={labelClass}>Company</label>
                    <input value={job.company} onChange={(e) => updateWorkField(i, "company", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Role</label>
                    <input value={job.role} onChange={(e) => updateWorkField(i, "role", e.target.value)} className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Duration</label>
                    <input value={job.duration} onChange={(e) => updateWorkField(i, "duration", e.target.value)} className={inputClass} />
                  </div>
                </div>
                <ul className="flex flex-col gap-2 mb-2">
                  {job.bullets.map((bullet: string, bi: number) => (
                    <li key={bi} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-1">•</span>
                      <span className="flex-1">{bullet}</span>
                      <button type="button" onClick={() => removeWorkBullet(i, bi)} className={removeTagClass}>×</button>
                    </li>
                  ))}
                </ul>
                {job.bullets.length < 4 && (
                  <div className={addRowClass}>
                    <input
                      placeholder="Add a bullet point"
                      value={draft(`work-bullet-${i}`)}
                      onChange={(e) => setDraft(`work-bullet-${i}`, e.target.value)}
                      className={inputClass}
                    />
                    <button type="button" onClick={() => addWorkBullet(i)} className={smallAddBtnClass}>Add</button>
                  </div>
                )}
              </div>
            ))}
            <button type="button" onClick={addWorkExperience} className={bigAddBtnClass}>+ Add Work Experience</button>

            <h2 className={sectionTitleClass}>Projects</h2>
            {editContent.projects.map((proj: any, i: number) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                <div className="flex justify-end mb-2">
                  <button type="button" onClick={() => removeProject(i)} className={removeEntryBtnClass} title="Remove">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className={labelClass}>Category</label>
                    <input value={proj.category} onChange={(e) => updateProjectField(i, "category", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Project Name</label>
                    <input value={proj.name} onChange={(e) => updateProjectField(i, "name", e.target.value)} className={inputClass} />
                  </div>
                </div>
                <label className={labelClass}>Tech Stack Used</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {proj.tech_used.map((tech: string, ti: number) => (
                    <span key={ti} className={tagClass}>
                      {tech}
                      <button type="button" onClick={() => removeTech(i, ti)} className={removeTagClass}>×</button>
                    </span>
                  ))}
                </div>
                <div className={addRowClass}>
                  <input
                    placeholder="Add a technology"
                    value={draft(`tech-${i}`)}
                    onChange={(e) => setDraft(`tech-${i}`, e.target.value)}
                    className={inputClass}
                  />
                  <button type="button" onClick={() => addTech(i)} className={smallAddBtnClass}>Add</button>
                </div>

                <label className={`${labelClass} mt-4`}>Bullet Points</label>
                <ul className="flex flex-col gap-2 mb-2">
                  {proj.bullets.map((bullet: string, bi: number) => (
                    <li key={bi} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-1">•</span>
                      <span className="flex-1">{bullet}</span>
                      <button type="button" onClick={() => removeProjBullet(i, bi)} className={removeTagClass}>×</button>
                    </li>
                  ))}
                </ul>
                {proj.bullets.length < 4 && (
                  <div className={addRowClass}>
                    <input
                      placeholder="Add a bullet point"
                      value={draft(`proj-bullet-${i}`)}
                      onChange={(e) => setDraft(`proj-bullet-${i}`, e.target.value)}
                      className={inputClass}
                    />
                    <button type="button" onClick={() => addProjBullet(i)} className={smallAddBtnClass}>Add</button>
                  </div>
                )}
              </div>
            ))}
            <button type="button" onClick={addProject} className={bigAddBtnClass}>+ Add Project</button>

            <h2 className={sectionTitleClass}>Education</h2>
            {editContent.education.map((edu: any, i: number) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                <div className="flex justify-end mb-2">
                  <button type="button" onClick={() => removeEducation(i)} className={removeEntryBtnClass} title="Remove">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Degree</label>
                    <input value={edu.degree} onChange={(e) => updateEducationField(i, "degree", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Institute</label>
                    <input value={edu.institute} onChange={(e) => updateEducationField(i, "institute", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Status</label>
                    <input value={edu.status} onChange={(e) => updateEducationField(i, "status", e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Relevant Coursework</label>
                    <input value={edu.coursework} onChange={(e) => updateEducationField(i, "coursework", e.target.value)} className={inputClass} />
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={addEducation} className={bigAddBtnClass}>+ Add Education</button>

            <h2 className={sectionTitleClass}>Soft Skills</h2>
            <div className="flex flex-wrap gap-2 mb-3">
              {editContent.soft_skills.map((skill: string, i: number) => (
                <span key={i} className={tagClass}>
                  {skill}
                  <button type="button" onClick={() => removeSoftSkill(i)} className={removeTagClass}>×</button>
                </span>
              ))}
            </div>
            <div className={addRowClass}>
              <input
                placeholder="Add a soft skill"
                value={draft("soft-skill")}
                onChange={(e) => setDraft("soft-skill", e.target.value)}
                className={inputClass}
              />
              <button type="button" onClick={addSoftSkill} className={smallAddBtnClass}>Add</button>
            </div>

            {saveError && (
              <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 mt-6">
                {saveError}
              </p>
            )}

            <div className="flex gap-3 mt-8">
              <button
                onClick={saveEdits}
                disabled={saving}
                className="bg-[#1F3D2B] text-white font-semibold rounded-full px-8 py-2 hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={cancelEditing}
                className="bg-white text-[#1F3D2B] border-2 border-[#1F3D2B] font-semibold rounded-full px-8 py-2 hover:bg-[#1F3D2B] hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      </main>
    </div>
  );
}
