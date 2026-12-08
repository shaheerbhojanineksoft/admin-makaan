export const ANALYTICS_ENTITIES = [
  { value: 'reels', label: 'Reels' },
  { value: 'listings', label: 'Listings' },
  { value: 'users', label: 'Users' },
  { value: 'lawyers', label: 'Lawyers' },
  { value: 'agencies', label: 'Agencies' },
  { value: 'recommendations', label: 'Recommendations' },
]

export const ANALYTICS_RANGES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: 'week', label: 'Last week' },
  { value: 'month', label: 'Last month' },
  { value: 'year', label: 'Last year' },
  { value: 'all', label: 'All time' },
]

export function getEntityLabel(value) {
  return ANALYTICS_ENTITIES.find((item) => item.value === value)?.label || value
}

export function getRangeLabel(value) {
  return ANALYTICS_RANGES.find((item) => item.value === value)?.label || value
}
