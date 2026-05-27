'use client'

import { useEffect, useRef, useState } from 'react'
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "firebase/auth"

import {
  collection,
  addDoc,
  getDocs
} from "firebase/firestore"

import {
  auth,
  provider,
  db
} from "../lib/firebase"

type Star = {
  id: number
  x: number
  y: number
  size: number
}

export default function LuckyJar() {
  const [isAdmin, setIsAdmin] = useState(false) 
  const [adminInput, setAdminInput] = useState('')  
  const [adminMode, setAdminMode] = useState(false)  //อันนี้เผื่อไว้สำหรับเปิดโหมด admin เพื่อดูข้อความทั้งหมดได้ในหน้าเดียว (ไม่ต้องรอวันถัดไป) แต่ตอนนี้ยังไม่ทำ UI นะ
  const [showAdmin, setShowAdmin] = useState(false)  // toggle แสดง panel admin
  const [newMessage, setNewMessage] = useState('')   
  const [user, setUser] = useState<any>(null)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [enableFlash, setEnableFlash] = useState(true)
  const [enableBurst, setEnableBurst] = useState(true)
  const [enableCinematic, setEnableCinematic] = useState(true)
  const [enableSound, setEnableSound] = useState(false)
  
  const [glowIntensity, setGlowIntensity] = useState(25)
  const [screen, setScreen] = useState<'home' | 'intro' | 'jar'>('intro')
  const [xp, setXp] = useState(0)
  const [level, setLevel] = useState(1)
  const [streak, setStreak] = useState(1)

  const STORAGE_KEY = 'lucky-jar-daily'
  const USED_MESSAGES_KEY = 'lucky-jar-used-messages'
  const OPENED_STARS_KEY = 'lucky-jar-opened-stars'
  const STREAK_KEY = 'lucky-jar-streak'
  const LAST_OPEN_KEY = 'lucky-jar-last-open'

  const [todayOpened, setTodayOpened] = useState(false)
  const [usedMessages, setUsedMessages] = useState<string[]>([])

  const [stars, setStars] = useState<Star[]>([])
  const [openedStars, setOpenedStars] = useState<number[]>([])

  const [cinematic, setCinematic] = useState(false)
  const [shake, setShake] = useState(false)
  const [burst, setBurst] = useState(false)
  const [crack, setCrack] = useState(false)
  const [flash, setFlash] = useState(false)
  const [rareOpen, setRareOpen] = useState(false)

  const [fullMessage, setFullMessage] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  type Memory = {
  msg: string
  date: string
}
  const [collected, setCollected] = useState<Memory[]>([])
  const [showBook, setShowBook] = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [timeMode, setTimeMode] = useState<'morning' | 'day' | 'evening' | 'night' | 'dreamy'>('night')
  const [loveTime, setLoveTime] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  })
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const musicRef = useRef<HTMLAudioElement | null>(null)
  const anniversaryDate = new Date("2025-10-12T21:42:00Z")

  const [messages, setMessages] = useState<string[]>([
  "ขอให้วันนี้จะเป็นวันที่ดีนะ",
  "เหนื่อยแค่ไหนก็ขอให้รู้ไว้ว่ายังมีคนที่รักและห่วงใยเธอเสมอ",
  "เค้ารักเธอ",
  "มีคนคิดถึงเธออยู่รู้ป่าวว",
  "ยิ้มเยอะๆนะสุดหล่อ",
  "เค้าอยู่ตรงนี้ ข้างๆเธอเสมอ",
  "ไม่ว่าอะไรจะเกิดขึ้นเค้าจะไม่ทิ้งเธอไปไหน",
  "อย่าปล่อยมือกันไปง่ายๆนะ เดินมาด้วยกันขนาดนี้แล้ว",
  "เค้าเลือกเธอ แล้วเค้าก็จะเลือกเธอซ้ำๆ",
  "ขอให้วันนี้เธอมีแต่เรื่องดีๆเข้ามานะ",
  "ขอให้วันนี้เธอมีแต่รอยยิ้มและเสียงหัวเราะนะ",
  "หาอะไรอร่อยๆกินด้วยนะ",
  "ยิ้มเยอะๆนะคนเก่งของเค้า",
  "จะดูแลเธอให้ดีที่สุดเท่าที่คนๆนึงจะทำได้",
  "เค้าอาจจะไม่ใช่คนที่ดีที่สุด แต่เค้าจะพยายามเป็นคนที่ดีที่สุดสำหรับเธอนะ",
  "คนเก่งของเค้ากินข้าวหรือยัง ถ้ายังกินด้วยกันนะ",
  "รอวันที่ได้เจอกันอีกนะ คิดถึงมากๆ",
  "รักเธอมากๆเลยนะ",
  "มากอดกันหน่อยไหม",
  "กอดๆน้าา",
  "เค้าขอโทษถ้าวันไหนเค้าทำตัวไม่ดีใส่เธอ หรือทำให้เธอเสียใจนะ เค้าไม่อยากให้เธอเสียใจเลย",
  "เค้ารู้ว่าบางทีเค้าอาจจะทำตัวแย่ๆใส่เธอ แต่เธอก็ยังอยู่กับเค้าเสมอ ขอบคุณมากๆนะ",
  "เหนื่อยก็มากอดเค้าได้นะ",
  "เค้ารักเธอมากๆเลยนะ รักมากกว่าที่เธอรู้อีก",
  "รักเธอมากๆเลยนะ รักมากกว่าที่เค้ารักตัวเองอีก",
  "แค่มีเธอทุกวันก็เป็นวันที่ดีแล้ว",
  "ไปกอดไม่ได้แต่เป็นกำลังใจให้อยู่ตรงนี้เสมอนะ",
  "อย่าลืมว่าเราอยู่ตรงนี้นะ ",
  "ไม่ว่าอะไรจะเกิดขึ้นเราจะผ่านมันไปด้วยกันนะ",
  "กอดนี้ปลอดภัย ร้องไห้ได้เต็มที่เลยนะ",
  "เค้ารู้ว่าบางทีเธออาจจะรู้สึกแย่ รู้สึกเหนื่อย หรือรู้สึกท้อแท้ แต่เค้าอยากให้เธอรู้ว่าเธอไม่ได้อยู่คนเดียวในความรู้สึกนั้นนะ เค้าอยู่ตรงนี้เสมอ พร้อมที่จะรับฟังและเข้าใจเธอเสมอ",
  "หนูรักพี่มากๆเลยนะ",
  "จะคอย Support เธอเสมอ",
  "ถ้าวันไหนไม่มีกันแล้วก็ขอให้เธอมีความสุขมากๆนะ ไม่ว่าเธอจะอยู่ที่ไหนหรือกับใครก็ตาม",
  "ตั้งใจทำหน้าที่ของตัวเองนะ ปลายทางของเธอจะมีเค้าเสมอ",
  "คิดอะไรก็ได้แต่อย่าคิดว่าเค้าไม่รักเธอเลยนะ รักจะตายอยู่แล้ววว",
  "วันนี้เหนื่อยมั้ย ถ้าเหนื่อยก็พักบ้างนะ อย่าหักโหม",
  "ถ้าวันไหนรู้สึกแย่ๆก็อย่าลืมว่ามีคนที่รักเธอมากๆอยู่ตรงนี้นะ",
  "รักมด มดที่สุดดเลยนะ",
  "มาจุ๊บๆหน่อยย คิดถึงแล้ววว",
])

  const rareMessages = [
  "⭐ นี่คือดาวหายงอน ไม่ว่าเค้าจะงอนอะไรที่รักอยู่ ส่งดวงนี้มาแล้วเค้าจะหาย",
  "⭐ นี่คือดาวตามใจ วันนี้เค้าจะต้องตามใจเธอ 1 วัน แต่!จะขออะไรคิดดีๆน้าา",
  "⭐ นี่คือเที่ยวด้วยกัน ไม่ว่าเธอจะชวนไปไหนเค้าต้องห้ามปฏิเสธ ต่อให้ตอนนั้นไม่มีเงินก็ต้องเก็บให้ได้",
  "⭐ นี่คือดาวไปกินหมูกระทะ ไปกินหมูกระทะด้วยกันน้าา",
  ]

  useEffect(() => {
  const interval = setInterval(() => {
    const now = new Date()

   const diff = Math.max(0, now.getTime() - anniversaryDate.getTime())
   const totalSeconds = Math.floor(diff / 1000)
   const days = Math.floor(totalSeconds / 86400)
   const hours = Math.floor((totalSeconds % 86400) / 3600)
   const minutes = Math.floor((totalSeconds % 3600) / 60)
   const seconds = totalSeconds % 60

    setLoveTime({
      days,
      hours,
      minutes,
      seconds,
    })
  }, 1000)

  return () => clearInterval(interval)
}, [])
  
  // ⭐ stars
  useEffect(() => {
    setStars(
      Array.from({ length: 548 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 10 + 4,
      }))
    )
  }, [])

  // 💾 load storage
  useEffect(() => {
    const today = new Date().toDateString()

    const savedDay = localStorage.getItem(STORAGE_KEY)
    const savedUsed = localStorage.getItem(USED_MESSAGES_KEY)
    const savedStars = localStorage.getItem(OPENED_STARS_KEY)
    const savedCollected = localStorage.getItem('lucky-jar-collected')
    const savedStreak = localStorage.getItem(STREAK_KEY)
    const savedLastOpen = localStorage.getItem(LAST_OPEN_KEY)

    if (savedDay === today) setTodayOpened(true)
    else {
      localStorage.removeItem(USED_MESSAGES_KEY)
      setUsedMessages([])
      setTodayOpened(false)
    }

    if (savedUsed) setUsedMessages(JSON.parse(savedUsed))
    if (savedStars) setOpenedStars(JSON.parse(savedStars))
    if (savedCollected) {
      const parsed = JSON.parse(savedCollected)
      const normalized = parsed.map((item: any) =>
        typeof item === 'string'
      ? {
        msg: item,
        date: new Date().toISOString()
      }: item
    )

  setCollected(normalized)
}

    if (savedLastOpen) {
      const last = new Date(savedLastOpen)
      const now = new Date()
      
      const diff = Math.floor(
        (now.getTime() - last.getTime()) /
        (1000 * 60 * 60 * 24)
      )
      if (diff > 1) {
        setStreak(1)
        localStorage.setItem(
          STREAK_KEY,
          '1'
        )
     }
    }
  }, [])

 useEffect(() => {
  const loadMessages = async () => {
    const snap = await getDocs(
      collection(db, "messages")
    )

    const firebaseMessages =
      snap.docs.map(doc => doc.data().text)

    if (firebaseMessages.length > 0) {
      setMessages(firebaseMessages)
    }
  }

  loadMessages()
}, [])
 
  // 💥 cinematic OPEN JAR
  const openJar = () => {
  setShake(true)

  if (enableCinematic) setCinematic(true)
  if (enableBurst) setBurst(true)
  setCrack(true)
  if (enableFlash) setFlash(true)

  setTimeout(() => setShake(false), 500)
  setTimeout(() => setFlash(false), 300)
  setTimeout(() => setBurst(false), 800)
  setTimeout(() => setCrack(false), 1200)
  setTimeout(() => setCinematic(false), 1500)
}

  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setBurst(false), 800)
    return () => clearTimeout(t)
  }, [burst])

  // ⭐ click star
  // ⭐ click star
