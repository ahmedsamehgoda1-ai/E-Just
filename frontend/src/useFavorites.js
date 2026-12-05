import { useEffect, useState } from 'react'
import { addFavorite, getFavorites, getToken, removeFavorite } from './api'

const empty = { token: null, items: [], error: '', loaded: false }
const explain = (error) => `${error.message} If the backend was restarted, log in again.`

// The logged-in user's favourite simulations. The list is reloaded whenever the page changes.
export default function useFavorites(route, loginHref) {
  const token = getToken()
  const [state, setState] = useState(empty)
  // Never show one account's list to someone who logged out or switched account.
  const current = token && state.token === token ? state : empty

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false
    getFavorites()
      .then((items) => { if (!cancelled) setState({ token, items, error: '', loaded: true }) })
      .catch((error) => { if (!cancelled) setState({ token, items: [], error: explain(error), loaded: true }) })
    return () => { cancelled = true }
  }, [token, route])

  const has = (code) => current.items.some((item) => item.simulationCode === code)

  async function toggle(code) {
    if (!token) {
      window.location.hash = loginHref
      return
    }
    const remove = has(code)
    try {
      const added = remove ? await removeFavorite(code) : await addFavorite(code)
      setState((previous) => {
        const others = (previous.token === token ? previous.items : []).filter((item) => item.simulationCode !== code)
        return { token, items: remove ? others : [added, ...others], error: '', loaded: true }
      })
    } catch (error) {
      setState((previous) => ({ ...previous, token, error: explain(error), loaded: true }))
    }
  }

  return { loggedIn: Boolean(token), items: current.items, loaded: current.loaded, error: current.error, has, toggle }
}
