'use client'

import { useCallback, useMemo, useState } from 'react'
import { CommunityFeed } from './community-feed'
import { RequestSheet } from './request-sheet'
import { vendors, type Filter } from '@/lib/vendors'
import { AppHeader, type Role } from './app-header'
import { initialPreOrders } from '@/lib/merchant'
import { BottomNav, buyerTabs, merchantTabs } from './bottom-nav'
import { MerchantView } from './merchant-view'
import { SearchFilters } from './search-filters'
import { VendorDetail } from './vendor-detail'
import { VendorMap } from './vendor-map'
import { VendorSheet } from './vendor-sheet'

export function CicipinApp() {
  const [role, setRole] = useState<Role>('pembeli')
  const [tab, setTab] = useState('peta')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('Semua')
  const [selectedId, setSelectedId] = useState('darto')
  const [detailOpen, setDetailOpen] = useState(false)
  const [merchantTab, setMerchantTab] = useState('lapak')
  const [pendingOrders, setPendingOrders] = useState(initialPreOrders.length)
  const [requestOpen, setRequestOpen] = useState(false)

  function changeRole(next: Role) {
    setRole(next)
    window.scrollTo({ top: 0 })
  }

  function changeMerchantTab(id: string) {
    setMerchantTab(id)
    window.scrollTo({ top: 0 })
  }

  const closeRequest = useCallback(() => setRequestOpen(false), [])

  function changeBuyerTab(id: string) {
    setTab(id)
    setDetailOpen(false)
    window.scrollTo({ top: 0 })
  }

  function navigateToVendor(vendorId: string) {
    setQuery('')
    setFilter('Semua')
    setSelectedId(vendorId)
    changeBuyerTab('peta')
  }

  function showDetail(open: boolean) {
    setDetailOpen(open)
    window.scrollTo({ top: 0 })
  }

  const visibleVendors = useMemo(() => {
    const q = query.trim().toLowerCase()
    return vendors.filter((v) => {
      if (filter === 'Buka Sekarang' && !v.isOpen) return false
      if (filter !== 'Semua' && filter !== 'Buka Sekarang' && v.category !== filter) return false
      if (q && !`${v.name} ${v.menu.map((m) => m.name).join(' ')}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [query, filter])

  const selected = vendors.find((v) => v.id === selectedId) ?? vendors[0]

  return (
    <div className="relative mx-auto min-h-screen max-w-[375px] border-x-2 border-ink bg-canvas pb-24">
      <AppHeader role={role} onRoleChange={changeRole} />

      <main>
        {role === 'pembeli' && tab === 'komunitas' ? (
          <CommunityFeed onNavigate={navigateToVendor} />
        ) : role === 'pembeli' && detailOpen ? (
          <VendorDetail key={selected.id} vendor={selected} onBack={() => showDetail(false)} />
        ) : role === 'pembeli' ? (
          <>
            <h1 className="sr-only">Peta jajanan di sekitarmu</h1>
            <VendorMap
              vendors={visibleVendors}
              selectedId={selected.id}
              onSelect={setSelectedId}
              onRequest={() => setRequestOpen(true)}
            >
              <SearchFilters query={query} onQueryChange={setQuery} activeFilter={filter} onFilterChange={setFilter} />
            </VendorMap>
            <VendorSheet vendor={selected} onOpenDetail={() => showDetail(true)} />
          </>
        ) : (
          <MerchantView tab={merchantTab} onTabChange={changeMerchantTab} pendingCount={setPendingOrders} />
        )}
      </main>

      {role === 'pembeli' ? (
        <BottomNav tabs={buyerTabs} active={tab} onChange={changeBuyerTab} />
      ) : (
        <BottomNav
          tabs={merchantTabs.map((t) => (t.id === 'lapak' ? { ...t, badge: pendingOrders } : t))}
          active={merchantTab}
          onChange={changeMerchantTab}
        />
      )}

      <RequestSheet open={requestOpen} onClose={closeRequest} />
    </div>
  )
}
