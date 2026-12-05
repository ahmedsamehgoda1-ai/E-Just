import './Favorites.css'

// A star that adds a simulation to the favourites, or takes it out again.
export default function FavoriteButton({ experiment, favorites, withLabel }) {
  const active = favorites.has(experiment.code)
  const action = !favorites.loggedIn ? 'Log in to save favourites'
    : active ? 'Remove from favourites' : 'Add to favourites'
  return (
    <button type="button" className={withLabel ? 'favorite-button labelled' : 'favorite-button'}
      aria-pressed={active} aria-label={`${action}: ${experiment.title}`} title={action}
      onClick={() => favorites.toggle(experiment.code)}>
      <span aria-hidden="true">{active ? '★' : '☆'}</span>
      {withLabel && (active ? 'In favourites' : 'Add to favourites')}
    </button>
  )
}
