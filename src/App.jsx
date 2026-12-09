import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import { mintaIzinDanAmbilToken, dengarkanNotifikasiForeground } from './firebase'
import PesanAI from './PesanAI'
import PasangAplikasi from './PasangAplikasi'

// Pembatalan permintaan. Pembatalnya disimpan di tingkat modul supaya
// pembungkus fetch dan tombol stop berbagi satu benda yang sama, tanpa
// perlu diteruskan lewat parameter ke setiap pemanggil.
let pembatalAktif = null

function fetchBisaBatal(url, opsi) {
  pembatalAktif = new AbortController()
  return fetch(url, { ...(opsi || {}), signal: pembatalAktif.signal })
}

function batalkanPermintaanAktif() {
  if (!pembatalAktif) return false
  pembatalAktif.abort()
  pembatalAktif = null
  return true
}
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const BACKEND_URL = "https://ai-saitou-project.vercel.app"
const supabase = createClient(
  "https://kvhoirxniciekdctsxta.supabase.co",
  "sb_publishable_XEnH5zPGF0xG48FuKnC3Wg_jWXKKzgA"
)

const C = {
  bg: '#FAF7F1',
  bgElevated: '#F0EBE1',
  bgSidebar: '#F3EEE3',
  text: '#151210',
  textSecondary: '#8A8175',
  accent: '#C9A96A',
  accentDark: '#AD8A4E',
  accentRare: '#6E2430',
  border: '#E4DCC9',
  bubbleUserBg: '#151210',
  bubbleUserText: '#FAF7F1',
}