const openStar = (id: number) => {
  const today = new Date().toDateString()

  if (todayOpened && !adminMode) {
    setFullMessage("เหวยย ไม่ดื้อนะวันนี้เปิดไปแล้ว💖")
    return
  }

  if (openedStars.includes(id)) return

  // รวมข้อความทั้งหมด
  const allMessages = [...messages, ...rareMessages]

  // กรองข้อความที่ยังไม่เคยใช้
  const availableMessages =
    allMessages.filter(m => !usedMessages.includes(m))

  // ถ้าข้อความหมดแล้ว
  if (availableMessages.length === 0) {
    setFullMessage("✨ ทุกข้อความถูกค้นพบหมดแล้ว ✨")
    return
  }

  // สุ่ม rare
  const rareAvailable =
    rareMessages.filter(m => !usedMessages.includes(m))

  const normalAvailable =
    messages.filter(m => !usedMessages.includes(m))

  const isRare =
    Math.random() < 0.08 && rareAvailable.length > 0

  let random = ""

  if (isRare) {
    random =
      rareAvailable[
        Math.floor(Math.random() * rareAvailable.length)
      ]

    setRareOpen(true)

    setTimeout(() => {
      setRareOpen(false)
    }, 2500)
  } else {
    // ถ้า normal หมด จะเอา rare ที่เหลือแทน
    const fallbackPool =
      normalAvailable.length > 0
        ? normalAvailable
        : rareAvailable

    random =
      fallbackPool[
        Math.floor(Math.random() * fallbackPool.length)
      ]
  }

  const newUsed = [...usedMessages, random]
  setUsedMessages(newUsed)
  localStorage.setItem(
    USED_MESSAGES_KEY,
    JSON.stringify(newUsed)
  )

  const newStars = [...openedStars, id]
  setOpenedStars(newStars)
  localStorage.setItem(
    OPENED_STARS_KEY,
    JSON.stringify(newStars)
  )

  setXp(prev => prev + 10)

  setTodayOpened(true)
  localStorage.setItem(STORAGE_KEY, today)

  const currentStreak = streak + 1

setStreak(currentStreak)

localStorage.setItem(
  STREAK_KEY,
  String(currentStreak)
)

  setMessage('')
  setFullMessage(random)

  setLevel(prev => prev + 1)

   const updatedCollected = [
    ...collected,
    {
      msg: random,
      date: new Date().toISOString()
    }
  ]

  setCollected(updatedCollected)

  localStorage.setItem(
    'lucky-jar-collected',
    JSON.stringify(updatedCollected)
  )
}

