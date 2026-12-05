import { experimentHref, experiments } from './experiments'
import './Favorites.css'

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' })

function Row({ item, onRemove }) {
  const experiment = experiments.find(({ code }) => code === item.simulationCode)
  if (!experiment) return null
  return (
    <tr>
      <th scope="row"><a href={experimentHref(experiment.id)}>{experiment.title}</a></th>
      <td data-label="Category">{experiment.category}</td>
      <td data-label="Equation" className="formula">{experiment.formula}</td>
      <td data-label="Added"><time dateTime={item.addedAt}>{dateFormat.format(new Date(item.addedAt))}</time></td>
      <td className="favorites-actions">
        <a href={experimentHref(experiment.id)} aria-label={`Open ${experiment.title}`}>Open</a>
        <button type="button" aria-label={`Remove ${experiment.title} from favourites`} onClick={() => onRemove(experiment.code)}>Remove</button>
      </td>
    </tr>
  )
}

export default function Favorites({ libraryHref, loginHref, favorites }) {
  const { loggedIn, loaded, items, error, toggle } = favorites
  return (
    <section className="favorites-page" aria-labelledby="favorites-title">
      <a className="back" href={libraryHref}>← Back to experiment library</a>
      <h1 id="favorites-title">Favourites</h1>
      {!loggedIn ? (
        <div className="favorites-empty">
          <p>Log in to save simulations and find them here.</p>
          <a className="back" href={loginHref}>Log in →</a>
        </div>
      ) : !loaded ? (
        <div className="favorites-empty"><p role="status">Loading your favourites…</p></div>
      ) : items.length > 0 ? (
        <div className="favorites-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Simulation</th>
                <th scope="col">Category</th>
                <th scope="col">Equation</th>
                <th scope="col">Added</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => <Row key={item.simulationCode} item={item} onRemove={toggle} />)}
            </tbody>
          </table>
        </div>
      ) : !error && (
        <div className="favorites-empty">
          <p>No favourites yet. Press the star on any experiment to add it.</p>
          <a className="back" href={libraryHref}>Explore experiments →</a>
        </div>
      )}
    </section>
  )
}
