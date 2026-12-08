import { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'

import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import PageHeader from '../components/ui/PageHeader'
import { QUERY_STATUSES } from '../utils/adminStore'
import { adminApi } from '../utils/api'
import { formatDateTime } from '../utils/format'

const STATUS_VARIANT = {
  pending: 'amber',
  in_review: 'green',
  responded: 'solid',
}

function DetailItem({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">{label}</p>
      <p className="mt-1 text-sm font-semibold whitespace-pre-wrap text-slate-800">
        {value == null || value === '' ? '—' : value}
      </p>
    </div>
  )
}

function ContactUsQueryView({ request }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={STATUS_VARIANT[request.status] || 'green'}>
          {QUERY_STATUSES[request.status] || request.status}
        </Badge>
        <span className="text-xs font-semibold text-slate-500">
          Submitted {formatDateTime(request.createdAt || request.createdOn)}
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <DetailItem label="Full Name" value={request.name} />
        <DetailItem label="Email Address" value={request.email} />
        <DetailItem
          label="Phone Number"
          value={request.phone?.trim() ? request.phone : '—'}
        />
        <DetailItem label="Reason for Contact" value={request.reason} />
        <div className="sm:col-span-2">
          <DetailItem label="Message" value={request.message} />
        </div>
      </div>
    </div>
  )
}

function upsertRow(list, next) {
  if (!next?._id) return list
  const exists = list.some((item) => item._id === next._id)
  if (!exists) return [next, ...list]
  return list.map((item) => (item._id === next._id ? next : item))
}

export default function UserQueries() {
  const [selected, setSelected] = useState(null)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openingId, setOpeningId] = useState('')
  const [responding, setResponding] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await adminApi('/support/user-requests?status=all', {
          auth: true,
        })
        if (!cancelled) setRows(Array.isArray(data) ? data : [])
      } catch (err) {
        if (!cancelled) {
          setRows([])
          setError(err?.message || 'Could not load user queries.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function openView(row) {
    if (!row?._id || openingId) return
    setOpeningId(row._id)
    setActionError('')
    try {
      const updated = await adminApi(
        `/support/user-requests/${row._id}/in-review`,
        {
          method: 'PATCH',
          auth: true,
        },
      )
      const next = updated || { ...row, status: 'in_review' }
      setRows((list) => upsertRow(list, next))
      setSelected(next)
    } catch (err) {
      setActionError(err?.message || 'Could not open this request.')
    } finally {
      setOpeningId('')
    }
  }

  async function markResponded() {
    if (!selected?._id || responding) return
    if (selected.status === 'responded') return

    setResponding(true)
    setActionError('')
    try {
      const updated = await adminApi(
        `/support/user-requests/${selected._id}/responded`,
        {
          method: 'PATCH',
          auth: true,
        },
      )
      const next = updated || { ...selected, status: 'responded' }
      setRows((list) => upsertRow(list, next))
      setSelected(next)
    } catch (err) {
      setActionError(err?.message || 'Could not mark as responded.')
    } finally {
      setResponding(false)
    }
  }

  const alreadyResponded = selected?.status === 'responded'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support"
        title="User queries"
        description="Messages users send to admin from Contact Us."
      />

      {error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null}
      {actionError && !selected ? (
        <p className="text-sm font-semibold text-rose-600">{actionError}</p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-brand-soft/60 text-sm font-extrabold tracking-wide text-brand uppercase">
              <tr>
                <th className="px-4 py-3.5">Full name</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">Reason</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm font-semibold text-slate-500">
                    Loading user queries…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm font-semibold text-slate-500">
                    No user queries found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id || row.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-bold text-slate-900">{row.name}</td>
                    <td className="px-4 py-3 text-slate-600">{row.email || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {row.phone || '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {row.reason || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_VARIANT[row.status] || 'green'}>
                        {QUERY_STATUSES[row.status] || row.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={openingId === row._id}
                        onClick={() => openView(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-brand hover:bg-brand-soft disabled:opacity-60"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {openingId === row._id ? 'Opening…' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected ? (
        <Modal
          wide
          eyebrow="Send Us a Message"
          title={selected.name || 'User message'}
          onClose={() => {
            setSelected(null)
            setActionError('')
          }}
        >
          <div className="space-y-5">
            <ContactUsQueryView request={selected} />

            <div className="space-y-3 border-t border-slate-100 pt-4">
              {actionError ? (
                <p className="text-sm font-semibold text-rose-600">{actionError}</p>
              ) : null}

              {alreadyResponded ? (
                <p className="text-sm font-semibold text-slate-600">
                  This query is already marked as responded.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={responding}
                  onClick={markResponded}
                  className="inline-flex items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-dark disabled:opacity-60"
                >
                  {responding ? 'Updating…' : 'Mark as responded'}
                </button>
              )}
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
