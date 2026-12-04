
import { useState } from 'react'
import TicketDetails from './TicketDetails'
import './AllTickets.css'

function MyTickets({
  tickets,
  user,
  onStatusChange,
  onAssignmentChange,
  onPriorityChange,
  onAddComment,
}) {
  const [selectedTicket, setSelectedTicket] = useState(null)

  const myTickets = tickets.filter(
    (ticket) => user.role === 'Employee' || ticket.assignedTo === user.name
  )

  if (selectedTicket) {
  const currentTicket = tickets.find(
    (ticket) => ticket.id === selectedTicket.id
  )

  if (!currentTicket) {
    return <p>Ticket not found.</p>
  }

return (
  <TicketDetails
    ticket={currentTicket}
    user={user}
    onBack={() => setSelectedTicket(null)}
    onStatusChange={onStatusChange}
    onAssignmentChange={onAssignmentChange}
    onPriorityChange={onPriorityChange}
    onAddComment={onAddComment}
    backLabel="Back to My Tickets"
  />
)

}

  return (
    <div className="all-tickets-page">
      <div className="tickets-heading">
        <div>
          <span className="breadcrumb">Workspace / My Tickets</span>
          <h1>My Tickets</h1>
          <p>{user.role === 'Employee' ? 'View requests you have submitted.' : 'View tickets assigned to you.'}</p>
        </div>

        <span className="ticket-count">
          {myTickets.length} tickets
        </span>
      </div>

      <section className="tickets-panel">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Subject</th>
                <th>Requester</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {myTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
  <button
    className="ticket-link"
    onClick={() => setSelectedTicket(ticket)}
  >
    {ticket.ticketNumber}
  </button>
</td>
                  <td className="subject">{ticket.subject}</td>
                  <td>{ticket.requester}</td>
                  <td>{ticket.priority}</td>
                  <td>{ticket.status}</td>
                </tr>
              ))}

              {myTickets.length === 0 && (
                <tr>
                  <td colSpan="5" className="empty-tickets">
                    {user.role === 'Employee' ? 'You have not submitted any tickets yet.' : 'No tickets are assigned to you.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default MyTickets
