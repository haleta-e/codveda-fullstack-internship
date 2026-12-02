const trackerQueries = require('../queries/trackerQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const { isValidId } = require('../utils/validators');

/**
 * Lists the authenticated user's saved/bookmarked opportunities.
 * @route GET /api/saved-opportunities
 */
const getSavedOpportunities = async (req, res, next) => {
  try {
    const items = await trackerQueries.listSavedOpportunities(req.user.id, req.query.folder_tag);
    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Saves/bookmarks an opportunity for the authenticated user.
 * @route POST /api/saved-opportunities
 */
const saveOpportunity = async (req, res, next) => {
  try {
    const { opportunity_id, folder_tag } = req.body;
    if (!isValidId(opportunity_id)) {
      return res.status(400).json({
        success: false,
        message: 'A valid opportunity_id is required.',
      });
    }

    const opp = await opportunityQueries.getOpportunityById(opportunity_id);
    if (!opp || opp.publication_status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'Opportunity not found.',
      });
    }

    const saved = await trackerQueries.saveOpportunity(
      req.user.id,
      Number.parseInt(opportunity_id, 10),
      folder_tag || 'General'
    );

    res.status(201).json({
      success: true,
      message: 'Opportunity saved to your list.',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Removes an opportunity from the authenticated user's saved list.
 * @route DELETE /api/saved-opportunities/:opportunityId
 */
const unsaveOpportunity = async (req, res, next) => {
  try {
    const { opportunityId } = req.params;
    if (!isValidId(opportunityId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opportunity ID.',
      });
    }

    const deleted = await trackerQueries.removeSavedOpportunity(req.user.id, opportunityId);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Saved opportunity record not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Opportunity removed from saved list.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
};
