def match_skills(required_skills: list, profile_skills: list) -> dict:
    required_lower = [s.lower().strip() for s in required_skills]
    profile_lower = [s.lower().strip() for s in profile_skills]

    matched = []
    missing = []

    for skill in required_lower:
        if any(skill in p or p in skill for p in profile_lower):
            matched.append(skill)
        else:
            missing.append(skill)

    total = len(required_lower)
    missing_ratio = len(missing) / total if total > 0 else 0

    return {
        "matched_skills": matched,
        "missing_skills": missing,
        "should_block": missing_ratio > 0.5,
    }