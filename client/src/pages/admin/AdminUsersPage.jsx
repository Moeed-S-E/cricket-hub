import { useCallback, useEffect, useState } from 'react'
import { Search, X, ChevronLeft, ChevronRight, ShieldCheck, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/api'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import Card, { CardContent } from '../../components/ui/Card'

const ROLES = ['user', 'admin']

function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return deb
}

function RoleBadge({ role }) {
  return (
    <Badge variant={role === 'admin' ? 'sale' : 'outline'} className="capitalize">
      {role === 'admin'
        ? <ShieldCheck size={12} className="mr-1" aria-hidden="true" />
        : <UserRound size={12} className="mr-1" aria-hidden="true" />}
      {role}
    </Badge>
  )
}

const selectClass =
  'min-h-10 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 text-sm text-storefront-ink focus-visible:border-storefront-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-storefront-ink'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, pages: 1 })
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState({})

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [blockedFilter, setBlockedFilter] = useState('')
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebounce(search)

  const fetchUsers = useCallback(() => {
    setLoading(true)
    const params = { page, limit: 20 }
    if (debouncedSearch) params.search = debouncedSearch
    if (roleFilter) params.role = roleFilter
    if (blockedFilter !== '') params.isBlocked = blockedFilter === 'true'

    api
      .get('/admin/users', { params })
      .then(({ data }) => {
        setUsers(data.data?.users ?? data.users ?? data.data ?? [])
        setMeta(data.data?.meta ?? data.meta ?? { total: 0, page: 1, limit: 20, pages: 1 })
      })
      .catch((err) => toast.error(err.response?.data?.message ?? 'Failed to load users'))
      .finally(() => setLoading(false))
  }, [page, debouncedSearch, roleFilter, blockedFilter])

  useEffect(() => { fetchUsers() }, [fetchUsers])
  useEffect(() => { setPage(1) }, [debouncedSearch, roleFilter, blockedFilter])

  async function patchUser(id, payload) {
    setUpdating((u) => ({ ...u, [id]: true }))
    try {
      const { data } = await api.patch(`/admin/users/${id}`, payload)
      const updated = data.user ?? data
      setUsers((prev) => prev.map((u) => u.id === id ? { ...u, ...updated } : u))
      toast.success('User updated')
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Update failed')
    } finally {
      setUpdating((u) => ({ ...u, [id]: false }))
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-2xl font-bold text-storefront-ink">Users</h1>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <div className="flex items-center gap-2 rounded-sm border border-storefront-border bg-storefront-surface px-3 py-2 min-w-[220px] flex-1">
            <Search size={16} className="shrink-0 text-storefront-muted" />
            <input
              className="flex-1 bg-transparent text-sm text-storefront-ink placeholder:text-storefront-placeholder outline-none"
              placeholder="Name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-storefront-muted hover:text-storefront-ink">
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className={selectClass}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r} className="capitalize">{r}</option>
            ))}
          </select>

          <select
            className={selectClass}
            value={blockedFilter}
            onChange={(e) => setBlockedFilter(e.target.value)}
          >
            <option value="">All Users</option>
            <option value="false">Active</option>
            <option value="true">Blocked</option>
          </select>

          {(search || roleFilter || blockedFilter !== '') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSearch(''); setRoleFilter(''); setBlockedFilter('') }}
            >
              <X size={14} /> Clear
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-storefront-border text-left text-xs text-storefront-muted">
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold whitespace-nowrap">Joined</th>
                  <th className="px-5 py-3 font-semibold">Change Role</th>
                  <th className="px-5 py-3 font-semibold">Block</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-storefront-muted">
                      No users found
                    </td>
                  </tr>
                )}
                {!loading && users.map((user) => {
                  const busy = updating[user.id]
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-storefront-border last:border-0 hover:bg-storefront-subtle/50"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-storefront-subtle text-storefront-muted font-semibold text-sm">
                            {user.name?.[0]?.toUpperCase() ?? <UserRound size={16} />}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-storefront-ink">
                              {user.name ?? '—'}
                            </p>
                            <p className="truncate text-xs text-storefront-muted">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            user.isBlocked
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {user.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-storefront-muted whitespace-nowrap">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3">
                        <select
                          className={`${selectClass} min-h-8 py-1`}
                          value={user.role}
                          disabled={busy}
                          onChange={(e) => patchUser(user.id, { role: e.target.value })}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r} className="capitalize">{r}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3">
                        <Button
                          variant={user.isBlocked ? 'outline' : 'sale'}
                          size="sm"
                          disabled={busy}
                          onClick={() => patchUser(user.id, { isBlocked: !user.isBlocked })}
                        >
                          {busy ? '…' : user.isBlocked ? 'Unblock' : 'Block'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {meta.pages > 1 && (
            <div className="flex items-center justify-between border-t border-storefront-border px-5 py-3 text-sm">
              <span className="text-storefront-muted">
                {((meta.page - 1) * meta.limit) + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </Button>
                <span className="font-semibold">{page} / {meta.pages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
                  disabled={page >= meta.pages}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
