import { useEffect, useRef } from 'react'
import { createHistory, getToken, updateHistory } from './api'

// Wait a moment after the last slider change before saving, so dragging a slider
// does not send dozens of requests.
const SAVE_DELAY_MS = 1000

// Saves what the user is doing in a simulation to their history (only when logged in).
// The first save creates one history entry for this visit. Later changes update that
// same entry, so each visit ends up as one entry with the final slider values.
export default function useSaveHistory(simulationCode, parameters) {
  const entryId = useRef(null)
  const lastSave = useRef(Promise.resolve()) // saves run one after another
  const parametersJson = JSON.stringify(parameters)

  useEffect(() => {
    if (!getToken()) return undefined

    const timer = setTimeout(() => {
      lastSave.current = lastSave.current.then(async () => {
        try {
          const values = JSON.parse(parametersJson)
          if (entryId.current === null) {
            const entry = await createHistory(simulationCode, values)
            entryId.current = entry.id
          } else {
            await updateHistory(entryId.current, values)
          }
        } catch {
          // Saving history is a bonus. If it fails, the simulation keeps working.
        }
      })
    }, SAVE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [simulationCode, parametersJson])
}
