import { useEffect, useState } from 'react'

// Browser mengirim beforeinstallprompt sekali saja, sering sebelum React selesai
// tampil. Jadi didengarkan di tingkat modul dan hasilnya disimpan di sini.
let promptTertunda = null
let sudahTerpasang = false
const pendengar = new Set()

function kabari() {
  pendengar.forEach((fn) => fn())
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    promptTertunda = e
    kabari()
  })
  window.addEventListener('appinstalled', () => {
    promptTertunda = null
    sudahTerpasang = true
    kabari()
  })
}

function sedangBerjalanSebagaiAplikasi() {
  if (typeof window === 'undefined') return false
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches
  return Boolean(standalone) || window.navigator.standalone === true
}

function perangkatIOS() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/iPad|iPhone|iPod/.test(ua)) return true
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
}

export default function PasangAplikasi({ melayang = false }) {
  const [, setVersi] = useState(0)
  const [ditutup, setDitutup] = useState(false)

  useEffect(() => {
    const segarkan = () => setVersi((n) => n + 1)
    pendengar.add(segarkan)
    segarkan()
    return () => {
      pendengar.delete(segarkan)
    }
  }, [])

  if (ditutup || sudahTerpasang || sedangBerjalanSebagaiAplikasi()) return null

  const bisaPasang = promptTertunda !== null
  const ios = perangkatIOS()
  if (!bisaPasang && !ios) return null

  async function pasang() {
    const p = promptTertunda
    if (!p) return
    promptTertunda = null
    p.prompt()
    try {
      const pilihan = await p.userChoice
      if (pilihan && pilihan.outcome === 'dismissed') setDitutup(true)
    } catch (e) {
      // dialog gagal dibuka, abaikan
    }
    kabari()
  }

  const gayaWadah = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 12px',
    background: '#151210',
    color: '#FAF7F1',
    fontSize: 13,
    lineHeight: 1.35,
    flexShrink: 0,
    boxSizing: 'border-box',
    width: '100%',
    fontFamily: 'sans-serif',
    ...(melayang ? { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50 } : {}),
  }

  return (
    <div role="region" aria-label="Pasang aplikasi" style={gayaWadah}>
      <img
        src="/icons/apple-touch-icon.png"
        alt=""
        width="28"
        height="28"
        style={{ borderRadius: 6, flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        {bisaPasang
          ? 'Pasang Saitou-AI di layar utama untuk akses lebih cepat.'
          : 'Di iPhone: ketuk Bagikan, lalu pilih "Tambah ke Layar Utama".'}
      </div>
      {bisaPasang && (
        <button
          onClick={pasang}
          style={{
            padding: '6px 14px',
            borderRadius: 8,
            border: 'none',
            background: '#C9A96A',
            color: '#151210',
            fontWeight: 'bold',
            fontSize: 13,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          Pasang
        </button>
      )}
      <button
        onClick={() => setDitutup(true)}
        aria-label="Tutup"
        style={{
          background: 'transparent',
          border: 'none',
          color: '#B9AF9F',
          fontSize: 16,
          cursor: 'pointer',
          padding: '4px 6px',
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </div>
  )
}