const unlockAdmin = () => {
  if (adminInput === 'VJVISHA2205*') {
    setIsAdmin(true)
    alert('Admin mode unlocked')
  } else {
    alert('wrong key')
  }
}

const addMessage = async () => {
  if (!newMessage.trim()) return

  // save firebase
  await addDoc(
    collection(db, "messages"),
    {
      text: newMessage,
      createdAt: Date.now()
    }
  )

  // update local state
  setMessages(prev => [...prev, newMessage])

  setNewMessage('')

  alert('added message')
}

  // 💬 typewriter
  useEffect(() => {
    if (!fullMessage) return

    setMessage('')
    let i = 0

    if (intervalRef.current) clearInterval(intervalRef.current)

    const text = fullMessage

    intervalRef.current = setInterval(() => {
      setMessage(text.slice(0, i))
      i++

      if (i > text.length && intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }, 30)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fullMessage])

useEffect(() => {
  musicRef.current = new Audio('/music/theme.mp3')

  if (musicRef.current) {
    musicRef.current.loop = true
    musicRef.current.volume = 0.4
  }
}, [])

useEffect(() => {
  const hour = new Date().getHours()

  if (hour >= 5 && hour < 11) {
    setTimeMode('morning')
  }

  else if (hour >= 11 && hour < 17) {
    setTimeMode('day')
  }

  else if (hour >= 17 && hour < 20) {
    setTimeMode('evening')
  }

  else if (hour >= 0 && hour <= 3) {
    setTimeMode('dreamy')
  }

  else {
    setTimeMode('night')
  }
}, [])

useEffect(() => {
  const handleKey = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'M') {
      setIsAdmin(true)
    }
  }

  window.addEventListener('keydown', handleKey)
  return () => window.removeEventListener('keydown', handleKey)
}, [])

  useEffect(() => {
  if (xp >= level * 50) {
    setLevel(prev => prev + 1)

    setFlash(true)

    setTimeout(() => {
      setFlash(false)
    }, 500)
  }
}, [xp])


