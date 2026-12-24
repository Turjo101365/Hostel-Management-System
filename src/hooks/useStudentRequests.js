import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getApiErrorMessage } from '../services/api'

/**
 * Loads a page of requests and runs its actions.
 * act(action, success, failure) shows the result, loads the page again and says whether it worked.
 */
export const useStudentRequests = (fetchData) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await fetchData())
      setError('')
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Failed to load your requests.'))
    }
  }, [fetchData])

  useEffect(() => {
    load()
  }, [load])

  const act = async (action, success, failure) => {
    setBusy(true)

    try {
      await action()
      toast.success(success)
      return true
    } catch (actionError) {
      toast.error(getApiErrorMessage(actionError, failure))
      return false
    } finally {
      setBusy(false)
      load()
    }
  }

  return { data, error, busy, load, act }
}
