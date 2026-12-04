import { useEffect, useState } from 'react'
import AllTickets from './AllTickets'
import {
  createTicket,
  createTicketComment,
  deleteTicket,
  getCurrentUser,
  getTickets,
  login as loginRequest,
  logout as logoutRequest,
  updateTicket,
} from './api'
import './App.css'
import TicketForm from './TicketForm'
import MyTickets from './MyTickets'
import Users from './Users'
import Assets from './Assets'
import Login from './Login'

const SESSION_EXPIRED_EVENT = 'nexus:session-expired'

function toTicketView(ticket) {
  return {
    ...ticket,
    displayId: ticket.ticketNumber,
    subject: ticket.title,
    comments: (ticket.comments || []).map((comment) => ({
      ...comment,
      text: comment.message,
    })),
  }
}

function defaultPageForRole(role) {
  return role === 'Employee' ? 'My Tickets' : 'Overview'
}

function App() {
  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loginNotice, setLoginNotice] = useState('')
  const [tickets, setTickets] = useState([])
  const [ticketsLoadedForUserId, setTicketsLoadedForUserId] = useState(null)
  const ticketsLoading = Boolean(authUser && ticketsLoadedForUserId !== authUser.id)
  const [pageError, setPageError] = useState('')
  const [formError, setFormError] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [activePage, setActivePage] = useState('Overview')

  useEffect(() => {
    let stillMounted = true

    getCurrentUser()
      .then((user) => {
        if (!stillMounted) return
        setAuthUser(user)
        setActivePage(defaultPageForRole(user.role))
      })
      .catch((error) => {
        if (!stillMounted) return
        if (error.status === 401) {
          setLoginNotice('Your session is not active. Please sign in to continue.')
        } else {
          setLoginNotice('We could not restore your session. Sign in to continue.')
        }
      })
      .finally(() => {
        if (stillMounted) setAuthLoading(false)
      })

    return () => {
      stillMounted = false
    }
  }, [])

  useEffect(() => {
    function handleSessionExpired() {
      setAuthUser(null)
      setTickets([])
      setIsFormOpen(false)
      setActivePage('Overview')
      setLoginError('')
      setLoginNotice('Your session has expired. Please sign in again.')
      setPageError('')
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
  }, [])

  useEffect(() => {
    if (!authUser) return undefined

    let stillMounted = true

    getTickets()
      .then((data) => {
        if (stillMounted) setTickets(data.map(toTicketView))
      })
      .catch((error) => {
        if (stillMounted && error.status !== 401) {
          setPageError(error.message || 'Could not load tickets. Please try again.')
        }
      })
      .finally(() => {
        if (stillMounted) setTicketsLoadedForUserId(authUser.id)
      })

    return () => {
      stillMounted = false
    }
  }, [authUser])

  async function handleLogin(email, password) {
    setLoginError('')
    setLoginNotice('')
    setPageError('')
    setLoginLoading(true)

    try {
      const user = await loginRequest(email, password)
      setAuthUser(user)
      setActivePage(defaultPageForRole(user.role))
      setTickets([])
      setTicketsLoadedForUserId(null)
    } catch (error) {
      setLoginError(error.status === 401
        ? 'Invalid email or password. Check your details and try again.'
        : error.message || 'Sign in could not be completed. Please try again.')
    } finally {
      setLoginLoading(false)
    }
  }

  async function handleLogout() {
    try {
      await logoutRequest()
      setLoginNotice('You have been signed out.')
    } catch {
      setLoginNotice('You have been signed out of this page, but the server could not confirm session closure.')
    } finally {
      setAuthUser(null)
      setTickets([])
      setTicketsLoadedForUserId(null)
      setIsFormOpen(false)
      setActivePage('Overview')
      setLoginError('')
    }
  }

  function openTicketForm() {
    setFormError('')
    setIsFormOpen(true)
  }

  async function handleCreateTicket(ticketData) {
    setFormError('')
    try {
      const payload = {
        title: ticketData.subject,
        description: ticketData.description,
        category: ticketData.category,
      }

      if (authUser.role !== 'Employee') {
        payload.requester = ticketData.requester
        payload.priority = ticketData.priority
      }

      const savedTicket = await createTicket(payload)
      setTickets((currentTickets) => [toTicketView(savedTicket), ...currentTickets])
      setIsFormOpen(false)
    } catch (error) {
      setFormError(error.message || 'Could not create ticket. Please try again.')
    }
  }

  async function saveTicketUpdate(ticketId, changes) {
    setPageError('')
    try {
      const currentTicket = tickets.find((ticket) => ticket.id === ticketId)
      if (!currentTicket) return

      const updatedTicket = await updateTicket(ticketId, {
        ticketNumber: currentTicket.ticketNumber,
        title: currentTicket.title,
        description: currentTicket.description,
        category: currentTicket.category,
        priority: changes.priority ?? currentTicket.priority,
        status: changes.status ?? currentTicket.status,
        requester: currentTicket.requester,
        assignedTo: Object.prototype.hasOwnProperty.call(changes, 'assignedTo')
          ? changes.assignedTo
          : currentTicket.assignedTo,
      })

      setTickets((currentTickets) => currentTickets.map((ticket) => {
        if (ticket.id !== ticketId) return ticket

        const updatedTicketView = toTicketView(updatedTicket)
        return {
          ...updatedTicketView,
          comments: Array.isArray(updatedTicket.comments)
            ? updatedTicketView.comments
            : ticket.comments,
        }
      }))
    } catch (error) {
      if (error.status !== 401) setPageError(error.message || 'Could not update ticket. Please try again.')
    }
  }

  async function handleAddComment(ticketId, commentText) {
    setPageError('')
    try {
      const savedComment = await createTicketComment(ticketId, { message: commentText })
      setTickets((currentTickets) => currentTickets.map((ticket) => ticket.id === ticketId
        ? { ...ticket, comments: [...(ticket.comments || []), { ...savedComment, text: savedComment.message }] }
        : ticket,
      ))
    } catch (error) {
      if (error.status !== 401) setPageError(error.message || 'Could not save comment. Please try again.')
    }
  }

  async function handleDeleteTicket(ticketId) {
    const confirmed = window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')
    if (!confirmed) return

    try {
      await deleteTicket(ticketId)
      setTickets((currentTickets) => currentTickets.filter((ticket) => ticket.id !== ticketId))
    } catch (error) {
      if (error.status !== 401) setPageError(error.message || 'Could not delete ticket. Please try again.')
    }
  }

  if (authLoading) {
    return <div className="session-loading" role="status">Checking your session…</div>
  }

  if (!authUser) {
    return (
      <Login
        onLogin={handleLogin}
        loading={loginLoading}
        error={loginError}
        notice={loginNotice}
      />
    )
  }

  const isAdministrator = authUser.role === 'Administrator'
  const isTechnician = authUser.role === 'Technician'
  const isEmployee = authUser.role === 'Employee'
  const canManageTickets = isAdministrator || isTechnician
  const canManageAssets = isAdministrator || isTechnician
  const navItems = isEmployee
    ? [{ name: 'My Tickets', icon: '◷' }, { name: 'Create Ticket', icon: '+' }]
    : [
        { name: 'Overview', icon: '◧' },
        { name: 'All Tickets', icon: '▤' },
        { name: 'My Tickets', icon: '◷' },
        { name: 'Create Ticket', icon: '+' },
        ...(isAdministrator ? [{ name: 'Users', icon: '♙' }] : []),
        ...(canManageAssets ? [{ name: 'Assets', icon: '▧' }] : []),
      ]

  const totalTickets = tickets.length
  const openTickets = tickets.filter((ticket) => ticket.status === 'Open').length
  const inProgressTickets = tickets.filter((ticket) => ticket.status === 'In Progress').length
  const resolvedTickets = tickets.filter((ticket) => ticket.status === 'Resolved').length
  const initials = authUser.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <span>Nexus<span className="brand-light">ITSM</span></span>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item nav-button ${activePage === item.name ? 'active' : ''}`}
              onClick={() => item.name === 'Create Ticket' ? openTicketForm() : setActivePage(item.name)}
            >
              <span>{item.icon}</span>{item.name}
            </button>
          ))}
        </nav>

        <div className="profile">
          <div className="avatar">{initials}</div>
          <div className="profile-details">
            <strong>{authUser.name}</strong>
            <small>{authUser.role}</small>
          </div>
          <button className="logout-button" onClick={handleLogout} aria-label="Sign out" title="Sign out">
            ↪
          </button>
        </div>
      </aside>

      <main className="main">
        {pageError && <div className="page-error" role="alert">{pageError}</div>}

        {activePage === 'Overview' && !isEmployee && (
          <>
            <div className="dashboard-overview">
            <header className="topbar">
              <div>
                <span className="breadcrumb">Workspace / Overview</span>
                <h1>Dashboard</h1>
                <p>Welcome back, {authUser.name}. Here&apos;s what&apos;s happening today.</p>
              </div>
              <button className="primary-button" onClick={openTicketForm}>+ Create Ticket</button>
            </header>

            <section className="stats">
              <div className="stat-card"><span className="stat-label">Total Tickets</span><h2>{ticketsLoading ? '—' : totalTickets}</h2><span className="stat-note">All recorded requests</span></div>
              <div className="stat-card"><span className="stat-label">Open Tickets</span><h2>{ticketsLoading ? '—' : openTickets}</h2><span className="stat-note">Awaiting resolution</span></div>
              <div className="stat-card"><span className="stat-label">In Progress</span><h2>{ticketsLoading ? '—' : inProgressTickets}</h2><span className="stat-note">Currently being handled</span></div>
              <div className="stat-card"><span className="stat-label">Resolved</span><h2>{ticketsLoading ? '—' : resolvedTickets}</h2><span className="stat-note">Successfully completed</span></div>
            </section>

            <section className="ticket-section">
              <div className="section-header">
                <div><h2>Recent Tickets</h2><p>Monitor and manage recent support requests.</p></div>
                <button className="secondary-button" onClick={() => setActivePage('All Tickets')}>View all tickets →</button>
              </div>
              <div className="table-container">
                <table>
                  <thead><tr><th>Ticket</th><th>Subject</th><th>Requester</th><th>Category</th><th>Priority</th><th>Status</th></tr></thead>
                  <tbody>
                    {tickets.slice(0, 6).map((ticket) => (
                      <tr key={ticket.id}>
                        <td className="ticket-id">{ticket.displayId}</td><td className="subject">{ticket.subject}</td><td>{ticket.requester}</td><td>{ticket.category}</td>
                        <td><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td>
                        <td><span className={`status ${ticket.status.toLowerCase().replace(' ', '-')}`}>{ticket.status}</span></td>
                      </tr>
                    ))}
                    {!ticketsLoading && tickets.length === 0 && <tr><td colSpan="6" className="empty-tickets">No tickets have been created yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
            </div>
          </>
        )}

        {activePage === 'All Tickets' && canManageTickets && (
          <AllTickets
            tickets={tickets}
            user={authUser}
            onStatusChange={(id, status) => saveTicketUpdate(id, { status })}
            onAssignmentChange={(id, assignedTo) => saveTicketUpdate(id, { assignedTo })}
            onPriorityChange={(id, priority) => saveTicketUpdate(id, { priority })}
            onAddComment={handleAddComment}
            onDeleteTicket={handleDeleteTicket}
          />
        )}

        {activePage === 'My Tickets' && (
          <MyTickets
            tickets={tickets}
            user={authUser}
            onStatusChange={(id, status) => saveTicketUpdate(id, { status })}
            onAssignmentChange={(id, assignedTo) => saveTicketUpdate(id, { assignedTo })}
            onPriorityChange={(id, priority) => saveTicketUpdate(id, { priority })}
            onAddComment={handleAddComment}
          />
        )}

        {activePage === 'Users' && isAdministrator && <Users currentUser={authUser} />}
        {activePage === 'Assets' && canManageAssets && <Assets user={authUser} />}
        {activePage === 'Reports' && isAdministrator && <section className="ticket-section"><h2>Reports</h2><p>Reports are not available yet.</p></section>}
        {activePage === 'Settings' && isAdministrator && <section className="ticket-section"><h2>Settings</h2><p>Settings are not available yet.</p></section>}
      </main>

      {isFormOpen && (
        <TicketForm
          role={authUser.role}
          error={formError}
          onCancel={() => { setIsFormOpen(false); setFormError('') }}
          onSubmit={handleCreateTicket}
        />
      )}
    </div>
  )
}

export default App