useEffect(() => {
  const unsub = onAuthStateChanged(auth, (u) => {
    setUser(u)
  })

  return () => unsub()
}, [])

  // ---------------- INTRO ----------------
  if (screen === 'intro') {
    return (
      <div className="min-h-screen flex items-center justify-center text-white relative overflow-hidden">

        <div className="absolute inset-0 overflow-hidden">

  {/* 🌌 base gradient space */}
  <div className="absolute inset-0 bg-gradient-to-b from-pink-100 via-purple-100 to-indigo-200" />

  <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-white/10" />
  {/* ✨ nebula layers (depth 3 ชั้น) */}
  <div className="absolute w-[600px] h-[600px] bg-pink-300/30 blur-[160px] rounded-full top-[-200px] left-[-150px] animate-[float_18s_ease-in-out_infinite]" />
  <div className="absolute w-[500px] h-[500px] bg-purple-300/30 blur-[160px] rounded-full bottom-[-200px] right-[-150px] animate-[float2_22s_ease-in-out_infinite]" />
  <div className="absolute w-[400px] h-[400px] bg-sky-200/40 blur-[160px] rounded-full top-[30%] left-[40%] animate-[float3_26s_ease-in-out_infinite]" />

  {/* 🌟 parallax stars (layer 1: ใกล้) */}
  {Array.from({ length: 60 }).map((_, i) => (
    <div
      key={`near-${i}`}
      className="absolute bg-white rounded-full opacity-70"
      style={{
        width: `${Math.random() * 2.5 + 1}px`,
        height: `${Math.random() * 2.5 + 1}px`,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        filter: 'blur(0.2px)',
      }}
    />
  ))}

  {/* 🌠 far stars (เล็ก + เบา) */}
  {Array.from({ length: 40 }).map((_, i) => (
    <div
      key={`far-${i}`}
      className="absolute bg-white rounded-full opacity-30"
      style={{
        width: `${Math.random() * 1.5 + 0.5}px`,
        height: `${Math.random() * 1.5 + 0.5}px`,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
      }}
    />
  ))}

  {/* 🌫️ vignette edge (ทำให้ดู cinematic) */}
  <div className="absolute inset-0 bg-radial-gradient(circle,transparent 40%, black 85%) opacity-70" />
</div>
        
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">

  {/* OUTER GLOW */}
  <div
    className="absolute w-[520px] h-[520px]
    rounded-full blur-3xl opacity-40
    animate-pulse"
    style={{
      background:
        'radial-gradient(circle, rgba(255,0,170,0.35), transparent 70%)',
    }}
  />

  {/* ORBIT */}
  <div className="absolute w-[700px] h-[700px] rounded-full border border-pink-300/10 animate-spin-slow" />

  <div className="absolute w-[520px] h-[520px] rounded-full border border-purple-300/10 animate-spin-reverse" />

</div>
        <div className="absolute top-4 left-4 text-white/70 text-xs">
        🎮 Level: {level}
        </div>
        
        <div className="absolute top-4 right-4 text-pink-200 text-xs">
          💖 XP: {xp}
          </div>

          <div className="absolute top-10 right-4 text-orange-200 text-xs">
            🔥 {streak} day streak
            </div>

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#ff4fd8,#7c3aed,#0b0014,#000)] opacity-90" />
        
        {rareOpen && (
          <div className="fixed inset-0 z-[60]
          bg-gradient-to-br
          from-yellow-200/20
          via-pink-300/20
          to-purple-400/20
          animate-pulse pointer-events-none"
          />
)}

        {flash && (
          <div className="fixed inset-0 bg-pink-300/40 z-50 animate-pulse" />
        )}

        <div className="text-center z-10 px-6">
          <div className="text-6xl mb-4">

  <div className="relative w-[0px] h-[0px] flex items-center justify-center">
  </div>
</div>
          <div className="relative flex items-center justify-center mb-6">

  {/* galaxy glow */}
  <div className="absolute w-[180px] h-[180px]
    rounded-full
    bg-pink-500/20 blur-3xl
    animate-pulse"
  />

  {/* orbit ring */}
  <div className="absolute w-[140px] h-[140px]
    rounded-full border border-pink-300/20
    animate-spin"
    style={{
      animationDuration: '12s'
    }}
  />

  {/* orbit stars */}
  <div className="absolute w-[170px] h-[170px]
    animate-spin"
    style={{
      animationDuration: '18s'
    }}
  >
    <div className="absolute top-0 left-1/2 -translate-x-1/2 text-pink-200">
      ✦
    </div>

    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-purple-200">
      ✦
    </div>
  </div>

  {/* GALAXY HEART */}
<div className="relative w-[340px] h-[320px] flex items-center justify-center">

  {/* OUTER GLOW */}
  <div
    className="absolute w-[320px] h-[320px]
    rounded-full blur-3xl opacity-60 animate-pulse"
    style={{
      background:
        'radial-gradient(circle, rgba(255,0,180,0.35), rgba(124,58,237,0.15), transparent 70%)',
    }}
  />

  {/* floating particles */}
  {Array.from({ length: 20 }).map((_, i) => (
    <div
      key={i}
      className="absolute rounded-full bg-white animate-pulse"
      style={{
        width: `${Math.random() * 2.5 + 1}px`,
        height: `${Math.random() * 2.5 + 1}px`,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        opacity: 0.4 + Math.random() * 0.6,
        animation: `twinkle ${3 + Math.random() * 5}s ease-in-out infinite`,
        animationDelay: `${Math.random() * 5}s`,
        filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.6))'
      }}
      />
      ))}

  <div className="relative flex items-center justify-center text-7xl animate-pulse">
  {/* glow */}
  <div className="absolute w-[200px] h-[200px] bg-pink-400/30 blur-3xl rounded-full" />

  {/* emoji heart */}
  <div className="relative z-10">
    💖
  </div>
