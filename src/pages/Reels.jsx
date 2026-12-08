import { useEffect, useState } from 'react'
import { Ban, CheckCircle2, Eye, Trash2 } from 'lucide-react'

import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'
import PageHeader from '../components/ui/PageHeader'
import { adminApi } from '../utils/api'
import { formatDateTime } from '../utils/format'

function normalizeReel(item) {
  if (!item) return null
  const id = item._id || item.id
  if (!id) return null
  const status = item.status !== false && item.disabled !== true
  const thumbnail = item.thumbnail || item.cover || item.poster || ''
  return {
    ...item,
    id,
    status,
    disabled: !status,
    thumbnail,
    cover: thumbnail,
  }
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-800">{value || '—'}</p>
    </div>
  )
}

function ReelDetail({ reel, loadingVideo }) {
  const cover = reel.thumbnail || reel.cover || ''

  return (
    <div className="space-y-5">
      {loadingVideo ? (
        <div className="grid aspect-video place-items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-sm font-semibold text-slate-500">
          Loading video…
        </div>
      ) : reel.video ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
          <video
            key={reel.id}
            src={reel.video}
            poster={cover}
            controls
            playsInline
            className="mx-auto max-h-[420px] w-full object-contain"
          />
          {reel.durationSec ? (
            <p className="bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white">
              Duration: {Math.round(reel.durationSec)}s
            </p>
          ) : null}
        </div>
      ) : cover ? (
        <img
          src={cover}
          alt=""
          className="aspect-video w-full rounded-xl bg-brand-soft object-cover"
        />
      ) : (
        <div className="grid aspect-video place-items-center rounded-2xl bg-brand-soft text-sm font-bold text-brand">
          No media
        </div>
      )}

      {reel.caption ? (
        <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
          <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Caption</p>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-700">{reel.caption}</p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Detail label="Agency" value={reel.agencyName} />
        <Detail label="Purpose" value={reel.purpose} />
        <Detail label="City" value={reel.city} />
        <Detail label="Area" value={reel.area} />
        <Detail label="Project type" value={reel.projectType} />
        <Detail
          label="Duration"
          value={reel.durationSec ? `${Math.round(reel.durationSec)}s` : null}
        />
        <Detail label="Status" value={reel.disabled ? 'Disabled' : 'Active'} />
        <Detail label="Created" value={formatDateTime(reel.createdAt || reel.createdOn)} />
      </div>
    </div>
  )
}

export default function Reels() {
  const [selected, setSelected] = useState(null)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingView, setLoadingView] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await adminApi('/reels', { auth: true })
        if (!cancelled) {
          setRows((Array.isArray(data) ? data : []).map(normalizeReel).filter(Boolean))
        }
      } catch (err) {
        if (!cancelled) {
          setRows([])
          setError(err?.message || 'Could not load reels.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function onView(row) {
    if (!row?.id || busyId) return
    setSelected(row)
    setLoadingView(true)
    setError('')
    try {
      const data = await adminApi(`/reels/${row.id}`, { auth: true })
      const full = normalizeReel(data)
      setSelected(full)
      setRows((list) =>
        list.map((item) =>
          item.id === full.id
            ? { ...item, ...full, video: undefined }
            : item,
        ),
      )
    } catch (err) {
      setError(err?.message || 'Could not load reel details.')
    } finally {
      setLoadingView(false)
    }
  }

  async function onDelete(id) {
    if (!id || busyId) return
    setBusyId(id)
    setError('')
    try {
      await adminApi(`/reels/${id}`, {
        method: 'DELETE',
        auth: true,
      })
      setRows((list) => list.filter((item) => item.id !== id))
      if (selected?.id === id) setSelected(null)
    } catch (err) {
      setError(err?.message || 'Could not delete reel.')
    } finally {
      setBusyId('')
    }
  }

  async function onToggle(row) {
    if (!row?.id || busyId) return
    const nextStatus = Boolean(row.disabled)
    setBusyId(row.id)
    setError('')
    try {
      const updated = await adminApi(`/reels/${row.id}/status`, {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ status: nextStatus }),
      })
      const next = normalizeReel(updated)
      setRows((list) => list.map((item) => (item.id === row.id ? { ...item, ...next } : item)))
      if (selected?.id === row.id) {
        setSelected((prev) => ({ ...prev, ...next, video: prev?.video }))
      }
    } catch (err) {
      setError(err?.message || 'Could not update reel status.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Reels"
        description="Agency reels — review details, play video, enable/disable, or delete."
      />

      {error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-brand-soft/60 text-sm font-extrabold tracking-wide text-brand uppercase">
              <tr>
                <th className="px-4 py-3.5">Reel</th>
                <th className="px-4 py-3.5">Agency</th>
                <th className="px-4 py-3.5">City</th>
                <th className="px-4 py-3.5">Area</th>
                <th className="px-4 py-3.5">Purpose</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Duration</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    Loading reels…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    No reels found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const busy = busyId === row.id
                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/80 ${row.disabled ? 'opacity-75' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {row.cover ? (
                            <img
                              src={row.cover}
                              alt=""
                              className="h-14 w-10 rounded-lg bg-brand-soft object-cover"
                            />
                          ) : (
                            <div className="grid h-14 w-10 place-items-center rounded-lg bg-brand-soft text-[10px] font-bold text-brand">
                              N/A
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{row.title}</p>
                            {row.caption ? (
                              <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-500">
                                {row.caption}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.agencyName}</td>
                      <td className="px-4 py-3 text-slate-600">{row.city || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.area || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.purpose || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.projectType || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {row.durationSec ? `${Math.round(row.durationSec)}s` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={row.disabled ? 'slate' : 'green'}>
                          {row.disabled ? 'Disabled' : 'Active'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onView(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-brand hover:bg-brand-soft disabled:opacity-60"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onToggle(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            {row.disabled ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
                            ) : (
                              <Ban className="h-3.5 w-3.5" />
                            )}
                            {busy ? '…' : row.disabled ? 'Enable' : 'Disable'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onDelete(row.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {busy ? '…' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected ? (
        <Modal eyebrow="Reel" title={selected.title} onClose={() => setSelected(null)} wide>
          <ReelDetail reel={selected} loadingVideo={loadingView} />
          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={busyId === selected.id}
              onClick={() => onToggle(selected)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {selected.disabled ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
              ) : (
                <Ban className="h-3.5 w-3.5" />
              )}
              {busyId === selected.id ? '…' : selected.disabled ? 'Enable' : 'Disable'}
            </button>
            <button
              type="button"
              disabled={busyId === selected.id}
              onClick={() => onDelete(selected.id)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {busyId === selected.id ? '…' : 'Delete'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