function App() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [modeDaftar, setModeDaftar] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' && window.visualViewport
      ? window.visualViewport.height
      : (typeof window !== 'undefined' ? window.innerHeight : 800)
  )

  useEffect(() => {
    function updateViewportHeight() {
      if (window.visualViewport) {
        setViewportHeight(window.visualViewport.height)
      } else {
        setViewportHeight(window.innerHeight)
      }
    }
    updateViewportHeight()
    window.visualViewport?.addEventListener('resize', updateViewportHeight)
    window.addEventListener('resize', updateViewportHeight)
    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewportHeight)
      window.removeEventListener('resize', updateViewportHeight)
    }
  }, [])

  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const fileInputRef = useRef(null)
  const [jarvisMode, setJarvisMode] = useState(false)
  const [chatLoading, setChatLoading] = useState(false)
  const [menuPesan, setMenuPesan] = useState(null)
  const [pesanPilihTeks, setPesanPilihTeks] = useState(null)
  const [editTail, setEditTail] = useState(null)

  const [typingIndex, setTypingIndex] = useState(null)
  const [typedChars, setTypedChars] = useState(0)
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [feedback, setFeedback] = useState({})
  const [regenerating, setRegenerating] = useState(false)
  const KARAKTER_PER_TICK = 1
  const KECEPATAN_KETIK_MS = 20
  // Efek ketik per karakter dimatikan. Selama teks dipotong di tengah, markdown
  // yang belum lengkap ikut tercetak apa adanya, jadi simbol seperti ** dan |
  // sempat terlihat sebelum pesan jadi bentuk akhirnya. Batas 0 membuat syarat
  // m.text.length < BATAS_EFEK_KETIK selalu salah, sehingga setiap pesan
  // langsung dirender penuh oleh ReactMarkdown. Ubah kembali ke angka positif
  // kalau efek ketik mau dihidupkan lagi.
  const BATAS_EFEK_KETIK = 0

  const messagesEndRef = useRef(null)

  useEffect(() => {
    const keBawah = () =>
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })

    keBawah()

    // Geser ulang setelah tata letak mengendap. Untuk pesan panjang, sasaran
    // geseran dihitung saat tabel belum selesai diukur, jadi geseran pertama
    // berhenti sebelum dasar. Geseran kedua menutup sisanya.
    const tungguTataLetak = setTimeout(keBawah, 500)
    return () => clearTimeout(tungguTataLetak)
  }, [messages, chatLoading, typedChars])

  useEffect(() => {
    if (typingIndex === null) return
    const teksLengkap = messages[typingIndex]?.text || ''
    if (teksLengkap.length >= BATAS_EFEK_KETIK) {
      setTypingIndex(null)
      return
    }
    if (typedChars >= teksLengkap.length) {
      setTypingIndex(null)
      return
    }
    const timer = setTimeout(() => {
      setTypedChars((prev) => Math.min(prev + KARAKTER_PER_TICK, teksLengkap.length))
    }, KECEPATAN_KETIK_MS)
    return () => clearTimeout(timer)
  }, [typingIndex, typedChars, messages])

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showMemori, setShowMemori] = useState(false)
  const [memoriList, setMemoriList] = useState([])
  const [loadingMemori, setLoadingMemori] = useState(false)

  const [showWelcome, setShowWelcome] = useState(
    () => !localStorage.getItem('saitou_welcome_seen')
  )

  const kembangApi = Array.from({ length: 14 }, (_, i) => {
    const sudut = (Math.PI * 2 * i) / 14
    const jarak = 60 + Math.random() * 40
    return {
      id: i,
      emoji: ['🎇', '✨', '🎉'][i % 3],
      tx: Math.cos(sudut) * jarak,
      ty: Math.sin(sudut) * jarak,
      delay: Math.random() * 0.3,
      left: 45 + Math.random() * 10,
      top: 40 + Math.random() * 10,
    }
  })

  function tutupWelcome() {
    localStorage.setItem('saitou_welcome_seen', '1')
    setShowWelcome(false)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setCheckingSession(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return

    supabase.realtime.setAuth(session.access_token)

    const channel = supabase
      .channel('memori-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'memori', filter: `user_id=eq.${session.user.id}` },
        (payload) => {
          setMemoriList((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev
            return [...prev, payload.new]
          })
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'memori', filter: `user_id=eq.${session.user.id}` },
        (payload) => {
          setMemoriList((prev) => prev.filter((m) => m.id !== payload.old.id))
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [session])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollLeft = 0
    document.body.scrollLeft = 0
  }, [messages])

  useEffect(() => {
    if (!session) return

    async function daftarkanNotifikasi() {
      const token = await mintaIzinDanAmbilToken()
      if (token) {
        try {
          await fetch(
            `${BACKEND_URL}/device-token?user_id=${encodeURIComponent(session.user.id)}&token=${encodeURIComponent(token)}`,
            { method: 'POST', headers: { 'Authorization': `Bearer ${session.access_token}` } }
          )
        } catch (err) {
          if (err && err.name === 'AbortError') return
          console.error('Gagal simpan device token:', err)
        }
      }
    }
    daftarkanNotifikasi()

    dengarkanNotifikasiForeground((payload) => {
      alert(payload.notification?.title + '\n' + payload.notification?.body)
    })
  }, [session])

  async function handleEmailAuth() {
    setAuthError('')
    if (!email || !password) {
      setAuthError('Email dan password wajib diisi.')
      return
    }
    setAuthLoading(true)
    if (modeDaftar) {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setAuthError(error.message)
      } else {
        setAuthError('Berhasil daftar! Cek email kamu untuk verifikasi sebelum masuk.')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setAuthError(error.message)
      }
    }
    setAuthLoading(false)
  }

  async function handleGoogleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setMessages([])
  }

  async function sendMessage() {
    if (!input.trim()) return
    const pesanUser = input
    setInput('')

    const riwayat = messages.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    }))

    setMessages((prev) => [...prev, { role: 'user', text: pesanUser }])
    setChatLoading(true)
    try {
      const res = await fetchBisaBatal(
        `${BACKEND_URL}/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            pesan: pesanUser,
            user_id: session.user.id,
            riwayat: riwayat,
          }),
        }
      )
      if (res.status === 401 || res.status === 403) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Sesi login kamu sudah tidak valid. Coba logout lalu login lagi ya.' }])
        return
      }
      if (res.status === 429) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Kamu mengirim pesan terlalu cepat. Tunggu sebentar ya sebelum kirim lagi.' }])
        return
      }
      const data = await res.json()
      const jawabanBaru = data.jawaban || 'Tidak ada jawaban'
      setMessages((prev) => {
        const pesanBaru = [...prev, { role: 'ai', text: jawabanBaru }]
        setTypingIndex(pesanBaru.length - 1)
        setTypedChars(0)
        return pesanBaru
      })
    } catch (err) {
      if (err && err.name === 'AbortError') return
      setMessages((prev) => [...prev, { role: 'ai', text: 'Error: gagal menghubungi backend' }])
    } finally {
      setChatLoading(false)
    }
  }

  async function sendMessageDenganFile() {
    const fileTerpilih = selectedFile
    const pesanUser = input.trim() || `Tolong proses file terlampir: ${fileTerpilih.name}`
    setInput('')
    setSelectedFile(null)

    setMessages((prev) => [...prev, { role: 'user', text: `\ud83d\udcce ${fileTerpilih.name}${input.trim() ? '\n' + input.trim() : ''}` }])
    setChatLoading(true)
    try {
      const formData = new FormData()
      formData.append('user_id', session.user.id)
      formData.append('objective', pesanUser)
      formData.append('file', fileTerpilih)

      const res = await fetchBisaBatal(
        `${BACKEND_URL}/agent/upload`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session.access_token}` },
          body: formData,
        }
      )
      if (res.status === 401 || res.status === 403) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Sesi login kamu sudah tidak valid. Coba logout lalu login lagi ya.' }])
        return
      }
      if (res.status === 429) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Kamu mengirim pesan terlalu cepat. Tunggu sebentar ya sebelum kirim lagi.' }])
        return
      }
      const data = await res.json()
      const hasil = bacaBalasanAgent(data, 'file')
      const jawabanBaru = hasil.teks
      const persetujuan = hasil.persetujuan
      setMessages((prev) => {
        const pesanBaru = [...prev, { role: 'ai', text: jawabanBaru, persetujuan }]
        setTypingIndex(pesanBaru.length - 1)
        setTypedChars(0)
        return pesanBaru
      })
    } catch (err) {
      if (err && err.name === 'AbortError') return
      console.error('Gagal upload file:', err)
      setMessages((prev) => [...prev, { role: 'ai', text: `Error: gagal mengunggah file ke backend (${err.message || err})` }])
    } finally {
      setChatLoading(false)
    }
  }

  async function sendMessageAgentTanpaFile() {
    if (!input.trim()) return
    const pesanUser = input
    setInput('')

    setMessages((prev) => [...prev, { role: 'user', text: pesanUser }])
    setChatLoading(true)
    try {
      const res = await fetchBisaBatal(
        `${BACKEND_URL}/agent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            user_id: session.user.id,
            objective: pesanUser,
          }),
        }
      )
      if (res.status === 401 || res.status === 403) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Sesi login kamu sudah tidak valid. Coba logout lalu login lagi ya.' }])
        return
      }
      if (res.status === 429) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Kamu mengirim pesan terlalu cepat. Tunggu sebentar ya sebelum kirim lagi.' }])
        return
      }
      const data = await res.json()
      const hasil = bacaBalasanAgent(data, 'permintaan')
      const jawabanBaru = hasil.teks
      const persetujuan = hasil.persetujuan
      setMessages((prev) => {
        const pesanBaru = [...prev, { role: 'ai', text: jawabanBaru, persetujuan }]
        setTypingIndex(pesanBaru.length - 1)
        setTypedChars(0)
        return pesanBaru
      })
    } catch (err) {
      if (err && err.name === 'AbortError') return
      console.error('Gagal jalankan JARVIS:', err)
      setMessages((prev) => [...prev, { role: 'ai', text: `Error: gagal menjalankan JARVIS (${err.message || err})` }])
    } finally {
      setChatLoading(false)
    }
  }

  function bacaBalasanAgent(data, konteks) {
    if (data.status === 'completed') {
      return { teks: data.ringkasan || 'Selesai, tapi tidak ada ringkasan hasil.', persetujuan: null }
    }
    if (data.status === 'cancelled') {
      return { teks: data.alasan || 'Tindakan ditolak, goal dihentikan.', persetujuan: null }
    }
    if (data.status === 'failed') {
      const alasan = data.alasan ? `Gagal: ${data.alasan}` : 'Gagal memproses (alasan tidak diketahui).'
      return { teks: data.ringkasan || alasan, persetujuan: null }
    }
    if (data.status === 'awaiting_approval') {
      const aksi = data.aksi || {}
      let rincian = aksi.argumen
      try {
        if (typeof rincian === 'string') rincian = JSON.parse(rincian)
      } catch (e) {
        // argumen tidak berbentuk JSON, biarkan apa adanya
      }
      const barisRincian =
        rincian && typeof rincian === 'object'
          ? Object.entries(rincian).map(([k, v]) => `- ${k}: ${v}`).join('\n')
          : `- ${rincian}`
      const teks =
        'JARVIS mau menjalankan tindakan yang berdampak ke luar, dan itu butuh persetujuan kamu dulu.\n\n' +
        `**Tindakan:** ${aksi.label || aksi.nama_tool || 'tindakan tidak diketahui'}\n\n${barisRincian}`
      return { teks, persetujuan: { goal_id: data.goal_id, nama_tool: aksi.nama_tool } }
    }
    return { teks: data.pesan || `Terjadi kesalahan saat memproses ${konteks}.`, persetujuan: null }
  }

  async function putuskanPersetujuan(goalId, setuju, indexPesan) {
    const jalur = setuju ? 'approve' : 'reject'
    setChatLoading(true)

    // Tombol dilepas dari pesan itu supaya tidak bisa diklik dua kali
    setMessages((prev) => prev.map((m, i) => (i === indexPesan ? { ...m, persetujuan: null } : m)))

    try {
      const res = await fetchBisaBatal(
        `${BACKEND_URL}/agent/${encodeURIComponent(goalId)}/${jalur}?user_id=${encodeURIComponent(session.user.id)}`,
        {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session.access_token}` },
        }
      )
      if (res.status === 401 || res.status === 403) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Sesi login kamu sudah tidak valid. Coba logout lalu login lagi ya.' }])
        return
      }
      if (res.status === 429) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Kamu mengirim permintaan terlalu cepat. Tunggu sebentar ya.' }])
        return
      }
      const data = await res.json()
      const hasil = bacaBalasanAgent(data, 'keputusan')
      const teks = hasil.teks
      const persetujuan = hasil.persetujuan
      setMessages((prev) => {
        const pesanBaru = [...prev, { role: 'ai', text: teks, persetujuan }]
        setTypingIndex(pesanBaru.length - 1)
        setTypedChars(0)
        return pesanBaru
      })
    } catch (err) {
      if (err && err.name === 'AbortError') return
      console.error('Gagal kirim keputusan persetujuan:', err)
      setMessages((prev) => [...prev, { role: 'ai', text: `Error: gagal mengirim keputusan (${err.message || err})` }])
    } finally {
      setChatLoading(false)
    }
  }

  function hentikanPermintaan() {
    batalkanPermintaanAktif()
    setChatLoading(false)
  }

  // Memilih seluruh isi gelembung pesan. Setelah terpilih, Chrome
  // memunculkan pegangan seleksi dan bilah salinnya sendiri.
  // Edit pesan pengirim. Percakapan dimundurkan ke sebelum pesan itu,
  // dan potongan yang dibuang disisihkan dulu supaya salah tekan masih
  // bisa dibatalkan. Potongan itu baru dilepas setelah versi barunya
  // benar-benar dikirim.
  function mulaiEdit(indeks) {
    setEditTail({ indeks, potongan: messages.slice(indeks) })
    setMessages(messages.slice(0, indeks))
    setInput(messages[indeks].text)
  }

  function batalEdit() {
    setInput('')
    if (!editTail) return
    setMessages((prev) => [...prev.slice(0, editTail.indeks), ...editTail.potongan])
    setEditTail(null)
  }

  // Begitu ada pesan baru masuk di titik yang diedit, versi lamanya sudah
  // benar-benar tergantikan, jadi tombol Batal tidak berlaku lagi.
  useEffect(() => {
    if (!editTail) return
    const diPosisiItu = messages[editTail.indeks]
    if (diPosisiItu && diPosisiItu.role === 'user') setEditTail(null)
  }, [messages, editTail])

  function pilihTeksPesan(indeks) {
    setPesanPilihTeks(indeks)
    // Menunggu satu putaran render, karena gelembungnya baru boleh
    // diseleksi setelah keadaan di atas ikut terpasang.
    setTimeout(() => {
      const el = document.querySelector('[data-pesan="' + indeks + '"]')
      if (!el) return
      const rentang = document.createRange()
      rentang.selectNodeContents(el)
      const pilihan = window.getSelection()
      pilihan.removeAllRanges()
      pilihan.addRange(rentang)
    }, 0)
  }

  function handleKirim() {
    if (selectedFile) {
      sendMessageDenganFile()
    } else if (jarvisMode) {
      sendMessageAgentTanpaFile()
    } else {
      sendMessage()
    }
  }

  function handlePilihFile(e) {
    const file = e.target.files && e.target.files[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'File terlalu besar (maks 10MB).' }])
        e.target.value = ''
        return
      }
      setSelectedFile(file)
    }
    e.target.value = ''
  }

  function copyToClipboard(text, index) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 1500)
    }).catch(() => {})
  }

  function toggleFeedback(index, jenis) {
    setFeedback((prev) => ({
      ...prev,
      [index]: prev[index] === jenis ? null : jenis,
    }))
  }

  function shareMessage(text) {
    if (navigator.share) {
      navigator.share({ text }).catch(() => {})
    } else {
      copyToClipboard(text, null)
    }
  }

  async function regenerateResponse() {
    if (messages.length === 0) return
    const pesanTerakhir = messages[messages.length - 1]
    if (pesanTerakhir.role !== 'ai') return
    const pesanUserSebelumnya = messages[messages.length - 2]
    if (!pesanUserSebelumnya || pesanUserSebelumnya.role !== 'user') return

    const pesanUser = pesanUserSebelumnya.text
    const messagesTanpaJawabanLama = messages.slice(0, -1)
    setMessages(messagesTanpaJawabanLama)

    const riwayat = messagesTanpaJawabanLama.slice(0, -1).slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    }))

    setRegenerating(true)
    try {
      const res = await fetch(
        `${BACKEND_URL}/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            pesan: pesanUser,
            user_id: session.user.id,
            riwayat: riwayat,
          }),
        }
      )
      if (res.status === 401 || res.status === 403) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Sesi login kamu sudah tidak valid. Coba logout lalu login lagi ya.' }])
        return
      }
      if (res.status === 429) {
        setMessages((prev) => [...prev, { role: 'ai', text: 'Kamu mengirim pesan terlalu cepat. Tunggu sebentar ya sebelum kirim lagi.' }])
        return
      }
      const data = await res.json()
      const jawabanBaru = data.jawaban || 'Tidak ada jawaban'
      setMessages((prev) => {
        const pesanBaru = [...prev, { role: 'ai', text: jawabanBaru }]
        setTypingIndex(pesanBaru.length - 1)
        setTypedChars(0)
        return pesanBaru
      })
    } catch (err) {
      if (err && err.name === 'AbortError') return
      setMessages((prev) => [...prev, { role: 'ai', text: 'Error: gagal menghubungi backend' }])
    } finally {
      setRegenerating(false)
    }
  }

  async function ambilMemori() {
    setLoadingMemori(true)
    try {
      const res = await fetch(
        `${BACKEND_URL}/memori/${encodeURIComponent(session.user.id)}`,
        { headers: { 'Authorization': `Bearer ${session.access_token}` } }
      )
      const data = await res.json()
      setMemoriList(Array.isArray(data) ? data : [])
    } catch (err) {
      if (err && err.name === 'AbortError') return
      setMemoriList([])
    } finally {
      setLoadingMemori(false)
    }
  }

  function toggleMemori() {
    const akanTampil = !showMemori
    setShowMemori(akanTampil)
    setSidebarOpen(false)
    if (akanTampil) ambilMemori()
  }

  async function hapusMemoriItem(memoriId) {
    try {
      await fetch(
        `${BACKEND_URL}/memori/${encodeURIComponent(session.user.id)}/${encodeURIComponent(memoriId)}`,
        { method: 'DELETE', headers: { 'Authorization': `Bearer ${session.access_token}` } }
      )
      setMemoriList((prev) => prev.filter((m) => m.id !== memoriId))
    } catch (err) {
      if (err && err.name === 'AbortError') return
      alert('Gagal menghapus memori')
    }
  }

  if (checkingSession) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: C.bg, color: C.textSecondary, fontFamily: 'sans-serif' }}>
        Memuat...
      </div>
    )
  }

  if (!session) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: C.bg, fontFamily: 'sans-serif', padding: 20 }}>
        <PasangAplikasi melayang />
        <div style={{ maxWidth: 340, width: '100%', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'Georgia, serif', color: C.text, marginBottom: 4 }}>Saitou-AI</h1>
          <p style={{ color: C.textSecondary, marginBottom: 28 }}>
            {modeDaftar ? 'Buat akun baru' : 'Masuk untuk mulai mengobrol'}
          </p>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              width: '100%', padding: '12px 14px', fontSize: 15, marginBottom: 10,
              borderRadius: 10, border: `1px solid ${C.border}`, boxSizing: 'border-box',
              fontFamily: 'sans-serif', outline: 'none',
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleEmailAuth()}
            style={{
              width: '100%', padding: '12px 14px', fontSize: 15, marginBottom: 10,
              borderRadius: 10, border: `1px solid ${C.border}`, boxSizing: 'border-box',
              fontFamily: 'sans-serif', outline: 'none',
            }}
          />

          {authError && (
            <p style={{ color: C.accentRare, fontSize: 13, marginBottom: 10, textAlign: 'left' }}>
              {authError}
            </p>
          )}

          <button
            onClick={handleEmailAuth}
            disabled={authLoading}
            style={{
              width: '100%', padding: '12px 20px', fontSize: 15, borderRadius: 10,
              border: 'none', background: C.text, color: C.bg, cursor: 'pointer',
              fontWeight: 'bold', marginBottom: 12,
            }}
          >
            {authLoading ? 'Memproses...' : modeDaftar ? 'Daftar' : 'Masuk'}
          </button>

          <p style={{ fontSize: 13, color: C.textSecondary, marginBottom: 20 }}>
            {modeDaftar ? 'Sudah punya akun? ' : 'Belum punya akun? '}
            <span
              onClick={() => { setModeDaftar(!modeDaftar); setAuthError('') }}
              style={{ color: C.accentDark, cursor: 'pointer', fontWeight: 'bold' }}
            >
              {modeDaftar ? 'Masuk di sini' : 'Daftar di sini'}
            </span>
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: C.border }} />
            <span style={{ fontSize: 12, color: C.textSecondary }}>atau</span>
            <div style={{ flex: 1, height: 1, background: C.border }} />
          </div>

          <button
            onClick={handleGoogleLogin}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              width: '100%',
              padding: '12px 20px',
              fontSize: 15,
              borderRadius: 10,
              border: `1px solid ${C.border}`,
              background: 'white',
              color: C.text,
              cursor: 'pointer',
            }}
          >
            Login dengan Google
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: `${viewportHeight}px`, overflow: 'hidden', fontFamily: 'sans-serif', background: C.bg }}>
      <PasangAplikasi />
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>

      {showWelcome && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(21,18,16,0.75)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          padding: 20,
        }}>
          <div style={{
            position: 'relative', background: C.bgElevated, color: C.text,
            borderRadius: 16, padding: 24, maxWidth: 380, textAlign: 'center',
            border: `1px solid ${C.border}`, overflow: 'hidden',
          }}>
            {kembangApi.map((p) => (
              <span
                key={p.id}
                className="firework-particle"
                style={{
                  left: `${p.left}%`,
                  top: `${p.top}%`,
                  animationDelay: `${p.delay}s`,
                  '--tx': `${p.tx}px`,
                  '--ty': `${p.ty}px`,
                }}
              >
                {p.emoji}
              </span>
            ))}
            <h2 style={{ marginTop: 0, fontFamily: 'Georgia, serif' }}>Halo, para Beta Tester yang luar biasa! 🌟</h2>
            <p style={{ lineHeight: 1.6 }}>
              Terima kasih sudah bergabung dan membantu kami memperbaiki platform ini. Tanpa kalian, inovasi kami tidak akan secepat ini. Selamat menjelajah, memberi masukan, dan bersenang-senang — semoga pengalaman kalian menyenangkan dan penuh inspirasi! 🎉
            </p>
            <p style={{ fontStyle: 'italic', color: C.textSecondary }}>Sampai jumpa di setiap update berikutnya!</p>
            <button
              onClick={tutupWelcome}
              style={{
                marginTop: 12, padding: '8px 20px', borderRadius: 8,
                border: 'none', background: C.accent, color: C.text,
                fontWeight: 'bold', cursor: 'pointer',
              }}
            >
              Mulai Jelajahi
            </button>
          </div>
        </div>
      )}

      {showMemori && (
        <div
          onClick={() => setShowMemori(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(21,18,16,0.5)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', zIndex: 900,
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'white', color: C.text, borderRadius: 16,
              padding: 20, maxWidth: 400, width: '100%', maxHeight: '70vh',
              overflowY: 'auto', border: `1px solid ${C.border}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontFamily: 'Georgia, serif' }}>Memori Tersimpan</h3>
              <button onClick={() => setShowMemori(false)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: C.textSecondary }}>✕</button>
            </div>
            {loadingMemori && <p style={{ color: C.textSecondary }}>Memuat memori...</p>}
            {!loadingMemori && memoriList.length === 0 && <p style={{ color: C.textSecondary }}>Belum ada memori tersimpan.</p>}
            {!loadingMemori && memoriList.map((m) => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${C.border}`, padding: '10px 0' }}>
                <span style={{ flex: 1, marginRight: 10, fontSize: 14 }}>{m.isi}</span>
                <button onClick={() => hapusMemoriItem(m.id)} style={{ color: C.accentRare, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>Hapus</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(21,18,16,0.4)', zIndex: 40 }}
        />
      )}

      <div style={{
        position: 'fixed', top: 0, left: 0, bottom: 0, width: 260,
        background: C.bgSidebar, borderRight: `1px solid ${C.border}`,
        transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.25s ease', zIndex: 50,
        display: 'flex', flexDirection: 'column', padding: 16,
        boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <span style={{ fontFamily: 'Georgia, serif', fontSize: 20, fontWeight: 'bold', color: C.text }}>Saitou-AI</span>
          <button onClick={() => setSidebarOpen(false)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: C.textSecondary }}>✕</button>
        </div>

        <button
          onClick={toggleMemori}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left',
            padding: '10px 12px', borderRadius: 8, border: 'none',
            background: 'transparent', color: C.text, cursor: 'pointer',
            fontSize: 14, marginBottom: 4,
          }}
        >
          🧠 Kelola Memori
        </button>

        <a
          href="https://trakteer.id/Saitou-AI_for_all"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setSidebarOpen(false)}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 8,
            color: C.text, textDecoration: 'none', fontSize: 14, marginBottom: 4,
          }}
        >
          💡 Dukung Saitou-AI
        </a>

        <a
          href="mailto:mi6562093@gmail.com?subject=Feedback%20Saitou-AI"
          onClick={() => setSidebarOpen(false)}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderRadius: 8,
            color: C.text, textDecoration: 'none', fontSize: 14,
          }}
        >
          🐞 Kirim Feedback
        </a>

        <div style={{ flex: 1 }} />

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
          <p style={{ color: C.textSecondary, fontSize: 12, marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {session.user.email}
          </p>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '9px 12px', borderRadius: 8,
              border: `1px solid ${C.border}`, background: 'white',
              color: C.text, cursor: 'pointer', fontSize: 14,
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 16px', borderBottom: `1px solid ${C.border}`,
          background: C.bg, flexShrink: 0,
        }}>
          <button
            onClick={() => setSidebarOpen(true)}
            style={{ border: 'none', background: 'none', fontSize: 20, cursor: 'pointer', color: C.text, padding: 4 }}
          >
            ☰
          </button>
          <span style={{ fontFamily: 'Georgia, serif', fontWeight: 'bold', fontSize: 17, color: C.text }}>Saitou-AI</span>
        </div>

        {menuPesan && (
          <>
            <div
              onClick={() => setMenuPesan(null)}
              style={{ position: 'fixed', inset: 0, zIndex: 40 }}
            />
            <div
              style={{
                position: 'fixed', zIndex: 41,
                left: Math.max(8, Math.min(menuPesan.x, window.innerWidth - 212)),
                top: Math.max(8, Math.min(menuPesan.y, window.innerHeight - 140)),
                width: 200, boxSizing: 'border-box', padding: 6, borderRadius: 12,
                background: C.bgElevated, border: `1px solid ${C.border}`,
                boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              }}
            >
              {[
                ['Salin pesan', () => copyToClipboard(messages[menuPesan.i].text, menuPesan.i)],
                ['Pilih teks', () => pilihTeksPesan(menuPesan.i)],
                ...(chatLoading ? [] : [['Edit', () => mulaiEdit(menuPesan.i)]]),
              ].map(([nama, aksi]) => (
                <button
                  key={nama}
                  onClick={() => { aksi(); setMenuPesan(null) }}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '11px 12px', border: 'none', background: 'none',
                    color: C.text, fontSize: 15, cursor: 'pointer', borderRadius: 8,
                  }}
                >
                  {nama}
                </button>
              ))}
            </div>
          </>
        )}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', boxSizing: 'border-box' }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: C.textSecondary, marginTop: 60, fontSize: 14 }}>
              Mulai percakapan dengan Saitou-AI
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} style={{ textAlign: m.role === 'user' ? 'right' : 'left', margin: '10px 0' }}>
              <div
                className=""
                data-pesan={i}
                onContextMenu={(e) => {
                  if (m.role !== 'user') return
                  e.preventDefault()
                  if (window.getSelection) window.getSelection().removeAllRanges()
                  setMenuPesan({ i, x: e.clientX, y: e.clientY })
                }}
                style={{
                display: 'inline-block',
                // Gelembung pesan pengirim dibuat tidak bisa diseleksi, supaya
                // tekan-tahan tidak memblok kata dan tidak memicu bilah pencarian
                // Chrome. Larangan ini dilepas khusus untuk pesan yang sedang
                // dipilih lewat menu Pilih teks.
                userSelect: m.role === 'user' && pesanPilihTeks !== i ? 'none' : 'text',
                WebkitUserSelect: m.role === 'user' && pesanPilihTeks !== i ? 'none' : 'text',
                WebkitTouchCallout: 'none',
                padding: '10px 14px',
                borderRadius: 14,
                background: m.role === 'user' ? C.bubbleUserBg : C.bgElevated,
                color: m.role === 'user' ? C.bubbleUserText : C.text,
                maxWidth: '82%',
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                textAlign: 'left',
                fontSize: 15,
                lineHeight: 1.5,
              }}>
                {m.role === 'ai' ? (
                  <PesanAI
                    teks={m.text}
                    C={C}
                    animasi={i === messages.length - 1}
                  />
                ) : (
                  m.text
                )}
              </div>
              {m.role === 'ai' && m.persetujuan && i !== typingIndex && (
                <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => putuskanPersetujuan(m.persetujuan.goal_id, true, i)}
                    disabled={chatLoading}
                    style={{
                      padding: '8px 14px', borderRadius: 10, border: 'none',
                      background: '#16a34a', color: '#ffffff',
                      cursor: 'pointer', fontSize: 13, fontWeight: 'bold',
                    }}
                  >
                    {'\u2713'} Setujui
                  </button>
                  <button
                    onClick={() => putuskanPersetujuan(m.persetujuan.goal_id, false, i)}
                    disabled={chatLoading}
                    style={{
                      padding: '8px 14px', borderRadius: 10,
                      border: `1px solid ${C.border}`, background: C.bgElevated,
                      color: C.text, cursor: 'pointer', fontSize: 13, fontWeight: 'bold',
                    }}
                  >
                    {'\u2715'} Tolak
                  </button>
                </div>
              )}

              {m.role === 'ai' && i !== typingIndex && (
                <div style={{ display: 'flex', gap: 10, marginTop: 4, paddingLeft: 4 }}>
                  <button
                    onClick={() => copyToClipboard(m.text, i)}
                    title="Salin teks"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: C.textSecondary, padding: 2 }}
                  >
                    {copiedIndex === i ? '✓ Disalin' : '⧉ Salin'}
                  </button>
                  <button
                    onClick={() => toggleFeedback(i, 'like')}
                    title="Suka"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, opacity: feedback[i] === 'like' ? 1 : 0.5 }}
                  >
                    👍
                  </button>
                  <button
                    onClick={() => toggleFeedback(i, 'dislike')}
                    title="Tidak suka"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, opacity: feedback[i] === 'dislike' ? 1 : 0.5 }}
                  >
                    👎
                  </button>
                  {i === messages.length - 1 && (
                    <button
                      onClick={regenerateResponse}
                      disabled={regenerating}
                      title="Ulang respons"
                      style={{ border: 'none', background: 'none', cursor: regenerating ? 'default' : 'pointer', fontSize: 13, color: C.textSecondary, padding: 2, opacity: regenerating ? 0.5 : 1 }}
                    >
                      ↻ Ulang
                    </button>
                  )}
                  <button
                    onClick={() => shareMessage(m.text)}
                    title="Bagikan"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: C.textSecondary, padding: 2 }}
                  >
                    ↗ Bagikan
                  </button>
                </div>
              )}
            </div>
          ))}
          {chatLoading && <p style={{ color: C.textSecondary, fontSize: 14 }}>Mengetik...</p>}
          <div ref={messagesEndRef} />
        </div>

        {selectedFile && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 16px 0 16px', background: C.bg, flexShrink: 0,
          }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: C.bgElevated, borderRadius: 8, padding: '4px 10px',
              fontSize: 13, color: C.text,
            }}>
              {'\u{1F4CE}'} {selectedFile.name}
              <button
                onClick={() => setSelectedFile(null)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: C.textSecondary, fontSize: 14 }}
              >{'\u2715'}</button>
            </span>
          </div>
        )}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 16px',
          borderTop: `1px solid ${C.border}`, background: C.bg,
          flexShrink: 0, boxSizing: 'border-box',
        }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handlePilihFile}
            style={{ display: 'none' }}
          />
          {editTail && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 8, padding: '8px 12px', borderRadius: 12,
              background: C.bgElevated, border: `1px solid ${C.border}`,
            }}>
              <span style={{ fontSize: 13, color: C.textSecondary }}>
                Sedang mengedit pesan
              </span>
              <button
                onClick={batalEdit}
                style={{
                  border: 'none', background: 'none', color: C.text,
                  fontSize: 13, fontWeight: 'bold', cursor: 'pointer', padding: 2,
                }}
              >
                Batal
              </button>
            </div>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleKirim()}
            placeholder={selectedFile ? "Tulis instruksi soal file ini (opsional)..." : (jarvisMode ? "Minta JARVIS kerjain sesuatu..." : "Tulis pesan...")}
            style={{
              width: '100%', padding: '12px 14px', fontSize: 15,
              borderRadius: 14, border: `1px solid ${C.border}`,
              outline: 'none', fontFamily: 'sans-serif', boxSizing: 'border-box',
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                disabled={chatLoading}
                title="Lampirkan file"
                style={{
                  padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`,
                  background: C.bgElevated, color: C.text, cursor: 'pointer', fontSize: 16,
                }}
              >
                {'\u{1F4CE}'}
              </button>
              <button
                onClick={() => setJarvisMode((prev) => !prev)}
                disabled={chatLoading}
                title={jarvisMode ? "Mode JARVIS aktif -- klik buat matikan" : "Mode JARVIS nonaktif -- klik buat aktifkan"}
                style={{
                  padding: '10px 12px', borderRadius: 10,
                  border: `1px solid ${jarvisMode ? '#dc2626' : C.border}`,
                  background: jarvisMode ? '#dc2626' : C.bgElevated,
                  color: jarvisMode ? '#ffffff' : C.text,
                  cursor: 'pointer', fontSize: 13, fontWeight: 'bold',
                }}
              >
                {'\u26A1'} JARVIS
              </button>
            </div>
            <button
              onClick={chatLoading ? hentikanPermintaan : handleKirim}
              style={{
                padding: '10px 18px', borderRadius: 10, border: 'none',
                background: chatLoading ? '#dc2626' : C.text,
                color: chatLoading ? '#ffffff' : C.bg,
                cursor: 'pointer',
                fontWeight: 'bold', fontSize: 14,
              }}
            >
              {chatLoading ? 'Stop' : 'Kirim'}
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}

export default App
