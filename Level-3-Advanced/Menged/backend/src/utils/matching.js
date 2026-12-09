/**
 * Computes a weighted profile-to-opportunity match score (0-100) and human-readable reasons.
 * Weights:
 *   - Academic Field / Career Interests: 35 pts
 *   - Skills Overlap: 35 pts
 *   - Opportunity Type Interest: 15 pts
 *   - Location / Work Arrangement: 15 pts
 */
const scoreOpportunityForProfile = (opportunity, profile) => {
  if (!profile) {
    return { match_score: 0, is_highly_suggested: false, match_reasons: [] };
  }

  let score = 0;
  const reasons = [];

  const oppField = String(opportunity.field || '').toLowerCase();
  const oppTitle = String(opportunity.title || '').toLowerCase();
  const oppDesc = String(opportunity.description || '').toLowerCase();
  const oppType = String(opportunity.type || '').toLowerCase();
  const oppLoc = String(opportunity.location || '').toLowerCase();
  const oppArr = String(opportunity.work_arrangement || '').toLowerCase();

  const academicField = String(profile.academic_field || '').toLowerCase().trim();
  const careerInterests = Array.isArray(profile.career_interests)
    ? profile.career_interests.map((c) => String(c).toLowerCase().trim()).filter(Boolean)
    : [];
  const skills = Array.isArray(profile.skills)
    ? profile.skills.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
    : [];
  const interests = Array.isArray(profile.interests)
    ? profile.interests.map((i) => String(i).toLowerCase().trim()).filter(Boolean)
    : [];
  const prefLoc = String(profile.preferred_location || '').toLowerCase().trim();

  // 1. Academic Field / Career Interests (35 pts)
  let fieldPts = 0;
  if (academicField) {
    const tokens = academicField.split(/[\s,/&-]+/).filter((t) => t.length > 2);
    if (oppField.includes(academicField) || academicField.includes(oppField && oppField.length > 2 ? oppField : '___')) {
      fieldPts = 35;
    } else if (tokens.some((t) => oppField.includes(t) || oppTitle.includes(t))) {
      fieldPts = 26;
    } else if (tokens.some((t) => oppDesc.includes(t))) {
      fieldPts = 15;
    }
  }
  if (fieldPts < 35 && careerInterests.length > 0) {
    const careerHit = careerInterests.some((ci) => oppField.includes(ci) || oppTitle.includes(ci) || oppDesc.includes(ci));
    if (careerHit) {
      fieldPts = Math.max(fieldPts, 30);
    }
  }
  if (fieldPts > 0) {
    score += fieldPts;
    reasons.push('Field match');
  }

  // 2. Skills Overlap (35 pts)
  const reqSkills = Array.isArray(opportunity.required_skills)
    ? opportunity.required_skills.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
    : [];

  if (skills.length > 0) {
    if (reqSkills.length > 0) {
      const matchedSkills = skills.filter((sk) =>
        reqSkills.some((rq) => rq === sk || rq.includes(sk) || sk.includes(rq))
      );
      if (matchedSkills.length > 0) {
        const ratio = Math.min(1, matchedSkills.length / Math.min(reqSkills.length, 3));
        score += Math.round(15 + ratio * 20);
        reasons.push(`${matchedSkills.length} skill${matchedSkills.length > 1 ? 's' : ''} matched`);
      }
    } else {
      const textHits = skills.filter((sk) => oppTitle.includes(sk) || oppDesc.includes(sk));
      if (textHits.length > 0) {
        score += Math.min(30, textHits.length * 10);
        reasons.push(`${textHits.length} skill${textHits.length > 1 ? 's' : ''} matched`);
      }
    }
  }

  // 3. Opportunity Type Interest (15 pts)
  if (interests.length > 0 && oppType) {
    const typeHit = interests.some((i) => oppType.includes(i) || i.includes(oppType));
    if (typeHit) {
      score += 15;
      reasons.push('Preferred category');
    }
  }

  // 4. Location & Work Arrangement (15 pts)
  if (prefLoc) {
    const locTokens = prefLoc.split(/[\s,/]+/).filter((t) => t.length > 2);
    const isRemotePref = prefLoc.includes('remote');
    const isRemoteOpp = oppArr === 'remote' || oppLoc.includes('remote');
    if (isRemotePref && isRemoteOpp) {
      score += 15;
      reasons.push('Remote match');
    } else if (locTokens.some((t) => oppLoc.includes(t)) || oppArr === 'hybrid') {
      score += 15;
      reasons.push('Location match');
    }
  } else if (oppArr === 'remote' || oppLoc.includes('ethiopia') || oppLoc.includes('addis')) {
    score += 8;
  }

  const bounded = Math.min(100, Math.max(0, Math.round(score)));
  return {
    match_score: bounded,
    is_highly_suggested: bounded >= 60,
    match_reasons: reasons,
  };
};

module.exports = {
  scoreOpportunityForProfile,
};
