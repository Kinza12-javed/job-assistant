"use client";
import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { authFetch } from "../lib/authFetch";
import { useAuthGuard } from "../lib/useAuthGuard";
import { API_URL } from "../lib/config";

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

const DEFAULT_PROFILE = {
  professional_title: "",
  objective: "",
  contact_info: { full_name: "", email: "", phone: "", linkedin: "", location: "" },
  skill_categories: [],
  other_technical_skills: [],
  education: [],
  work_experience: [],
  projects: [],
  soft_skills: [],
};

export default function ProfilePage() {
  const checking = useAuthGuard();
  const [profile, setProfile] = useState<any>(DEFAULT_PROFILE);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (checking) return;
    authFetch(`${API_URL}/profile`)
      .then((res) => res.json())
      .then((data) =>
        setProfile({
          professional_title: data.professional_title ?? "",
          objective: data.objective ?? "",
          contact_info: {
            full_name: data.contact_info?.full_name ?? "",
            email: data.contact_info?.email ?? "",
            phone: data.contact_info?.phone ?? "",
            linkedin: data.contact_info?.linkedin ?? "",
            location: data.contact_info?.location ?? "",
          },
          skill_categories: data.skill_categories ?? [],
          other_technical_skills: data.other_technical_skills ?? [],
          education: data.education ?? [],
          work_experience: data.work_experience ?? [],
          projects: data.projects ?? [],
          soft_skills: data.soft_skills ?? [],
        })
      );
  }, [checking]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (
      !profile.contact_info.full_name.trim() ||
      !profile.contact_info.email.trim() ||
      !profile.contact_info.phone.trim()
    ) {
      setError("Please fill in Full Name, Email, and Phone above before saving.");
      return;
    }

    try {
      const res = await authFetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.detail || "Failed to save profile. Please try again.");
      }
    } catch (err) {
      setError("Could not reach the server. Is the backend running?");
    }
  }

  function draft(key: string) {
    return drafts[key] || "";
  }

  function setDraft(key: string, value: string) {
    setDrafts((d) => ({ ...d, [key]: value }));
  }

  // ---- contact info ----
  function updateContact(field: string, value: string) {
    setProfile({ ...profile, contact_info: { ...profile.contact_info, [field]: value } });
  }

  // ---- technical skills (categories + skills) ----
  function addCategory() {
    setProfile({
      ...profile,
      skill_categories: [...profile.skill_categories, { category: "", skills: [] }],
    });
  }

  function removeCategory(i: number) {
    setProfile({
      ...profile,
      skill_categories: profile.skill_categories.filter((_: any, idx: number) => idx !== i),
    });
  }

  function updateCategoryName(i: number, name: string) {
    const updated = [...profile.skill_categories];
    updated[i] = { ...updated[i], category: name };
    setProfile({ ...profile, skill_categories: updated });
  }

  function addSkill(i: number) {
    const key = `skill-${i}`;
    const val = draft(key).trim();
    if (!val) return;
    const updated = [...profile.skill_categories];
    updated[i] = { ...updated[i], skills: [...updated[i].skills, val] };
    setProfile({ ...profile, skill_categories: updated });
    setDraft(key, "");
  }

  function removeSkill(i: number, si: number) {
    const updated = [...profile.skill_categories];
    updated[i] = { ...updated[i], skills: updated[i].skills.filter((_: any, idx: number) => idx !== si) };
    setProfile({ ...profile, skill_categories: updated });
  }

  // ---- projects ----
  function addProject() {
    setProfile({
      ...profile,
      projects: [...profile.projects, { category: "", name: "", tech_used: [], bullets: [] }],
    });
  }

  function removeProject(i: number) {
    setProfile({ ...profile, projects: profile.projects.filter((_: any, idx: number) => idx !== i) });
  }

  function updateProjectField(i: number, field: string, value: string) {
    const updated = [...profile.projects];
    updated[i] = { ...updated[i], [field]: value };
    setProfile({ ...profile, projects: updated });
  }

  function addTech(i: number) {
    const key = `tech-${i}`;
    const val = draft(key).trim();
    if (!val) return;
    const updated = [...profile.projects];
    updated[i] = { ...updated[i], tech_used: [...updated[i].tech_used, val] };
    setProfile({ ...profile, projects: updated });
    setDraft(key, "");
  }

  function removeTech(i: number, ti: number) {
    const updated = [...profile.projects];
    updated[i] = { ...updated[i], tech_used: updated[i].tech_used.filter((_: any, idx: number) => idx !== ti) };
    setProfile({ ...profile, projects: updated });
  }

  function addBullet(i: number) {
    const key = `bullet-${i}`;
    const val = draft(key).trim();
    if (!val || profile.projects[i].bullets.length >= 3) return;
    const updated = [...profile.projects];
    updated[i] = { ...updated[i], bullets: [...updated[i].bullets, val] };
    setProfile({ ...profile, projects: updated });
    setDraft(key, "");
  }

  function removeBullet(i: number, bi: number) {
    const updated = [...profile.projects];
    updated[i] = { ...updated[i], bullets: updated[i].bullets.filter((_: any, idx: number) => idx !== bi) };
    setProfile({ ...profile, projects: updated });
  }

  // ---- work experience ----
  function addWorkExperience() {
    setProfile({
      ...profile,
      work_experience: [...profile.work_experience, { company: "", role: "", duration: "", bullets: [] }],
    });
  }

  function removeWorkExperience(i: number) {
    setProfile({ ...profile, work_experience: profile.work_experience.filter((_: any, idx: number) => idx !== i) });
  }

  function updateWorkExperienceField(i: number, field: string, value: string) {
    const updated = [...profile.work_experience];
    updated[i] = { ...updated[i], [field]: value };
    setProfile({ ...profile, work_experience: updated });
  }

  function addWorkBullet(i: number) {
    const key = `work-bullet-${i}`;
    const val = draft(key).trim();
    if (!val || profile.work_experience[i].bullets.length >= 4) return;
    const updated = [...profile.work_experience];
    updated[i] = { ...updated[i], bullets: [...updated[i].bullets, val] };
    setProfile({ ...profile, work_experience: updated });
    setDraft(key, "");
  }

  function removeWorkBullet(i: number, bi: number) {
    const updated = [...profile.work_experience];
    updated[i] = { ...updated[i], bullets: updated[i].bullets.filter((_: any, idx: number) => idx !== bi) };
    setProfile({ ...profile, work_experience: updated });
  }

  // ---- education ----
  function addEducation() {
    setProfile({
      ...profile,
      education: [...profile.education, { degree: "", institute: "", status: "", coursework: "" }],
    });
  }

  function removeEducation(i: number) {
    setProfile({ ...profile, education: profile.education.filter((_: any, idx: number) => idx !== i) });
  }

  function updateEducationField(i: number, field: string, value: string) {
    const updated = [...profile.education];
    updated[i] = { ...updated[i], [field]: value };
    setProfile({ ...profile, education: updated });
  }

  // ---- other technical skills (general-purpose, not part of a focused category) ----
  function addOtherTechSkill() {
    const val = draft("other-tech-skill").trim();
    if (!val) return;
    setProfile({ ...profile, other_technical_skills: [...profile.other_technical_skills, val] });
    setDraft("other-tech-skill", "");
  }

  function removeOtherTechSkill(i: number) {
    setProfile({
      ...profile,
      other_technical_skills: profile.other_technical_skills.filter((_: any, idx: number) => idx !== i),
    });
  }

  // ---- soft skills ----
  function addSoftSkill() {
    const val = draft("soft-skill").trim();
    if (!val) return;
    setProfile({ ...profile, soft_skills: [...profile.soft_skills, val] });
    setDraft("soft-skill", "");
  }

  function removeSoftSkill(i: number) {
    setProfile({ ...profile, soft_skills: profile.soft_skills.filter((_: any, idx: number) => idx !== i) });
  }

  const inputClass =
    "border border-gray-300 rounded-lg px-4 py-2 w-full focus:outline-none focus:border-[#1F3D2B]";
  const labelClass = "text-sm font-medium text-gray-600 mb-1 block";
  const sectionClass = "bg-white rounded-2xl shadow-md p-6 mb-6";
  const sectionTitleClass = "text-lg font-bold text-[#1F3D2B] mb-4";
  const tagClass =
    "flex items-center gap-2 bg-[#F7F8F3] border border-gray-200 rounded-full px-3 py-1 text-sm text-gray-700";
  const removeTagClass = "text-gray-400 hover:text-red-500 font-bold";
  const addRowClass = "flex gap-2 mt-3";
  const smallAddBtnClass =
    "bg-[#1F3D2B] text-white text-sm font-semibold rounded-lg px-4 py-2 hover:opacity-90 shrink-0";
  const bigAddBtnClass =
    "bg-white text-[#1F3D2B] border-2 border-[#1F3D2B] text-sm font-semibold rounded-lg px-4 py-2 hover:bg-[#1F3D2B] hover:text-white transition-colors";
  const removeEntryBtnClass = "text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors";

  if (checking) {
    return <p className="p-8 text-gray-500">Loading...</p>;
  }

  return (
    <div className="flex min-h-screen bg-[#F7F8F3]">
      <Sidebar />
      <main className="flex-1 py-10 px-6 md:px-10 md:ml-64">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-[#1F3D2B] mb-1">Edit Profile</h1>
          <p className="text-sm text-gray-500 mb-6">
            This information is used to generate tailored resumes for the jobs you apply to.
          </p>

          <form onSubmit={handleSave}>
            {/* Contact info */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Contact Info</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Full Name</label>
                  <input
                    placeholder="e.g. Ali Khan"
                    value={profile.contact_info.full_name}
                    onChange={(e) => updateContact("full_name", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    placeholder="you@example.com"
                    value={profile.contact_info.email}
                    onChange={(e) => updateContact("email", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Phone</label>
                  <input
                    placeholder="+92 300 1234567"
                    value={profile.contact_info.phone}
                    onChange={(e) => updateContact("phone", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>LinkedIn URL</label>
                  <input
                    placeholder="linkedin.com/in/yourname"
                    value={profile.contact_info.linkedin}
                    onChange={(e) => updateContact("linkedin", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Location</label>
                  <input
                    placeholder="Karachi, Pakistan"
                    value={profile.contact_info.location}
                    onChange={(e) => updateContact("location", e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Professional title + objective */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Professional Summary</h2>
              <div>
                <label className={labelClass}>Professional Title</label>
                <input
                  placeholder="e.g. AI Engineer | LLM & Agentic AI Systems"
                  value={profile.professional_title}
                  onChange={(e) => setProfile({ ...profile, professional_title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="mt-4">
                <label className={labelClass}>Objective</label>
                <textarea
                  placeholder="A short paragraph about your background and goals"
                  value={profile.objective}
                  onChange={(e) => setProfile({ ...profile, objective: e.target.value })}
                  rows={4}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Technical skills */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Technical Skills</h2>
              {profile.skill_categories.map((cat: any, i: number) => (
                <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                  <div className="flex gap-2 items-center mb-3">
                    <input
                      placeholder="Category name (e.g. Languages, Backend & APIs)"
                      value={cat.category}
                      onChange={(e) => updateCategoryName(i, e.target.value)}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => removeCategory(i)}
                      className={removeEntryBtnClass}
                      title="Remove category"
                      aria-label="Remove category"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {cat.skills.map((skill: string, si: number) => (
                      <span key={si} className={tagClass}>
                        {skill}
                        <button type="button" onClick={() => removeSkill(i, si)} className={removeTagClass}>
                          ×
                        </button>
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
                    <button type="button" onClick={() => addSkill(i)} className={smallAddBtnClass}>
                      Add
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addCategory} className={bigAddBtnClass}>
                + Add Category
              </button>
            </div>

            {/* Work Experience */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Work Experience</h2>
              {profile.work_experience.map((job: any, i: number) => (
                <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={() => removeWorkExperience(i)}
                      className={removeEntryBtnClass}
                      title="Remove work experience"
                      aria-label="Remove work experience"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                    <div>
                      <label className={labelClass}>Company</label>
                      <input
                        placeholder="e.g. Acme Corp"
                        value={job.company}
                        onChange={(e) => updateWorkExperienceField(i, "company", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Role</label>
                      <input
                        placeholder="e.g. Software Engineering Intern"
                        value={job.role}
                        onChange={(e) => updateWorkExperienceField(i, "role", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Duration</label>
                      <input
                        placeholder="e.g. Jun 2025 – Aug 2025"
                        value={job.duration}
                        onChange={(e) => updateWorkExperienceField(i, "duration", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className={labelClass}>Description (up to 4 bullet points)</label>
                  <ul className="flex flex-col gap-2 mb-2">
                    {job.bullets.map((bullet: string, bi: number) => (
                      <li key={bi} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="mt-1">•</span>
                        <span className="flex-1">{bullet}</span>
                        <button type="button" onClick={() => removeWorkBullet(i, bi)} className={removeTagClass}>
                          ×
                        </button>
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
                      <button type="button" onClick={() => addWorkBullet(i)} className={smallAddBtnClass}>
                        Add
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <button type="button" onClick={addWorkExperience} className={bigAddBtnClass}>
                + Add Work Experience
              </button>
            </div>

            {/* Projects */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Projects</h2>
              {profile.projects.map((proj: any, i: number) => (
                <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={() => removeProject(i)}
                      className={removeEntryBtnClass}
                      title="Remove project"
                      aria-label="Remove project"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                    <div>
                      <label className={labelClass}>Category / Group</label>
                      <input
                        placeholder="e.g. Generative AI & LLM Projects"
                        value={proj.category}
                        onChange={(e) => updateProjectField(i, "category", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Project Name</label>
                      <input
                        placeholder="e.g. Job Application Assistant"
                        value={proj.name}
                        onChange={(e) => updateProjectField(i, "name", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className={labelClass}>Tech Stack Used</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {proj.tech_used.map((tech: string, ti: number) => (
                      <span key={ti} className={tagClass}>
                        {tech}
                        <button type="button" onClick={() => removeTech(i, ti)} className={removeTagClass}>
                          ×
                        </button>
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
                    <button type="button" onClick={() => addTech(i)} className={smallAddBtnClass}>
                      Add
                    </button>
                  </div>

                  <label className={`${labelClass} mt-4`}>Description (1–3 bullet points)</label>
                  <ul className="flex flex-col gap-2 mb-2">
                    {proj.bullets.map((bullet: string, bi: number) => (
                      <li key={bi} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="mt-1">•</span>
                        <span className="flex-1">{bullet}</span>
                        <button type="button" onClick={() => removeBullet(i, bi)} className={removeTagClass}>
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  {proj.bullets.length < 3 && (
                    <div className={addRowClass}>
                      <input
                        placeholder="Add a bullet point"
                        value={draft(`bullet-${i}`)}
                        onChange={(e) => setDraft(`bullet-${i}`, e.target.value)}
                        className={inputClass}
                      />
                      <button type="button" onClick={() => addBullet(i)} className={smallAddBtnClass}>
                        Add
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <button type="button" onClick={addProject} className={bigAddBtnClass}>
                + Add Project
              </button>
            </div>

            {/* Education */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Education</h2>
              {profile.education.map((edu: any, i: number) => (
                <div key={i} className="border border-gray-200 rounded-xl p-4 mb-4">
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={() => removeEducation(i)}
                      className={removeEntryBtnClass}
                      title="Remove education entry"
                      aria-label="Remove education entry"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Degree</label>
                      <input
                        placeholder="e.g. BS Computer Science"
                        value={edu.degree}
                        onChange={(e) => updateEducationField(i, "degree", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Institute</label>
                      <input
                        placeholder="e.g. FAST NUCES"
                        value={edu.institute}
                        onChange={(e) => updateEducationField(i, "institute", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Status</label>
                      <input
                        placeholder="e.g. Currently Enrolled, or Graduated 2025"
                        value={edu.status}
                        onChange={(e) => updateEducationField(i, "status", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Relevant Coursework</label>
                      <input
                        placeholder="e.g. Data Structures, AI, Databases"
                        value={edu.coursework}
                        onChange={(e) => updateEducationField(i, "coursework", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addEducation} className={bigAddBtnClass}>
                + Add Education
              </button>
            </div>

            {/* Other Technical Skills */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Other Technical Skills</h2>
              <p className="text-sm text-gray-500 mb-3">
                General-purpose skills that aren't part of a focused category above (e.g. Java, C++).
                These show up on the resume as "Other Technical Skills" when they're not the main
                focus for a specific job.
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {profile.other_technical_skills.map((skill: string, i: number) => (
                  <span key={i} className={tagClass}>
                    {skill}
                    <button type="button" onClick={() => removeOtherTechSkill(i)} className={removeTagClass}>
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className={addRowClass}>
                <input
                  placeholder="Add a skill (e.g. Java)"
                  value={draft("other-tech-skill")}
                  onChange={(e) => setDraft("other-tech-skill", e.target.value)}
                  className={inputClass}
                />
                <button type="button" onClick={addOtherTechSkill} className={smallAddBtnClass}>
                  Add
                </button>
              </div>
            </div>

            {/* Soft skills */}
            <div className={sectionClass}>
              <h2 className={sectionTitleClass}>Soft Skills</h2>
              <div className="flex flex-wrap gap-2 mb-3">
                {profile.soft_skills.map((skill: string, i: number) => (
                  <span key={i} className={tagClass}>
                    {skill}
                    <button type="button" onClick={() => removeSoftSkill(i)} className={removeTagClass}>
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className={addRowClass}>
                <input
                  placeholder="Add a soft skill (e.g. Communication)"
                  value={draft("soft-skill")}
                  onChange={(e) => setDraft("soft-skill", e.target.value)}
                  className={inputClass}
                />
                <button type="button" onClick={addSoftSkill} className={smallAddBtnClass}>
                  Add
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="bg-[#1F3D2B] text-white font-semibold rounded-full py-2 mt-2 hover:opacity-90 px-8"
            >
              Save Profile
            </button>

            {saved && (
              <p className="text-green-600 bg-green-50 border border-green-200 rounded-lg px-4 py-2 mt-4">
                Profile saved.
              </p>
            )}

            {error && (
              <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 mt-4">
                {error}
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
