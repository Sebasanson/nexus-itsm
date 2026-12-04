import { useEffect, useMemo, useState } from 'react'
import { createUser, getUsers, updateUser, updateUserStatus } from './api'
import './Users.css'

function Users({ currentUser }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let stillMounted = true
    getUsers()
      .then((data) => { if (stillMounted) setUsers(data) })
      .catch((requestError) => {
        if (stillMounted && requestError.status !== 401) {
          setError(requestError.message || 'Could not load users. Please try again.')
        }
      })
      .finally(() => { if (stillMounted) setLoading(false) })

    return () => { stillMounted = false }
  }, [])

  const filteredUsers = useMemo(() => users.filter((user) => {
    const query = searchTerm.toLowerCase()
    const matchesSearch = user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
    const matchesRole = roleFilter === 'All' || user.role === roleFilter
    const matchesStatus = statusFilter === 'All' || user.status === statusFilter
    return matchesSearch && matchesRole && matchesStatus
  }), [users, searchTerm, roleFilter, statusFilter])

  const activeAdministrators = users.filter((user) => user.role === 'Administrator' && user.status === 'Active').length

  function closeForm(form) {
    form?.reset()
    setEditingUser(null)
    setIsFormOpen(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const form = event.currentTarget
    const formData = new FormData(form)
    const data = {
      name: formData.get('name').trim(),
      email: formData.get('email').trim().toLowerCase(),
      role: formData.get('role'),
      department: formData.get('department').trim(),
    }

    try {
      if (editingUser) {
        const updated = await updateUser(editingUser.id, data)
        setUsers((current) => current.map((user) => user.id === updated.id ? updated : user))
        setNotice('User details updated.')
      } else {
        const created = await createUser({ ...data, password: formData.get('password') })
        setUsers((current) => [...current, created])
        setNotice('User account created. Share the initial password securely.')
      }
      closeForm(form)
    } catch (requestError) {
      if (requestError.status !== 401) setError(requestError.message || 'Could not save the user. Please try again.')
    }
  }

  async function handleToggleUserStatus(user) {
    setError('')
    setNotice('')
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active'
    try {
      const updated = await updateUserStatus(user.id, nextStatus)
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item))
      setNotice(nextStatus === 'Active' ? 'User account reactivated.' : 'User account deactivated.')
    } catch (requestError) {
      if (requestError.status !== 401) setError(requestError.message || 'Could not update account status.')
    }
  }

  return (
    <div className="users-page">
      <div className="users-header">
        <div>
          <span className="breadcrumb">Management / Users</span>
          <h1>Users &amp; Technicians</h1>
          <p>Manage user accounts, roles, and departments.</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => { setError(''); setNotice(''); setEditingUser(null); setIsFormOpen(true) }}
        >
          + Add User
        </button>
      </div>

      {error && <div className="users-message users-message-error" role="alert">{error}</div>}
      {notice && <div className="users-message users-message-success" role="status">{notice}</div>}

      {isFormOpen && (
        <div className="users-table-card user-form-card">
          <h2>{editingUser ? 'Edit User' : 'Add New User'}</h2>
          <form className="user-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="user-name">Full Name</label>
              <input id="user-name" type="text" name="name" maxLength="120" defaultValue={editingUser?.name || ''} required />
            </div>
            <div className="form-group">
              <label htmlFor="user-email">Email Address</label>
              <input id="user-email" type="email" name="email" maxLength="254" autoComplete="off" defaultValue={editingUser?.email || ''} required />
            </div>
            <div className="form-group">
              <label htmlFor="user-role">Role</label>
              <select id="user-role" name="role" defaultValue={editingUser?.role || 'Employee'}>
                <option value="Employee">Employee</option>
                <option value="Technician">Technician</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="user-department">Department</label>
              <input id="user-department" type="text" name="department" maxLength="120" defaultValue={editingUser?.department || ''} required />
            </div>
            {!editingUser && <div className="form-group user-password-field">
              <label htmlFor="user-password">Initial Password</label>
              <input id="user-password" type="password" name="password" minLength="12" maxLength="72" autoComplete="new-password" required />
              <small>Use at least 12 characters. The password is sent only for account creation.</small>
            </div>}
            <div className="form-actions">
              <button type="button" className="secondary-button" onClick={(event) => closeForm(event.currentTarget.form)}>Cancel</button>
              <button type="submit" className="primary-button">{editingUser ? 'Save Changes' : 'Create User'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="users-stats">
        <div className="user-stat-card"><span>Total Users</span><strong>{loading ? '—' : users.length}</strong></div>
        <div className="user-stat-card"><span>Technicians</span><strong>{users.filter((user) => user.role === 'Technician').length}</strong></div>
        <div className="user-stat-card"><span>Administrators</span><strong>{users.filter((user) => user.role === 'Administrator').length}</strong></div>
      </div>

      <div className="users-table-card">
        <h2>User Directory</h2>
        <div className="user-toolbar">
          <input type="search" className="user-search" placeholder="Search by name or email..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          <select className="user-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="All">All Statuses</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
          <select className="user-filter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="All">All Roles</option><option value="Employee">Employee</option><option value="Technician">Technician</option><option value="Administrator">Administrator</option>
          </select>
        </div>

        <table className="users-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filteredUsers.map((user) => {
              const isOnlyActiveAdministrator = user.role === 'Administrator' && user.status === 'Active' && activeAdministrators <= 1
              const isCurrentUser = user.id === currentUser.id
              return (
                <tr key={user.id}>
                  <td>{user.name}{isCurrentUser && <small className="current-user-label">You</small>}</td>
                  <td>{user.email}</td><td>{user.role}</td><td>{user.department}</td>
                  <td><span className={`user-status ${user.status.toLowerCase()}`}>{user.status}</span></td>
                  <td className="user-actions">
                    <button type="button" className="secondary-button" disabled={user.status === 'Inactive'} onClick={() => { setError(''); setNotice(''); setEditingUser(user); setIsFormOpen(true) }}>Edit</button>
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={isOnlyActiveAdministrator}
                      title={isOnlyActiveAdministrator ? 'The only active Administrator cannot be deactivated.' : undefined}
                      onClick={() => handleToggleUserStatus(user)}
                    >
                      {user.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              )
            })}
            {loading && <tr><td colSpan="6" className="empty-users">Loading user accounts…</td></tr>}
            {!loading && filteredUsers.length === 0 && <tr><td colSpan="6" className="empty-users">No users found. Try adjusting your search or filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Users
