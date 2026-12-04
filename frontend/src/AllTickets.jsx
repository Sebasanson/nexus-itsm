
import TicketDetails from './TicketDetails'
import { useState } from 'react'
import './AllTickets.css'

function AllTickets({
  tickets,
  user,
  onStatusChange,
  onAssignmentChange,
  onPriorityChange,
   onAddComment,
   onDeleteTicket,
}) {
  const [selectedTicket, setSelectedTicket] = useState(null)
  const isAdministrator = user.role === 'Administrator'
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch = [
      ticket.ticketNumber,
      ticket.subject,
      ticket.requester,
      ticket.assignedTo,
      ticket.category,
    ].some((value) =>
      String(value ?? '').toLowerCase().includes(search.toLowerCase())
    )

    const matchesStatus =
      statusFilter === 'All' || ticket.status === statusFilter

    const matchesPriority =
      priorityFilter === 'All' || ticket.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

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
    />
  )
}




  return (
    <div className="all-tickets-page">
      <div className="tickets-heading">
        <div>
          <span className="breadcrumb">Workspace / All Tickets</span>
          <h1>All Tickets</h1>
          <p>Manage and monitor all IT support requests.</p>
        </div>

        <span className="ticket-count">
          {filteredTickets.length} tickets
        </span>
      </div>

      <section className="tickets-panel">
        <div className="ticket-filters">
          <input
            type="search"
            placeholder="Search tickets, subjects, requesters..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Subject</th>
                <th>Requester</th>
                <th>Assigned Technician</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                {isAdministrator && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {filteredTickets.map((ticket) => (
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
                  <td>{ticket.assignedTo || 'Unassigned'}</td>
                  <td>{ticket.category}</td>

                  <td>
                    <span className={`priority ${ticket.priority.toLowerCase()}`}>
                      {ticket.priority}
                    </span>
                  </td>

                    <td>
                      <select
                        className="ticket-status-select"
                        value={ticket.status}
                        onChange={(e) => onStatusChange(ticket.id, e.target.value)}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>

                    {isAdministrator && <td>
                      <button className="delete-ticket-button" onClick={() => onDeleteTicket(ticket.id)}>
                        Delete
                      </button>
                    </td>}


                </tr>
              ))}

              {filteredTickets.length === 0 && (
                <tr>
                  <td colSpan={isAdministrator ? 8 : 7} className="empty-tickets">
                    No tickets found. Try changing your search or filters.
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

export default AllTickets
