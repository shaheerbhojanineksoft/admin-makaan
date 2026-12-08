import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  Clapperboard,
  Headphones,
  Home,
  Inbox,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react'

import AnalyticsPanel from '../components/AnalyticsPanel'
import Badge from '../components/ui/Badge'
import PageHeader from '../components/ui/PageHeader'
import { adminApi } from '../utils/api'
import { displayOrDash, useAdminSession } from '../utils/session'

const CARDS = [
  { key: 'agencies', label: 'Agencies', to: '/agencies', icon: Building2 },
  {
    key: 'agencyQueries',
    label: 'Agency queries',
    to: '/agency-queries',
    icon: Headphones,
  },
  {
    key: 'userQueries',
    label: 'User queries',
    to: '/user-queries',
    icon: Inbox,
  },
  { key: 'reels', label: 'Reels', to: '/reels', icon: Clapperboard },
  {
    key: 'recommendations',
    label: 'Recommendations',
    to: '/recommendations',
    icon: Sparkles,
  },
  { key: 'listings', label: 'Listings', to: '/listings', icon: Home },
  { key: 'users', label: 'Users', to: '/users', icon: Users },
  { key: 'lawyers', label: 'Lawyers', to: '/lawyers', icon: Scale },
]

function AlertCard({ title, href, counts, badgeLabel, badgeVariant, loading }) {
  const needsAttention = counts.pending + counts.inReview

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-amber-100 bg-gradient-to-r from-amber-50 to-white px-4 py-4 sm:px-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 ring-1 ring-amber-200">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {loading
              ? 'Loading query counts…'
              : needsAttention > 0
                ? `${needsAttention} ${needsAttention === 1 ? 'query needs' : 'queries need'} attention.`
                : 'No pending or in-review queries right now.'}
          </p>
        </div>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <Link
          to={href}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3.5 transition hover:border-brand/20 hover:bg-brand-soft/40 sm:px-4"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge variant={badgeVariant}>{badgeLabel}</Badge>
            <Badge variant="amber">
              Pending · {loading ? '…' : counts.pending}
            </Badge>
            <Badge variant="green">
              In review · {loading ? '…' : counts.inReview}
            </Badge>
            <Badge variant="slate">Total · {loading ? '…' : counts.total}</Badge>
          </div>
          <span className="text-xs font-bold text-brand">Review →</span>
        </Link>
      </div>
    </section>
  )
}

export default function Dashboard() {
  const session = useAdminSession()
  const fullName = displayOrDash(session.name || session.admin?.name)
  const email = displayOrDash(session.email || session.admin?.email)

  const [counts, setCounts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await adminApi('/dashboard/counts', { auth: true })
        if (!cancelled) setCounts(data || null)
      } catch (err) {
        if (!cancelled) {
          setCounts(null)
          setError(err?.message || 'Could not load dashboard counts.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const agencyCounts = {
    pending: Number(counts?.agencyQueryPending) || 0,
    inReview: Number(counts?.agencyQueryInReview) || 0,
    total: Number(counts?.agencyQueryTotal ?? counts?.agencyQueries) || 0,
  }
  const userCounts = {
    pending: Number(counts?.userQueryPending) || 0,
    inReview: Number(counts?.userQueryInReview) || 0,
    total: Number(counts?.userQueryTotal ?? counts?.userQueries) || 0,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Admin dashboard"
        description={`${fullName} · ${email}`}
      />

      {error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CARDS.map(({ key, label, to, icon: Icon }) => {
          const count = loading ? '…' : Number(counts?.[key] ?? 0)
          return (
            <Link
              key={key}
              to={to}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/20 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">{label}</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">{count}</p>
                </div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      <AnalyticsPanel />

      <div className="grid gap-4 lg:grid-cols-2">
        <AlertCard
          title="Agency queries you haven't seen yet"
          href="/agency-queries"
          counts={agencyCounts}
          loading={loading}
          badgeLabel="Agency"
          badgeVariant="slate"
        />
        <AlertCard
          title="User queries you haven't seen yet"
          href="/user-queries"
          counts={userCounts}
          loading={loading}
          badgeLabel="User"
          badgeVariant="green"
        />
      </div>
    </div>
  )
}
