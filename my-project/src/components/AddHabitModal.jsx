import { useEffect, useState } from 'react'
import { getCategories } from '../api/habits'
import './AddHabitModal.css'

function AddHabitModal({ open, onClose, onAdd }) {
  const [categories, setCategories] = useState([])
  const [label, setLabel] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return undefined

    getCategories()
      .then((result) => {
        if (!result.success) {
          setError(result.error.message)
          return
        }
        setCategories(result.data)
        setCategory(result.data[0]?.id ?? '')
      })
      .catch(() => setError('Could not load categories.'))

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setLabel('')
        setError('')
        setLoading(false)
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  function handleClose() {
    setLabel('')
    setError('')
    setLoading(false)
    onClose()
  }

  if (!open) return null

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const selected = categories.find((entry) => entry.id === category)
    const result = await onAdd({
      label,
      domainId: selected?.domainId,
      subcategoryId: null,
    })

    if (!result.success) {
      setError(result.error.message)
      setLoading(false)
      return
    }

    handleClose()
  }

  return (
    <div className="add-habit-overlay" onClick={handleClose} role="presentation">
      <div
        className="add-habit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-habit-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="add-habit-header">
          <h2 id="add-habit-title">Add tracker</h2>
          <button
            type="button"
            className="add-habit-close"
            onClick={handleClose}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <form className="add-habit-form" onSubmit={handleSubmit}>
          <label className="add-habit-field">
            <span>Name</span>
            <input
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. Morning run"
              autoFocus
              required
            />
          </label>

          <fieldset className="add-habit-field">
            <legend>Category</legend>
            <div className="add-habit-categories">
              {categories.map((entry) => (
                <label
                  key={entry.id}
                  className={`add-habit-category${category === entry.id ? ' selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={entry.id}
                    checked={category === entry.id}
                    onChange={() => setCategory(entry.id)}
                  />
                  <span className="add-habit-category-label">{entry.label}</span>
                  <span className="add-habit-category-desc">{entry.description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && <p className="add-habit-error">{error}</p>}

          <div className="add-habit-actions">
            <button type="button" className="add-habit-cancel" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="add-habit-submit" disabled={loading}>
              {loading ? 'Adding…' : 'Add tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddHabitModal
