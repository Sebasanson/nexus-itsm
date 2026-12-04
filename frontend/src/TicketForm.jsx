
import { useState } from 'react'
import './TicketForm.css'

function TicketForm({ onCancel, onSubmit, role, error }) {
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [requester, setRequester] = useState('')
  const [category, setCategory] = useState('Hardware')
  const [priority, setPriority] = useState('Medium')

  function handleSubmit(event) {
    event.preventDefault()

    onSubmit({
      subject,
      description,
      requester,
      category,
      priority,
    })
  }

  return (
    <div className="form-overlay">
      <div className="ticket-form">
        <div className="form-header">
          <div>
            <h2>Create Support Ticket</h2>
            <p>Submit a new IT support request.</p>
          </div>

          <button className="close-button" onClick={onCancel}>
            ×
          </button>
        </div>

          <form onSubmit={handleSubmit}>
          {role === 'Employee' ? (
            <p className="ticket-requester-note">Submitting as your signed-in account. Your name will be added automatically.</p>
          ) : (
            <>
              <label>Requester Name</label>
              <input
                value={requester}
                onChange={(e) => setRequester(e.target.value)}
                placeholder="Enter employee name"
                required
              />
            </>
          )}

          <label>Issue Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Briefly describe the issue"
            required
          />

          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain the problem in detail..."
            rows="4"
            required
          />

          <div className={`form-row ${role === 'Employee' ? 'single-field' : ''}`}>
            <div>
              <label>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>Hardware</option>
                <option>Software</option>
                <option>Network</option>
                <option>Accounts</option>
                <option>Security</option>
              </select>
            </div>

            {role !== 'Employee' && <div>
              <label>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </div>}
          </div>

          {error && <div className="ticket-form-error" role="alert">{error}</div>}

          <div className="form-actions">
            <button
              type="button"
              className="cancel-button"
              onClick={onCancel}
            >
              Cancel
            </button>

            <button type="submit" className="submit-button">
              Submit Ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TicketForm
