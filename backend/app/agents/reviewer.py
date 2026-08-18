def review_resume(resume: dict, profile: dict) -> dict:
    profile_text = str(profile).lower()
    flagged_items = []

    def check_list(items, label):
        for item in items:
            item_str = str(item).lower()
            words = item_str.split()
            for word in words:
                if len(word) > 4 and word not in profile_text:
                    flagged_items.append(f"Possible unverified {label}: '{item}'")
                    break

    skill_cats = resume.get("skill_categories", [])
    for cat in skill_cats:
        check_list(cat.get("skills", []), "skill")

    projects = resume.get("projects", [])
    for proj in projects:
        check_list(proj.get("tech_used", []), "tech")

    fabrication_found = len(flagged_items) > 0

    return {
        "fabrication_found": fabrication_found,
        "flagged_items": flagged_items,
    }