</div>

  {/* orbit ring */}
  <div
    className="absolute w-[360px] h-[360px]
    rounded-full border border-pink-300/10"
    style={{
      animation: 'spinSlow 18s linear infinite',
    }}
  />

  <div
    className="absolute w-[250px] h-[250px]
    rounded-full border border-purple-300/10"
    style={{
      animation: 'spinReverse 12s linear infinite',
    }}
  />
</div>
</div>


          <h1 className="text-2xl font-semibold tracking-widest text-pink-50">
             Only You 💕 
          </h1>

          <p className="text-pink-200 mt-3 text-sm">
            For “MOD MOD” 
          </p>

          <div className="text-white/70 text-xs mb-4">
          {loveTime.days} days
          {loveTime.hours} hrs
          {loveTime.minutes} mins
          {loveTime.seconds} secs
          </div>

          <button
            onClick={() => {setScreen('jar')
              musicRef.current?.play()
            }}
            className="mt-6 px-8 py-3 rounded-full
            bg-gradient-to-r from-pink-400 to-purple-400
            shadow-lg shadow-pink-300/30 hover:scale-105 transition"
          >
            เปิดโหลดาว ✨
          </button>
        </div>
      </div>
    )
  }

  // ---------------- JAR ----------------
  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">

      <div className="absolute bottom-20 left-4 z-50 opacity-10 hover:opacity-100 transition">
        <input
        type="password"
        placeholder=" "
        value={adminInput}
        onChange={(e) => setAdminInput(e.target.value)}
        className="bg-black/30 text-white text-[10px] p-1 rounded"
        />
        
        <button
        onClick={unlockAdmin}
        className="text-[10px] text-white/40 ml-2"
        >
          .
          </button>
          </div>
          
          {isAdmin && (
            <div className="fixed bottom-4 right-4 z-50
            w-[220px] rounded-2xl
            bg-black/70 border border-pink-300/20
            p-3 text-white backdrop-blur-xl">
              
              <div className="text-pink-200 text-xs mb-2">
                Secret Admin 
                </div>
                
                <button
                onClick={() => setXp(prev => prev + 50)}
                className="w-full mb-2 text-xs bg-white/10 p-2 rounded-xl"
                >
                  +50 XP
                  </button>
                  
                  <button
                  onClick={() => setLevel(prev => prev + 1)}
                  className="w-full mb-2 text-xs bg-white/10 p-2 rounded-xl"
                  >
                    +1 Level
                  </button>
                  
                  <button
                  onClick={() => {
                    localStorage.clear()
                    window.location.reload()
                  }}
                  className="w-full text-xs bg-red-500/20 p-2 rounded-xl"
                  >
                    Reset All
                    </button>
                    </div>
                  )}
                    
                    <button
                    onClick={() => setShowBook(true)}
                    className="absolute top-4 left-4 z-50
                    text-xs text-white/50 hover:text-pink-300 transition"
                    >📖
                    </button>
                    
                    {/* 💌 SECRET LETTER BUTTON */}
                    {level >= 50 && (
                      <button
                      onClick={() => setShowSecret(true)}
                      className="absolute top-4 left-16 z-50
                      text-xs text-pink-200 hover:text-pink-300
                      transition animate-pulse"
                      >
                        🎉
                        </button>
                      )}

                      <button
                      onClick={() => setShowAdmin(!showAdmin)}
                      className="absolute top-4 right-16 z-50
                      text-xs opacity-0"
                      >
                        secret
                        </button>
                      
                      <button
                      onClick={() => setSettingsOpen(!settingsOpen)}
                      className="absolute bottom-4 left-4 z-50
                      text-[10px] text-white/30 hover:text-purple-300 transition"
                      >
                        settings
                        </button>
                        
                        <button
                        onClick={() => {
                          if (musicRef.current?.paused) {
                            musicRef.current.play()
                          } else {
                            musicRef.current?.pause()
                          }
                        }}
                        className="absolute top-4 right-4 z-50
                        text-xs text-white/50 hover:text-pink-300"
                        >
                          🎶
                          </button>
                          
                          <div className="absolute top-4 left-4 text-white/60 text-xs">
                          </div>
                          
                          <div className="absolute top-4 right-4 text-pink-200 text-xs">
                          </div>
                          
                          <div
                          className={`absolute inset-0 transition-all duration-1000
                            ${
                              timeMode === 'morning'
                              ? 'bg-gradient-to-br from-pink-200/30 via-orange-100/20 to-sky-200/20'
                              : timeMode === 'day'
                              ? 'bg-gradient-to-br from-sky-300/20 via-pink-100/10 to-white/10'
                              : timeMode === 'evening'
                              ? 'bg-gradient-to-br from-pink-500/20 via-purple-600/30 to-black'
                              
                              : timeMode === 'dreamy'
                              ? 'bg-gradient-to-br from-fuchsia-900/40 via-indigo-950/50 to-black'
                              : 'bg-gradient-to-br from-[#120018] via-[#1d0036] to-black'
                              }`}
                              />

