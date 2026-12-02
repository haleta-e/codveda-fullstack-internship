import { OpportunityCard } from './OpportunityCard';
import { EmptyState } from '../common/EmptyState';

export function OpportunityGrid({ opportunities, savedIds = new Set(), onToggleSave, onResetFilters }) {
  if (!opportunities || opportunities.length === 0) {
    return (
      <EmptyState
        title="No matching opportunities found"
        description="Try broadening your search keywords, changing the category, or resetting your active filters."
        action={
          onResetFilters && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onResetFilters}>
              Reset Filters
            </button>
          )
        }
      />
    );
  }

  return (
    <div className="grid-3">
      {opportunities.map((opp) => (
        <OpportunityCard
          key={opp.id}
          opportunity={opp}
          isSaved={savedIds.has(opp.id)}
          onToggleSave={onToggleSave}
        />
      ))}
    </div>
  );
}
