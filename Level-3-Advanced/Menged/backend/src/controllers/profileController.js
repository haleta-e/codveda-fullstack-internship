const userQueries = require('../queries/userQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const { isValidUrl, normalizeStringArray } = require('../utils/validators');

/**
 * Fetches the authenticated user's profile and completion percentage.
 * @route GET /api/users/profile
 */
const getMyProfile = async (req, res, next) => {
  try {
    const profile = await userQueries.getUserProfileByUserId(req.user.id);
    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Updates the authenticated user's profile fields, academic background, skills, and interests.
 * @route PUT /api/users/profile
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const {
      name,
      organization_name,
      education_level,
      university,
      academic_field,
      graduation_year,
      skills,
      interests,
      career_interests,
      preferred_location,
      bio,
      cv_url,
      portfolio_url,
      avatar_style,
    } = req.body;

    const errors = [];
    if (avatar_style !== undefined && !['female', 'male'].includes(avatar_style)) {
      errors.push('Avatar style must be female or male.');
    }
    if (name !== undefined && (!name || typeof name !== 'string' || name.trim().length < 2)) {
      errors.push('Name must be at least 2 characters.');
    }
    if (graduation_year !== undefined && graduation_year !== null && graduation_year !== '') {
      const yr = Number.parseInt(graduation_year, 10);
      if (Number.isNaN(yr) || yr < 1990 || yr > 2040) {
        errors.push('Graduation year must be between 1990 and 2040.');
      }
    }
    if (cv_url && !isValidUrl(cv_url)) {
      errors.push('CV URL must be a valid HTTP or HTTPS URL.');
    }
    if (portfolio_url && !isValidUrl(portfolio_url)) {
      errors.push('Portfolio URL must be a valid HTTP or HTTPS URL.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Profile validation failed.',
        errors,
      });
    }

    const updated = await userQueries.updateUserProfile(req.user.id, {
      name,
      organization_name,
      education_level: education_level !== undefined ? (education_level ? education_level.trim() : null) : undefined,
      university: university !== undefined ? (university ? university.trim() : null) : undefined,
      academic_field: academic_field !== undefined ? (academic_field ? academic_field.trim() : null) : undefined,
      graduation_year:
        graduation_year !== undefined
          ? graduation_year === '' || graduation_year === null
            ? null
            : Number.parseInt(graduation_year, 10)
          : undefined,
      skills: skills !== undefined ? normalizeStringArray(skills) : undefined,
      interests: interests !== undefined ? normalizeStringArray(interests) : undefined,
      career_interests: career_interests !== undefined ? normalizeStringArray(career_interests) : undefined,
      preferred_location: preferred_location !== undefined ? (preferred_location ? preferred_location.trim() : null) : undefined,
      bio: bio !== undefined ? (bio ? bio.trim() : null) : undefined,
      cv_url: cv_url !== undefined ? (cv_url ? cv_url.trim() : null) : undefined,
      portfolio_url: portfolio_url !== undefined ? (portfolio_url ? portfolio_url.trim() : null) : undefined,
      avatar_style: avatar_style !== undefined ? avatar_style : undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Returns a personalized opportunity feed based on the user's profile attributes.
 * @route GET /api/users/recommendations
 */
const getPersonalizedFeed = async (req, res, next) => {
  try {
    const profile = await userQueries.getUserProfileByUserId(req.user.id);
    const items = await opportunityQueries.getPersonalizedOpportunities(profile, 6);
    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getPersonalizedFeed,
};