{/* 🌌 galaxy glow */}
      {timeMode === 'dreamy' && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle,#ff4fd822,transparent_70%)] animate-pulse"
          />
          
          <div className="absolute inset-0 backdrop-blur-[2px]"
          />
          </div>
        )}
      <div
      className="absolute inset-0 overflow-hidden pointer-events-none transition-transform duration-300">
        {/* nebula */}
        <div className="absolute w-[500px] h-[500px]
        bg-pink-500/20 blur-3xl rounded-full
        top-[-120px] left-[-100px]
        animate-pulse" />

      <div className="absolute w-[400px] h-[400px]
      bg-purple-500/20 blur-3xl rounded-full
      bottom-[-100px] right-[-80px]
      animate-pulse" />
      
      {/* stars */}
      {Array.from({
        length:
          timeMode === 'night'
            ? 30
            : timeMode === 'dreamy'
            ? 50
            : 12
      }).map((_, i) => (
       
        <div
        key={i}
        className="absolute bg-white rounded-full opacity-70 animate-pulse"
        style={{
        width: `${Math.random() * 3 + 1}px`,
        height: `${Math.random() * 3 + 1}px`,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        animationDuration: `${2 + Math.random() * 4}s`,
      }}
    />
  ))}


{Array.from({ length: 4 }).map((_, i) => (
  <div
    key={`shooting-${i}`}
    className="absolute w-[140px] h-[2px]
    bg-gradient-to-r from-white to-transparent
    opacity-40 rotate-[-25deg]"
    style={{
      top: `${Math.random() * 60}%`,
      left: `${Math.random() * 100}%`,
      animation: `shoot 6s linear infinite`,
      animationDelay: `${i * 2}s`,
    }}
  />
))}

</div>
      <div className="absolute inset-0 opacity-20 blur-2xl pointer-events-none">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
          key={i}
          className="absolute w-[300px] h-[300px] bg-pink-400/30 rounded-full animate-pulse"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            transform: "translate(-50%, -50%)",
            animationDuration: `${3 + Math.random() * 4}s`,
          }}
          />
          ))}
    </div>
      <div className="absolute inset-0 pointer-events-none z-30">
        {cinematic && (
          <>
           <div className="absolute inset-0 bg-black/40 animate-pulse" />
           <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />
           <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_40%,black)]" />
          </>
      )}
      </div>

      <div
      className={`relative w-[260px] h-[400px] z-[15]
        transition-all duration-700
        ${cinematic ? "scale-110 rotate-1" : ""}`}>

        {/* 🫙 jar */}
        <div
        className={`absolute inset-0 rounded-[90px]
          bg-white/5 backdrop-blur-3xl border border-white/20
          transition-all duration-700
          ${crack ? "scale-110 rotate-2 opacity-70" : ""}`}
          
          style={{
            boxShadow: `0 0 ${glowIntensity}px rgba(236,72,153,0.35)`
            }}
            >

          {flash && (
            <div className="absolute inset-0 rounded-[90px] bg-pink-300/30 blur-2xl animate-pulse" />
          )}

          {/* text */}
          <div className="absolute -top-28 w-full text-center z-20 pointer-events-none">
            <div className="text-pink-200 text-sm animate-pulse">
              for someone special 💗
            </div>
            <div className="text-white text-xl font-semibold mt-1">
              a jar full of feelings ✨
              
              <div className="text-[10px] text-white/40 mt-2">
                {timeMode === 'morning' && ' soft morning'}
                {timeMode === 'day' && ' daylight glow'}
                {timeMode === 'evening' && ' evening romance'}
                {timeMode === 'night' && ' starry night'}
                {timeMode === 'dreamy' && ' dreamy 2AM mode'}
              </div>
            </div>
          </div>

          {/* stars */}
          <div className="absolute inset-0 overflow-hidden rounded-[90px]">
            {stars.map((s) => {
              const locked = openedStars.includes(s.id)

              return (
                <div
                  key={s.id}
                  onClick={() => openStar(s.id)}
                  className="absolute cursor-pointer transition-all duration-200 hover:scale-150 hover:rotate-12"
                  style={{
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    fontSize: s.size,
                    color: locked
                    ? '#ffd36e'
                    : rareOpen
                    ? '#ffe066'
                    : 'rgba(255,255,255,0.9)',
                    textShadow: locked
                      ? '0 0 18px #ff9ecb'
                      : '0 0 6px rgba(255,255,255,0.4)',
                    transform: burst
                      ? `translate(${(s.x - 50) * 6}px, ${(s.y - 50) * 6}px) scale(1.3)`
                      : "translate(0,0)",
                    transition: "transform 1.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s"
                  }}
                >
                  ✦
                </div>
              )
            })}
          </div>

          {/* jar lid */}
          <div
            onClick={openJar}
            className={`absolute -top-10 left-1/2 -translate-x-1/2 w-[180px] h-[60px]
            bg-white/20 rounded-2xl cursor-pointer
            hover:scale-105 active:scale-95 transition
            ${shake ? "animate-bounce" : ""}`}
          />
        </div>
      </div>

{showAdmin && (
  <div className="absolute right-4 top-16 z-50
    w-[220px]
    rounded-2xl
    border border-white/20
    bg-black/60
    backdrop-blur-xl
    p-4
    text-white">

    <div className="text-sm font-semibold mb-3 text-pink-200">
      🎮 Admin Panel
      
      <div className="mt-3">
        <input
        value={newMessage}
        onChange={(e) => setNewMessage(e.target.value)}
        placeholder="new message..."
        className="w-full p-2 text-xs rounded bg-white/10"
      />
      
      <button
      onClick={addMessage}
      className="w-full mt-2 text-xs bg-pink-500/30 p-2 rounded-xl"
      >
        + Add Message
        </button>
        </div>
        </div>


    {/* toggle */}
    <button
      onClick={() => setAdminMode(!adminMode)}
      className="w-full mb-2 rounded-xl bg-pink-500/20 p-2 text-xs hover:bg-pink-500/30"
    >
      {adminMode ? "Disable Admin" : "Enable Admin"}
    </button>

    {/* add xp */}
    <button
      onClick={() => setXp(prev => prev + 50)}
      className="w-full mb-2 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      +50 XP
    </button>

    {/* level up */}
    <button
      onClick={() => setLevel(prev => prev + 1)}
      className="w-full mb-2 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      Force Level Up
    </button>

    {/* reset */}
    <button
      onClick={() => {
        localStorage.clear()

        setXp(0)
        setLevel(1)
        setOpenedStars([])
        setUsedMessages([])
        setCollected([])
        setTodayOpened(false)

        window.location.reload()
      }}
      className="w-full rounded-xl bg-red-500/20 p-2 text-xs hover:bg-red-500/30"
    >
      Reset Progress
    </button>

    {/* stats */}
    <div className="mt-4 text-[10px] text-white/50 space-y-1">
      <div>XP: {xp}</div>
      <div>Level: {level}</div>
      <div>Opened: {openedStars.length}</div>
    </div>
  </div>
)}

