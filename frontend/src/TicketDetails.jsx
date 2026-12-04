
import './TicketDetails.css'

function TicketDetails({
  ticket,
  user,
  onBack,
  onStatusChange,
  onAssignmentChange,
  onPriorityChange,
  onAddComment,
  backLabel = 'Back to All Tickets',
}) {
  const canManageTicket = user.role === 'Administrator' || user.role === 'Technician'
  return (
<div className="ticket-details-page">
  <button className="back-button" onClick={onBack}>
    ← {backLabel}
  </button>

  <div className="details-heading">
        <div>
<span className="breadcrumb">
  Workspace / {backLabel.replace('Back to ', '')} / {ticket.ticketNumber}
</span>
          <h1>{ticket.subject}</h1>
          <p>{ticket.ticketNumber}</p>
        </div>

      </div>

      <div className="details-grid">
        <section className="details-card">
          <h2>Description</h2>
          <p>{ticket.description}</p>
        </section>

        <section className="details-card">
          <h2>Ticket Information</h2>

          <div className="detail-row">
            <span>Requester</span>
            <strong>{ticket.requester}</strong>
          </div>

          {canManageTicket && <div className="detail-row">
  <span>Assigned Technician</span>

  <select
    value={ticket.assignedTo || ''}
    onChange={(e) =>
      onAssignmentChange(ticket.id, e.target.value)
    }
  >
    <option value="">Unassigned</option>
    <option value="Alex Morgan">Alex Morgan</option>
    <option value="Jessica Lee">Jessica Lee</option>
    <option value="Daniel Carter">Daniel Carter</option>
  </select>
</div>}

          <div className="detail-row">
            <span>Category</span>
            <strong>{ticket.category}</strong>
          </div>

{canManageTicket && <div className="detail-row">
  <span>Priority</span>
  <select
    value={ticket.priority}
    onChange={(e) =>
      onPriorityChange(ticket.id, e.target.value)
    }
  >
    <option value="Low">Low</option>
    <option value="Medium">Medium</option>
    <option value="High">High</option>
    <option value="Critical">Critical</option>
  </select>
</div>}

          <div className="detail-row">
            <span>Status</span>
            {canManageTicket ? (
              <select
                value={ticket.status}
                onChange={(e) => onStatusChange(ticket.id, e.target.value)}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            ) : (
              <span className={`status ${ticket.status.toLowerCase().replace(' ', '-')}`}>
                {ticket.status}
              </span>
            )}
          </div>
        </section>
      </div>

      <section className="details-card activity-section">
        <h2>Comments & Activity</h2>

        <div className="comment-list">
          {ticket.comments && ticket.comments.length > 0 ? (
            ticket.comments.map((comment) => (
              <div className="comment-item" key={comment.id}>
                <div className="comment-header">
                  <strong>{comment.author}</strong>
                  <span>{comment.createdAt}</span>
                </div>

                <p>{comment.text}</p>
              </div>
            ))
          ) : (
            <p className="no-comments">
              No comments yet. Start the conversation.
            </p>
          )}
        </div>

        <form
          className="comment-form"
          onSubmit={(e) => {
            e.preventDefault()

            const commentText = e.target.elements.comment.value.trim()

            if (!commentText) return

            onAddComment(ticket.id, commentText)
            e.target.reset()
          }}
        >
          <textarea
            name="comment"
            placeholder="Write an update or describe your troubleshooting steps..."
            rows="3"
          />

          <button type="submit" className="primary-button">
            Add Comment
          </button>
        </form>
      </section>
    </div>
  )
}


export default TicketDetails
