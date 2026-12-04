
import { useEffect, useState } from 'react'
import { apiFetch } from './api'
import './Assets.css'

function formatAsset(asset) {
  return {
    ...asset,
    tag: asset.assetTag,
    assignedTo: asset.assignedTo || 'Unassigned',
    history: (asset.history || []).map((entry) => ({
      ...entry,
      timestamp: new Date(entry.createdAt).toLocaleString(),
    })),
  }
}

function Assets({ user }) {
  const isAdministrator = user.role === 'Administrator'
  const [assets, setAssets] = useState([])
  const [assetsLoading, setAssetsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  useEffect(() => {
    let stillMounted = true
    async function fetchAssets() {
      try {
        const response = await apiFetch('/assets')
        if (!response.ok) throw new Error('Could not load assets. Please try again.')
        const data = await response.json()
        if (stillMounted) setAssets(data.map(formatAsset))
      } catch (error) {
        if (stillMounted) setLoadError(error.message || 'Could not load assets. Please try again.')
      } finally {
        if (stillMounted) setAssetsLoading(false)
      }
    }

    fetchAssets()
    return () => { stillMounted = false }
  }, [])
  const [editingAsset, setEditingAsset] = useState(null)
  const [viewingAssetId, setViewingAssetId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
const [typeFilter, setTypeFilter] = useState('All')
const [statusFilter, setStatusFilter] = useState('All')
const filteredAssets = assets.filter((asset) => {
  const search = searchTerm.toLowerCase()

  const matchesSearch =
    asset.tag.toLowerCase().includes(search) ||
    asset.name.toLowerCase().includes(search) ||
    asset.type.toLowerCase().includes(search) ||
    asset.assignedTo.toLowerCase().includes(search)

  const matchesType =
    typeFilter === 'All' || asset.type === typeFilter

  const matchesStatus =
    statusFilter === 'All' || asset.status === statusFilter

  return matchesSearch && matchesType && matchesStatus
})

const viewingAsset = assets.find(
  (asset) => asset.id === viewingAssetId
)

async function handleCreateAsset(event) {
  event.preventDefault()

  const formData = new FormData(event.target)

  const tag = formData.get('tag').trim().toUpperCase()
  const name = formData.get('name').trim()
  const type = formData.get('type')
  const assignedTo = formData.get('assignedTo')

  const tagAlreadyExists = assets.some(
    (asset) => asset.tag.toUpperCase() === tag
  )

  if (tagAlreadyExists) {
    alert('An asset with this tag already exists.')
    return
  }

  const newAsset = {
    assetTag: tag,
    name,
    type,
    assignedTo: assignedTo === 'Unassigned' ? null : assignedTo,
    status: assignedTo === 'Unassigned' ? 'Available' : 'In Use',
  }

  try {
    const response = await apiFetch('/assets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newAsset),
    })

    if (!response.ok) {
      throw new Error('Failed to create asset')
    }

    const data = await response.json()

    const formattedAsset = formatAsset(data)

    setAssets((currentAssets) => [
      ...currentAssets,
      formattedAsset,
    ])

    setIsFormOpen(false)
    event.target.reset()
  } catch (error) {
    console.error('Error creating asset:', error)
    alert('Unable to create asset. Please try again.')
  }
}





async function handleEditAsset(event) {
  event.preventDefault()

  const formData = new FormData(event.target)

  const selectedStatus = formData.get('status')
  const selectedEmployee = formData.get('assignedTo')

  const newAssignedTo =
    selectedStatus === 'In Use' && selectedEmployee !== 'Unassigned'
      ? selectedEmployee
      : 'Unassigned'

  const newStatus =
    selectedStatus === 'In Use' && selectedEmployee === 'Unassigned'
      ? 'Available'
      : selectedStatus

  const updatedAsset = {
    assetTag: editingAsset.tag,
    name: isAdministrator ? formData.get('name').trim() : editingAsset.name,
    type: isAdministrator ? formData.get('type') : editingAsset.type,
    assignedTo: newAssignedTo === 'Unassigned' ? null : newAssignedTo,
    status: newStatus,
  }

  try {
    const response = await apiFetch(
      `/assets/${editingAsset.id}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedAsset),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to update asset')
    }

    const data = await response.json()

    const formattedAsset = formatAsset(data)

    setAssets((currentAssets) =>
      currentAssets.map((asset) =>
        asset.id === editingAsset.id ? formattedAsset : asset
      )
    )

    setEditingAsset(null)
  } catch (error) {
    console.error('Error updating asset:', error)
    alert('Unable to update asset. Please try again.')
  }
}





async function handleAssignAsset(assetId, employeeName) {
  const assetToUpdate = assets.find((asset) => asset.id === assetId)

  if (!assetToUpdate) return

  const updatedAsset = {
    assetTag: assetToUpdate.tag,
    name: assetToUpdate.name,
    type: assetToUpdate.type,
    assignedTo: employeeName,
    status: 'In Use',
  }

  try {
    const response = await apiFetch(
      `/assets/${assetId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedAsset),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to assign asset')
    }

    const data = await response.json()

    const formattedAsset = formatAsset(data)

    setAssets((currentAssets) =>
      currentAssets.map((asset) =>
        asset.id === assetId ? formattedAsset : asset
      )
    )
  } catch (error) {
    console.error('Error assigning asset:', error)
    alert('Unable to assign asset. Please try again.')
  }
}



async function handleReturnAsset(assetId) {
  const assetToUpdate = assets.find((asset) => asset.id === assetId)

  if (!assetToUpdate) return

  const updatedAsset = {
    assetTag: assetToUpdate.tag,
    name: assetToUpdate.name,
    type: assetToUpdate.type,
    assignedTo: null,
    status: 'Available',
  }

  try {
    const response = await apiFetch(
      `/assets/${assetId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedAsset),
      }
    )

    if (!response.ok) {
      throw new Error('Failed to return asset')
    }

    const data = await response.json()

    const formattedAsset = formatAsset(data)

    setAssets((currentAssets) =>
      currentAssets.map((asset) =>
        asset.id === assetId ? formattedAsset : asset
      )
    )
  } catch (error) {
    console.error('Error returning asset:', error)
    alert('Unable to return asset. Please try again.')
  }
}



async function handleDeleteAsset(assetId) {
  const assetToDelete = assets.find((asset) => asset.id === assetId)

  if (!assetToDelete) return

  const confirmed = window.confirm(
    `Are you sure you want to delete ${assetToDelete.tag} - ${assetToDelete.name}?`
  )

  if (!confirmed) return

  try {
    const response = await apiFetch(
      `/assets/${assetId}`,
      {
        method: 'DELETE',
      }
    )

    if (!response.ok) {
      throw new Error('Failed to delete asset')
    }

    setAssets((currentAssets) =>
      currentAssets.filter((asset) => asset.id !== assetId)
    )
  } catch (error) {
    console.error('Error deleting asset:', error)
    alert('Unable to delete asset. Please try again.')
  }
}



  return (
    <div className="assets-page">
      <div className="assets-header">
        <div>
          <h1>Assets & Equipment</h1>
          <p>Track company equipment and assigned devices.</p>
        </div>

{isAdministrator && <button
  className="primary-button"
  type="button"
  onClick={() => setIsFormOpen(true)}
>
  + Add Asset
</button>}
      </div>

      {isFormOpen && (
        <div className="asset-form-card">
          <h2>Add New Asset</h2>
          <p>Enter the equipment information below.</p>

          <form onSubmit={handleCreateAsset}>
            <div className="asset-form-grid">
              <div className="asset-form-field">
                <label>Asset Tag</label>
                <input
                  name="tag"
                  type="text"
                  placeholder="e.g. AST-1006"
                  required
                />
              </div>

              <div className="asset-form-field">
                <label>Equipment Name</label>
                <input
                  name="name"
                  type="text"
                  placeholder="e.g. Dell Latitude 5550"
                  required
                />
              </div>

              <div className="asset-form-field">
                <label>Asset Type</label>
                <select name="type" required>
                  <option value="Laptop">Laptop</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Monitor">Monitor</option>
                  <option value="Printer">Printer</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="asset-form-field">
                <label>Assign To</label>
                <select name="assignedTo" required>
                  <option value="Unassigned">Unassigned</option>
                  <option value="Sebastian Garcia">Sebastian Garcia</option>
                  <option value="Alex Morgan">Alex Morgan</option>
                  <option value="Jessica Lee">Jessica Lee</option>
                  <option value="Daniel Carter">Daniel Carter</option>
                  <option value="James Wilson">James Wilson</option>
                  <option value="Sarah Johnson">Sarah Johnson</option>
                </select>
              </div>
            </div>

            <div className="asset-form-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setIsFormOpen(false)}
              >
                Cancel
              </button>

              <button className="primary-button" type="submit">
                Save Asset
              </button>
            </div>
          </form>
        </div>
      )}


      {editingAsset && (
        <div className="asset-form-card">
          <h2>Edit Asset</h2>
          <p>{isAdministrator ? 'Update the equipment information below.' : 'Update assignment and status below.'}</p>

          <form onSubmit={handleEditAsset}>
            <div className="asset-form-grid">
              <div className="asset-form-field">
                <label>Asset Tag</label>
                <input
                  type="text"
                  value={editingAsset.tag}
                  disabled
                />
              </div>

              <div className="asset-form-field">
                <label>Equipment Name</label>
                <input
                  name="name"
                  type="text"
                  defaultValue={editingAsset.name}
                  disabled={!isAdministrator}
                  required
                />
              </div>

              <div className="asset-form-field">
                <label>Asset Type</label>
                <select name="type" defaultValue={editingAsset.type} disabled={!isAdministrator}>
                  <option value="Laptop">Laptop</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Monitor">Monitor</option>
                  <option value="Printer">Printer</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="asset-form-field">
                <label>Assign To</label>
                <select
                  name="assignedTo"
                  defaultValue={editingAsset.assignedTo}
                >
                  <option value="Unassigned">Unassigned</option>
                  <option value="Sebastian Garcia">Sebastian Garcia</option>
                  <option value="Alex Morgan">Alex Morgan</option>
                  <option value="Jessica Lee">Jessica Lee</option>
                  <option value="Daniel Carter">Daniel Carter</option>
                  <option value="James Wilson">James Wilson</option>
                  <option value="Sarah Johnson">Sarah Johnson</option>
                </select>
              </div>

              <div className="asset-form-field">
                <label>Status</label>
                <select name="status" defaultValue={editingAsset.status}>
                  <option value="In Use">In Use</option>
                  <option value="Available">Available</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>
            </div>

            <div className="asset-form-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setEditingAsset(null)}
              >
                Cancel
              </button>

              <button className="primary-button" type="submit">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingAsset && (
        <div className="asset-form-card asset-history-card">
          <div className="asset-history-header">
            <div>
              <h2>Activity History</h2>
              <p>{viewingAsset.tag} · {viewingAsset.name}</p>
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={() => setViewingAssetId(null)}
            >
              Close
            </button>
          </div>

          {(viewingAsset.history || []).length === 0 ? (
            <p>No activity has been recorded for this asset yet.</p>
          ) : (
            <div className="asset-history-list">
              {viewingAsset.history.slice().reverse().map((entry) => (
                <div
  className={`asset-history-item ${entry.action.toLowerCase()}`}
  key={entry.id}
>
                  <strong>{entry.action}</strong>
                  <p>{entry.details}</p>
                  <small>
                    {entry.performedBy} · {entry.timestamp}
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      )}



      <div className="assets-stats">
        <div className="asset-stat-card">
          <span>Total Assets</span>
          <strong>{assets.length}</strong>
        </div>

        <div className="asset-stat-card">
          <span>In Use</span>
          <strong>
            {assets.filter((asset) => asset.status === 'In Use').length}
          </strong>
        </div>

        <div className="asset-stat-card">
          <span>Available</span>
          <strong>
            {assets.filter((asset) => asset.status === 'Available').length}
          </strong>
        </div>

        <div className="asset-stat-card">
          <span>Maintenance</span>
          <strong>
            {assets.filter((asset) => asset.status === 'Maintenance').length}
          </strong>
        </div>
      </div>

      <div className="assets-table-card">
        <h2>Asset Directory</h2>
        {loadError && <p className="assets-load-error" role="alert">{loadError}</p>}

        <div className="asset-toolbar">
  <input
    type="text"
    className="asset-search"
    placeholder="Search by tag, equipment, or employee..."
    value={searchTerm}
    onChange={(event) => setSearchTerm(event.target.value)}
  />

  <select
    className="asset-filter"
    value={typeFilter}
    onChange={(event) => setTypeFilter(event.target.value)}
  >
    <option value="All">All Types</option>
    <option value="Laptop">Laptop</option>
    <option value="Desktop">Desktop</option>
    <option value="Monitor">Monitor</option>
    <option value="Printer">Printer</option>
    <option value="Other">Other</option>
  </select>

  <select
    className="asset-filter"
    value={statusFilter}
    onChange={(event) => setStatusFilter(event.target.value)}
  >
    <option value="All">All Statuses</option>
    <option value="In Use">In Use</option>
    <option value="Available">Available</option>
    <option value="Maintenance">Maintenance</option>
    <option value="Retired">Retired</option>
  </select>
</div>

        <table className="assets-table">
          <thead>
            <tr>
              <th>Asset Tag</th>
              <th>Equipment</th>
              <th>Type</th>
              <th>Assigned To</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredAssets.map((asset) => (
              <tr key={asset.id}>
                <td>{asset.tag}</td>
                <td>{asset.name}</td>
                <td>{asset.type}</td>
                <td>{asset.assignedTo}</td>
                <td>
                  <span className={`asset-status ${asset.status.toLowerCase().replace(' ', '-')}`}>
                    {asset.status}
                  </span>
                </td>
<td>
  {asset.status === 'Available' && (
    <select
      className="asset-filter"
      defaultValue=""
      onChange={(event) => {
        if (event.target.value) {
          handleAssignAsset(asset.id, event.target.value)
        }
      }}
    >
      <option value="" disabled>Assign to...</option>
      <option value="Sebastian Garcia">Sebastian Garcia</option>
      <option value="Alex Morgan">Alex Morgan</option>
      <option value="Jessica Lee">Jessica Lee</option>
      <option value="Daniel Carter">Daniel Carter</option>
      <option value="James Wilson">James Wilson</option>
      <option value="Sarah Johnson">Sarah Johnson</option>
    </select>
  )}

  {asset.status === 'In Use' && (
    <button
      className="secondary-button"
      type="button"
      onClick={() => handleReturnAsset(asset.id)}
    >
      Return
    </button>
  )}


  <button
onClick={() => {
  console.log('History clicked:', asset.id)
  setIsFormOpen(false)
  setEditingAsset(null)
  setViewingAssetId(asset.id)
}}
  >
    History
  </button>


  <button
    className="secondary-button"
    type="button"
    onClick={() => {
      setIsFormOpen(false)
      setEditingAsset(asset)
    }}
  >
    Edit
  </button>


  {isAdministrator && <button
    className="secondary-button"
    type="button"
    onClick={() => handleDeleteAsset(asset.id)}
  >
    Delete
  </button>}


</td>
              </tr>
            ))}
            {assetsLoading && <tr><td colSpan="6" className="assets-empty">Loading assets…</td></tr>}
            {!assetsLoading && filteredAssets.length === 0 && <tr><td colSpan="6" className="assets-empty">No assets match your search.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Assets