{settingsOpen && (
  <div className="absolute left-4 top-16 z-50
    w-[240px]
    rounded-2xl
    border border-white/20
    bg-black/60
    backdrop-blur-xl
    p-4
    text-white">

    <div className="text-sm font-semibold mb-4 text-purple-200">
      🎬 Cinematic Settings
    </div>

    {/* FLASH */}
    <button
      onClick={() => setEnableFlash(!enableFlash)}
      className="w-full mb-2 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      Flash: {enableFlash ? "ON" : "OFF"}
    </button>

    {/* BURST */}
    <button
      onClick={() => setEnableBurst(!enableBurst)}
      className="w-full mb-2 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      Burst: {enableBurst ? "ON" : "OFF"}
    </button>

    {/* CINEMATIC */}
    <button
      onClick={() => setEnableCinematic(!enableCinematic)}
      className="w-full mb-2 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      Cinematic: {enableCinematic ? "ON" : "OFF"}
    </button>

    {/* SOUND */}
    <button
      onClick={() => setEnableSound(!enableSound)}
      className="w-full mb-4 rounded-xl bg-white/10 p-2 text-xs hover:bg-white/20"
    >
      Sound: {enableSound ? "ON" : "OFF"}
    </button>

    {/* GLOW */}
    <div className="text-[10px] text-white/50 mb-1">
      Glow Intensity
    </div>

    <input
      type="range"
      min="0"
      max="100"
      value={glowIntensity}
      onChange={(e) => setGlowIntensity(Number(e.target.value))}
      className="w-full"
    />
  </div>
)}

{showBook && (
  <div className="fixed inset-0 z-50
    flex items-center justify-center
    bg-black/70 backdrop-blur-xl">

    <div className="w-[90%] max-w-[500px]
      max-h-[80vh]
      overflow-y-auto
      rounded-3xl
      border border-white/20
      bg-black/60
      p-6 text-white">

      {/* top */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-xl font-semibold text-pink-200">
          📖 Memories
        </div>

        <button
          onClick={() => setShowBook(false)}
          className="text-white/50 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* empty */}
      {collected.length === 0 && (
        <div className="text-white/40 text-sm text-center py-10">
          ยังไม่มีความทรงจำถูกเก็บไว้ 💭
        </div>
      )}

      {/* messages */}
<div className="space-y-3">
  {collected.map((item, i) => (
    <div
      key={i}
      className="rounded-2xl
      border border-white/10
      bg-white/5
      p-4 text-sm
      text-pink-100"
    >
      <div>{item.msg}</div>

      <div className="text-[10px] text-white/30 mt-2">
        {new Date(item.date).toLocaleDateString()}
      </div>
    </div>
  ))}
</div>
      </div>
    </div>
)}

{showSecret && (
  <div className="fixed inset-0 z-50
    flex items-center justify-center
    bg-black/80 backdrop-blur-xl">

    <div className="w-[90%] max-w-[600px]
      rounded-3xl
      border border-pink-300/20
      bg-gradient-to-b from-pink-200/10 to-black/40
      p-8 text-white relative overflow-hidden">

      {/* glow */}
      <div className="absolute inset-0
        bg-[radial-gradient(circle_at_top,#ff4fd833,transparent_70%)]
        pointer-events-none"
      />

      {/* close */}
      <button
        onClick={() => setShowSecret(false)}
        className="absolute top-4 right-4
        text-white/50 hover:text-white"
      >
        ✕
      </button>

      {/* title */}
      <div className="text-center mb-6">
        <div className="text-4xl mb-2">💌</div>

        <div className="text-2xl font-semibold text-pink-200">
          Secret Letter
        </div>

        <div className="text-white/40 text-sm mt-2">
          unlocked with love 🪄
        </div>
      </div>

      {/* content */}
      <div className="space-y-4 text-pink-50 leading-relaxed text-sm">

        <p>
          ถึงมดที่รักของเค้า🤍
        </p>

        <p>
            จริงๆ เค้าตั้งใจทำเว็บนี้ขึ้นมา
          เพื่อทำอะไรเล็กๆน้อยๆให้เธอ
          ในวันที่เหนื่อย วันที่ไม่โอเค
          หรือในวันที่อยากให้ยิ้ม
        </p>

        <p>
            ต่อให้วันนึงอะไรหลายอย่างจะวุ่นวาย
          ก็อยากให้เธอรู้ว่า
          ยังมีคนคอยมองเธอเป็นดาวดวงนึงเสมอ 
        </p>

        <p>
          ขอบคุณที่เกิดมาให้เค้ารักนะ 🌍🤍
        </p>

      </div>
    </div>
  </div>
)}

      {/* 💬 message */}
      {fullMessage && (
        <div
          onClick={() => setFullMessage(null)}
          className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-xl z-50"
        >
          <div className="text-white text-lg text-center px-8 py-6
            rounded-2xl bg-white/10 border border-white/20">
            {message}
            <span className="animate-pulse">|</span>
          </div>
        </div>
      )}

      <div className="absolute bottom-10 w-full text-center text-white/40 text-xs ">
      เปิดได้ 1 ดวงต่อวันนะสุดหล่อ
      </div>
      <div className="absolute bottom-15 w-full text-center text-white/40 text-xs ">
      มีดาวพิเศษด้วยนะ เจอแล้วอย่าลืมแคปเก็บไว้ละ (⭐)
      </div>
    </div>
  )
}           