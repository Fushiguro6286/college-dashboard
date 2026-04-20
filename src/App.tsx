import { Fragment, createContext, useContext, useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import type { User as FirebaseUser } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { auth, db } from './firebase'
import heroImg from './assets/hero.png'
import './App.css'

type User = {
  name: string
  email: string
}

type Complaint = {
  id: number
  category: string
  urgency: string
  status: string
  anonymous: boolean
  description: string
}

type Task = {
  id: number
  title: string
  due: string
  done: boolean
}

const navItems = ['Home', 'Features', 'Modules', 'Campus Life', 'FAQs']

const modules = [
  {
    name: 'Mess',
    path: '/mess',
    metric: 'QR ready',
    copy: 'Opt in, scan once, view today menu, and share feedback.',
    detail: 'Short-lived QR meal access with live menu visibility for breakfast, lunch, snacks, and dinner.',
  },
  {
    name: 'Attendance',
    path: '/attendance',
    metric: '89%',
    copy: 'Synced records with low attendance alerts.',
    detail: 'A clear attendance cockpit with risk warnings, QR simulation, and suspicious activity checks.',
  },
  {
    name: 'Complaints',
    path: '/complaints',
    metric: '3 live',
    copy: 'Track every issue until it is resolved.',
    detail: 'Raise hostel issues with urgency, category, optional anonymity, and transparent progress state.',
  },
  {
    name: 'Booking',
    path: '/booking',
    metric: '12 slots',
    copy: 'Reserve grounds without double booking.',
    detail: 'Availability-first sports booking with team names, locked slots, and collision prevention.',
  },
  {
    name: 'Planner',
    path: '/planner',
    metric: '7 tasks',
    copy: 'Study blocks that recover missed work.',
    detail: 'A lightweight study operating system that tracks tasks, productivity, and recovery suggestions.',
  },
]

const features = [
  {
    eyebrow: 'Mess System',
    title: 'Meals without queues or confusion.',
    copy: 'Students opt in for each meal, generate short-lived QR access, and leave feedback once the scan is complete.',
    points: ['User ID plus date plus meal type', 'Expiring QR simulation', 'Rating and comments after meal'],
    visual: 'qr',
  },
  {
    eyebrow: 'Complaint System',
    title: 'Every issue gets a visible path.',
    copy: 'Complaints carry category, urgency, optional anonymity, image-ready evidence, and status tracking.',
    points: ['Pending to in progress to resolved', 'Urgency labels', 'Anonymous submission'],
    visual: 'pipeline',
  },
  {
    eyebrow: 'Attendance',
    title: 'Attendance that students can trust.',
    copy: 'Mark presence through a clean action flow, surface percentage clearly, and warn early when the trend drops.',
    points: ['Button or QR simulation', 'Low attendance warning', 'Suspicious activity signal'],
    visual: 'ring',
  },
  {
    eyebrow: 'Ground Booking',
    title: 'Fair slots for every team.',
    copy: 'Availability is visible before booking, and claimed slots are locked to prevent accidental overlap.',
    points: ['Time slot inventory', 'Double booking prevention', 'Team booking support'],
    visual: 'slots',
  },
  {
    eyebrow: 'Study Planner',
    title: 'A planner that catches up with you.',
    copy: 'Missed work rolls forward, completed work lifts productivity, and suggestions stay calm and useful.',
    points: ['Auto-reschedule missed tasks', 'Productivity tracking', 'Smart suggestions'],
    visual: 'planner',
  },
]

const companyItems = [
  {
    name: 'Google',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z'/></svg>`,
  },
  {
    name: 'Microsoft',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zM24 11.4H12.6V0H24v11.4z'/></svg>`,
  },
  {
    name: 'OpenAI',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.896zm16.597 3.855l-5.843-3.369 2.02-1.168a.076.076 0 0 1 .071 0l4.83 2.786a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.402-.676zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z'/></svg>`,
  },
  {
    name: 'Meta',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.767.665-1.41 1.519-2.062 2.605-.588-.853-1.2-1.58-1.86-2.134C9.1 4.5 8.034 4.03 6.915 4.03zm.033 2.26c.87 0 1.737.548 2.568 1.281.641.568 1.242 1.313 1.999 2.425l-1.033 1.8c-.73 1.267-1.336 2.21-1.907 2.97-.943 1.25-1.655 1.81-2.627 1.81-.95 0-1.578-.4-2.022-1.153a4.4 4.4 0 0 1-.436-1.408 8.168 8.168 0 0 1-.155-1.582c0-2.256.606-4.484 1.62-5.96.682-.998 1.498-1.183 1.993-1.183zm9.005.468c1.538 0 2.927 1.107 3.952 2.75 1.254 1.98 1.842 4.458 1.842 6.861 0 1.405-.253 2.257-.69 2.765-.244.284-.54.45-.94.45-.419 0-.934-.171-1.613-.789-.578-.543-1.378-1.69-2.143-2.979l-2.108-3.518c.713-1.17 1.42-2.078 2.1-2.682.663-.59 1.2-.858 1.6-.858z'/></svg>`,
  },
  {
    name: 'Amazon',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M.045 18.02c.072-.116.187-.124.348-.022 3.636 2.11 7.594 3.166 11.87 3.166 2.852 0 5.668-.533 8.447-1.595l.315-.14c.138-.06.234-.1.293-.13.226-.088.39-.046.525.13.12.174.09.336-.12.48-.256.19-.6.41-1.006.654-1.244.743-2.64 1.316-4.185 1.726a17.617 17.617 0 0 1-10.951-.577 17.88 17.88 0 0 1-5.43-3.35c-.1-.074-.151-.15-.151-.22 0-.047.021-.09.045-.13zm6.565-6.218c0-1.005.247-1.863.743-2.577.495-.71 1.17-1.25 2.04-1.615.796-.335 1.756-.575 2.912-.72l1.368-.167v-.496c0-.767-.096-1.3-.29-1.592-.378-.6-1.044-.9-1.998-.9-.376 0-.72.07-1.03.21-.313.14-.558.34-.738.6-.18.26-.27.56-.27.9v.06H7.23v-.06c0-.75.22-1.4.66-1.95.44-.55 1.04-.97 1.8-1.26.76-.29 1.6-.44 2.52-.44 1.56 0 2.72.38 3.48 1.14.76.76 1.14 1.9 1.14 3.42v6.48h-2.1v-1.44h-.06c-.26.5-.64.9-1.14 1.2-.5.3-1.08.45-1.74.45-.96 0-1.74-.28-2.34-.84-.6-.56-.9-1.3-.9-2.22zm2.16-.24c0 .48.14.86.42 1.14.28.28.66.42 1.14.42.66 0 1.2-.22 1.62-.66.42-.44.63-1.02.63-1.74v-.84l-1.14.12c-.84.1-1.46.3-1.86.6-.4.3-.6.72-.6 1.26zm9.162 5.38c.14-.14.3-.14.48 0 .9.78 1.9 1.38 3 1.8 1.1.42 2.26.63 3.48.63.9 0 1.74-.12 2.52-.36.78-.24 1.44-.6 1.98-1.08.54-.48.81-1.08.81-1.8 0-.6-.18-1.08-.54-1.44-.36-.36-.84-.54-1.44-.54-.48 0-.9.12-1.26.36-.36.24-.54.6-.54 1.08 0 .36.12.66.36.9.24.24.54.36.9.36.24 0 .42-.06.54-.18.12-.12.18-.3.18-.54 0-.12-.06-.24-.18-.36-.12-.12-.18-.24-.18-.36 0-.24.12-.36.36-.36.36 0 .66.18.9.54.24.36.36.78.36 1.26 0 .72-.3 1.32-.9 1.8-.6.48-1.38.72-2.34.72-1.08 0-2.04-.24-2.88-.72-.84-.48-1.56-1.14-2.16-1.98-.06-.12-.06-.24 0-.36z'/></svg>`,
  },
  {
    name: 'Apple',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701z'/></svg>`,
  },
  {
    name: 'NVIDIA',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M9.0005 6.4688v-1.782c.1563-.0117.3125-.0195.4727-.0195C13.9531 4.667 17.0938 8.6016 17.0938 8.6016s-3.3438 4.4063-6.9141 4.4063c-.0625 0-.1211-.0039-.1797-.0078V9.3047c1.8281.2188 2.1953 1.0234 3.293 2.8516l2.4414-2.0547S14.0625 7.5 10.7344 7.5c-.5977 0-1.1563.1016-1.7344.2344zm0-4.4688v1.7578l.4727-.0195C14.5 3.6875 17.9375 7.0625 17.9375 7.0625l1.3125-1.3125S15.5 2.0625 9.4727 2.0625c-.1563 0-.3125.0078-.4727.0195zm0 12.5v1.7578c-4.5703-.3984-7.5-4.2578-7.5-4.2578s3.0625-3.375 7.5-3.7578v1.7578c-1.8281-.2188-3.2578 1.5-3.2578 1.5s1.2578 1.7578 3.2578 2.0v.9999zm0 3.5v1.9375C3.5 19.5 0 14.5 0 14.5s3.5-5.5 9.0005-5.9375v1.9375C4.5 10.9375 1.5 14.5 1.5 14.5s3 4.0625 7.5005 5.0312z'/></svg>`,
  },
  {
    name: 'Adobe',
    logo: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='%23fff' d='M13.966 22.624l-1.69-4.281H8.122l3.892-9.144 5.662 13.425zM8.884 1.376H0v21.248zm6.23 0H24v21.248z'/></svg>`,
  },
]

const todaysMenu = [
  { meal: 'Breakfast', time: '8:00 AM', menu: 'Masala dosa, coconut chutney, boiled eggs, tea' },
  { meal: 'Lunch', time: '1:00 PM', menu: 'Paneer rice bowl, dal tadka, salad, curd' },
  { meal: 'Snacks', time: '5:00 PM', menu: 'Veg sandwich, fruit bowl, cold coffee' },
  { meal: 'Dinner', time: '8:30 PM', menu: 'Chapati, mixed veg, jeera rice, gulab jamun' },
]

const equipmentItems = [
  { name: 'Football', stock: 8 },
  { name: 'Cricket Kit', stock: 4 },
  { name: 'Badminton Set', stock: 6 },
  { name: 'Basketball', stock: 5 },
  { name: 'Training Cones', stock: 20 },
  { name: 'Scoreboard', stock: 2 },
]

const attendanceDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

const attendanceSubjects = [
  { name: 'Data Structures', faculty: 'Prof. Rao', total: 30, present: 27, schedule: ['Monday', 'Wednesday', 'Friday'] },
  { name: 'Operating Systems', faculty: 'Prof. Mehta', total: 28, present: 22, schedule: ['Tuesday', 'Thursday'] },
  { name: 'Database Systems', faculty: 'Prof. Iyer', total: 26, present: 24, schedule: ['Monday', 'Thursday'] },
  { name: 'Computer Networks', faculty: 'Prof. Sen', total: 24, present: 18, schedule: ['Wednesday', 'Friday'] },
]

const terminalLines = [
  'Initializing CampusOS...',
  'Loading Mess Module...',
  'QR Access Ready...',
  'Attendance Synced...',
  'Ground slots protected...',
]

const workflowSteps = [
  {
    label: 'Capture',
    title: 'Every request enters one clean system.',
    copy: 'Meals, complaints, attendance, bookings, and study tasks start as structured actions instead of scattered messages.',
  },
  {
    label: 'Validate',
    title: 'Rules protect the campus workflow.',
    copy: 'QR expiry, one-time attendance, slot conflicts, urgency levels, and task recovery are handled at the interface layer.',
  },
  {
    label: 'Resolve',
    title: 'Students see progress without chasing people.',
    copy: 'Live states, status trails, and dashboards make the platform feel reliable before a backend is even connected.',
  },
]

const initialComplaints: Complaint[] = [
  {
    id: 1401,
    category: 'Maintenance',
    urgency: 'High',
    status: 'In Progress',
    anonymous: false,
    description: 'Water pressure is low on floor 3.',
  },
  {
    id: 1402,
    category: 'Cleanliness',
    urgency: 'Medium',
    status: 'Pending',
    anonymous: true,
    description: 'Common study room needs cleaning.',
  },
]

const initialTasks: Task[] = [
  { id: 1, title: 'Revise DSA graphs', due: 'Tonight', done: false },
  { id: 2, title: 'Submit OS notes', due: 'Tomorrow', done: true },
  { id: 3, title: 'Mock interview block', due: 'Friday', done: false },
]

// ── Auth Context (Firebase) ──────────────────────────────────
type AuthCtx = {
  user: FirebaseUser | null
  loading: boolean
}

const AuthContext = createContext<AuthCtx>({ user: null, loading: true })

function useAuth() {
  return useContext(AuthContext)
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser)
      setLoading(false)
    })
    return unsub
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

/** Helper to read user info from Firebase user (matches old User type shape) */
function getFirebaseUser(fbUser: FirebaseUser | null): User | null {
  if (!fbUser) return null
  return { name: fbUser.displayName || 'Campus User', email: fbUser.email || '' }
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
          <Route path="/mess" element={<Protected><MessPage /></Protected>} />
          <Route path="/attendance" element={<Protected><AttendancePage /></Protected>} />
          <Route path="/booking" element={<Protected><BookingPage /></Protected>} />
          <Route path="/complaints" element={<Protected><ComplaintsPage /></Protected>} />
          <Route path="/planner" element={<Protected><PlannerPage /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

function ScrollToTop() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return null
}

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="auth-loading">Loading…</div>
  return user ? children : <Navigate to="/login" replace />
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="app-shell">
      <DecorativeSlides />
      <Navbar compact />
      {children}
    </main>
  )
}

function Navbar({ compact = false }: { compact?: boolean }) {
  const location = useLocation()
  const onAuthRoute = location.pathname === '/login' || location.pathname === '/register'

  return (
    <header className={`navbar ${compact ? 'navbar-compact' : ''} ${onAuthRoute ? 'navbar-auth' : ''}`}>
      <Link to="/" className="brand" aria-label="Scaler CampusOS home">
        <span className="brand-mark">S</span>
        <span className="brand-text">
          <span className="brand-name">Scaler CampusOS</span>
          {onAuthRoute && <span className="brand-tagline">Student portal</span>}
        </span>
      </Link>
      {!compact && (
        <nav className="nav-links" aria-label="Landing navigation">
          {navItems.map((item) => (
            <a key={item} href={`/#${item.toLowerCase().replace(' ', '-')}`}>
              {item}
            </a>
          ))}
        </nav>
      )}
      {onAuthRoute ? (
        <div className="navbar-actions" role="navigation" aria-label="Authentication">
          <Link to="/" className="nav-text-link">
            Home
          </Link>
          {location.pathname === '/login' ? (
            <Link to="/register" className="navbar-cta-secondary">
              Create account
            </Link>
          ) : (
            <Link to="/login" className="navbar-cta-secondary">
              Sign in
            </Link>
          )}
        </div>
      ) : (
        <Link className="login-link" to="/login">
          Login
        </Link>
      )}
    </header>
  )
}

function LandingPage() {
  useReveal()

  return (
    <main className="landing-page">
      <DecorativeSlides />
      <Navbar />
      <section id="home" className="hero-section reveal">
        <div className="hero-glow" />
        <div className="hero-copy">
          <p className="eyebrow">Smart Hostel Ecosystem</p>
          <h1>Your Campus. One System.</h1>
          <p>
            A polished operating system for hostel life: meal access, attendance, complaints, ground booking, and study planning in one premium student portal.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="primary-action">Launch CampusOS</Link>
            <a href="#modules" className="secondary-action">View Facilities</a>
          </div>
          <div className="hero-proof">
            <span>Production-style UI</span>
            <span>Real campus workflows</span>
            <span>Built with React</span>
          </div>
        </div>
        <TerminalPanel />
      </section>
      <StatsSection />
      <CompanyMarquee />
      <WorkflowSection />
      <ModulesShowcase />
      <FeatureStory />
      <CampusLife />
      <Faqs />
    </main>
  )
}

function TerminalPanel() {
  const [lineIndex, setLineIndex] = useState(0)
  const [text, setText] = useState('')
  const [activeTab, setActiveTab] = useState(0)

  useEffect(() => {
    const current = terminalLines[lineIndex]
    if (text.length < current.length) {
      const typing = window.setTimeout(() => setText(current.slice(0, text.length + 1)), 45)
      return () => window.clearTimeout(typing)
    }
    const next = window.setTimeout(() => {
      setLineIndex((lineIndex + 1) % terminalLines.length)
      setText('')
    }, 1100)
    return () => window.clearTimeout(next)
  }, [lineIndex, text])

  const tabs = ['Mess', 'Attend', 'Issues', 'Ground']

  const tabContent = [
    // Mess
    <>
      <div className="console-panel-head">
        <div>
          <span>Today</span>
          <strong>Dinner Access</strong>
        </div>
        <b>Ready</b>
      </div>
      <div className="console-progress"><span style={{ width: '78%' }} /></div>
      <div className="console-row"><span>QR window</span><strong>10 min</strong></div>
      <div className="console-row"><span>Menu</span><strong>Chapati meal</strong></div>
    </>,
    // Attend
    <>
      <div className="console-panel-head">
        <div>
          <span>Overall</span>
          <strong>Attendance</strong>
        </div>
        <b style={{ borderColor: 'rgba(245,158,11,0.3)', background: 'rgba(245,158,11,0.08)', color: '#F59E0B' }}>89%</b>
      </div>
      <div className="console-progress"><span style={{ width: '89%', background: 'linear-gradient(90deg,#F59E0B,#FF2E93)' }} /></div>
      <div className="console-row"><span>DSA</span><strong>92%</strong></div>
      <div className="console-row"><span>OS</span><strong>78% ⚠️</strong></div>
    </>,
    // Issues
    <>
      <div className="console-panel-head">
        <div>
          <span>Active</span>
          <strong>Complaints</strong>
        </div>
        <b style={{ borderColor: 'rgba(139,92,246,0.3)', background: 'rgba(139,92,246,0.08)', color: '#8B5CF6' }}>2 open</b>
      </div>
      <div className="console-progress"><span style={{ width: '40%', background: 'linear-gradient(90deg,#8B5CF6,#FF2E93)' }} /></div>
      <div className="console-row"><span>#1401 Water pressure</span><strong>In Progress</strong></div>
      <div className="console-row"><span>#1402 Study room</span><strong>Pending</strong></div>
    </>,
    // Ground
    <>
      <div className="console-panel-head">
        <div>
          <span>Today</span>
          <strong>Ground Slots</strong>
        </div>
        <b style={{ borderColor: 'rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.08)', color: '#10B981' }}>12 free</b>
      </div>
      <div className="console-progress"><span style={{ width: '55%', background: 'linear-gradient(90deg,#10B981,#3B82F6)' }} /></div>
      <div className="console-row"><span>5 PM Cricket</span><strong>Available</strong></div>
      <div className="console-row"><span>6 PM Football</span><strong>Booked</strong></div>
    </>,
  ]

  return (
    <aside className="terminal-card product-console" aria-label="CampusOS product console">
      <div className="terminal-header">
        <span /><span /><span />
        <b>CampusOS Live</b>
      </div>
      <div className="console-metrics">
        <article>
          <span>Meal QR</span>
          <strong>Active</strong>
        </article>
        <article>
          <span>Attendance</span>
          <strong>89%</strong>
        </article>
        <article>
          <span>Complaints</span>
          <strong>2 open</strong>
        </article>
      </div>
      <div className="console-workspace">
        <div className="console-sidebar">
          {tabs.map((item, index) => (
            <span
              key={item}
              className={index === activeTab ? 'active' : ''}
              onClick={() => setActiveTab(index)}
              style={{ cursor: 'pointer' }}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="console-panel">
          {tabContent[activeTab]}
        </div>
      </div>
      <div className="terminal-grid">
        <img className="hero-chip" src={heroImg} alt="Abstract CampusOS system layer" />
        <div>
          {terminalLines.slice(0, lineIndex).map((line) => (
            <p key={line}><span>campus</span> {line}</p>
          ))}
          <p><span>campus</span> {text}<b className="cursor" /></p>
        </div>
      </div>
    </aside>
  )
}

function WorkflowSection() {
  const stepIcons = [
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>,
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>,
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  ]

  return (
    <section className="workflow-section reveal">
      <div className="section-intro">
        <p className="eyebrow">Operating Model</p>
        <h2>Designed like a real campus operations product.</h2>
        <p>CampusOS is organized around clear inputs, system rules, and visible outcomes so the interface feels useful on the first click.</p>
      </div>
      <div className="wf-grid">
        {workflowSteps.map((step, index) => (
          <article className="wf-card" key={step.label}>
            <div className="wf-card-top">
              <div className="wf-icon">{stepIcons[index]}</div>
              <span className="wf-num">0{index + 1}</span>
            </div>
            <span className="wf-label">{step.label}</span>
            <h3 className="wf-title">{step.title}</h3>
            <p className="wf-copy">{step.copy}</p>
            {index < workflowSteps.length - 1 && <div className="wf-connector" />}
          </article>
        ))}
      </div>
    </section>
  )
}

function StatsSection() {
  const stats = [
    ['500+', 'Students'],
    ['200+', 'Meals Served Daily'],
    ['95%', 'Attendance'],
    ['300+', 'Ground Bookings'],
  ]

  return (
    <section className="stats-section reveal">
      {stats.map(([value, label]) => (
        <CounterStat key={label} value={value} label={label} />
      ))}
    </section>
  )
}

function CounterStat({ value, label }: { value: string; label: string }) {
  const target = Number(value.replace(/\D/g, ''))
  const suffix = value.replace(/[0-9]/g, '')
  const [count, setCount] = useState(0)

  useEffect(() => {
    let frame = 0
    const timer = window.setInterval(() => {
      frame += 1
      setCount(Math.round((target * frame) / 32))
      if (frame >= 32) window.clearInterval(timer)
    }, 28)
    return () => window.clearInterval(timer)
  }, [target])

  return (
    <div className="stat">
      <strong>{Math.min(count, target)}{suffix}</strong>
      <span>{label}</span>
    </div>
  )
}

function CompanyMarquee() {
  return (
    <section className="logo-section reveal" aria-label="Company inspiration strip">
      <p>Interface polish inspired by product teams students admire</p>
      <div className="logo-track">
        {[...companyItems, ...companyItems].map((item, index) => (
          <span key={`${item.name}-${index}`} className="company-badge">
            <img src={item.logo} alt={`${item.name} logo`} loading="lazy" />
            {item.name}
          </span>
        ))}
      </div>
    </section>
  )
}

function ModulesShowcase() {
  const icons = [
    // Mess
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" /></svg>,
    // Attendance
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
    // Complaints
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
    // Booking
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
    // Planner
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>,
  ]
  const colors = ['#FF2E93', '#F59E0B', '#8B5CF6', '#10B981', '#3B82F6']

  return (
    <section id="modules" className="modules-showcase reveal">
      <div className="section-intro">
        <p className="eyebrow">Facilities</p>
        <h2>Every campus facility, explained clearly.</h2>
        <p>Instead of hiding the product inside small cards, CampusOS lays every facility down the page with its purpose, action, and live state.</p>
      </div>
      <div className="ms-bento">
        {modules.map((module, index) => (
          <Link to={module.path} className="ms-card" key={module.name}
            style={{ '--ms-color': colors[index] } as React.CSSProperties}>
            <div className="ms-card-top">
              <div className="ms-icon" style={{ background: `${colors[index]}18`, border: `1px solid ${colors[index]}30`, color: colors[index] }}>
                {icons[index]}
              </div>
              <span className="ms-index">0{index + 1}</span>
            </div>
            <div className="ms-card-body">
              <h3 className="ms-name">{module.name}</h3>
              <p className="ms-detail">{module.detail}</p>
            </div>
            <div className="ms-card-foot">
              <span className="ms-metric" style={{ color: colors[index] }}>{module.metric}</span>
              <span className="ms-cta">
                Open
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </div>
            <div className="ms-glow" style={{ background: `radial-gradient(ellipse at 50% 110%, ${colors[index]}25, transparent 65%)` }} />
          </Link>
        ))}
      </div>
    </section>
  )
}

function FeatureStory() {
  return (
    <section id="features" className="feature-story">
      <div className="section-intro reveal">
        <p className="eyebrow">Core Modules</p>
        <h2>Built around the problems students feel every day.</h2>
      </div>
      {features.map((feature) => (
        <article className="feature-row reveal" key={feature.eyebrow}>
          <div>
            <p className="eyebrow">{feature.eyebrow}</p>
            <h3>{feature.title}</h3>
            <p>{feature.copy}</p>
            <ul>
              {feature.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
          <FeatureVisual type={feature.visual} />
        </article>
      ))}
    </section>
  )
}

function FeatureVisual({ type }: { type: string }) {
  if (type === 'qr') {
    return (
      <div className="visual fv-qr">
        <div className="fv-qr-card">
          <div className="fv-qr-header">
            <div className="fv-qr-header-left">
              <span className="fv-qr-badge">🍽️ Mess System</span>
              <strong className="fv-qr-meal">Dinner Pass</strong>
            </div>
            <span className="fv-qr-status">Active</span>
          </div>
          <div className="fv-qr-body">
            <QrCode payload="campus-demo:today:dinner:expires-10m" />
            <div className="fv-qr-timer">
              <span className="fv-qr-timer-dot" />
              Expires in <strong>10 min</strong>
            </div>
          </div>
          <div className="fv-qr-footer">
            <div className="fv-qr-info">
              <span>Student ID</span>
              <strong>#STU-2024</strong>
            </div>
            <div className="fv-qr-info">
              <span>Meal</span>
              <strong>Chapati Set</strong>
            </div>
            <div className="fv-qr-info">
              <span>Date</span>
              <strong>Today</strong>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (type === 'pipeline') {
    const steps = [
      { label: 'Pending', icon: '🕐', desc: 'Complaint received', color: '#F59E0B' },
      { label: 'In Progress', icon: '⚙️', desc: 'Team assigned', color: '#8B5CF6', active: true },
      { label: 'Resolved', icon: '✅', desc: 'Issue closed', color: '#10B981' },
    ]
    return (
      <div className="visual fv-pipeline">
        <div className="fv-pipeline-card">
          <div className="fv-pipeline-head">
            <span className="fv-pipeline-title">Complaint #1402</span>
            <span className="fv-pipeline-cat">Maintenance</span>
          </div>
          <p className="fv-pipeline-desc">Water pressure low on floor 3.</p>
          <div className="fv-pipeline-steps">
            {steps.map((s, i) => (
              <div className={`fv-step ${s.active ? 'fv-step--active' : ''}`} key={s.label}>
                <div className="fv-step-icon" style={{ background: `${s.color}18`, border: `1px solid ${s.color}40`, color: s.color }}>{s.icon}</div>
                {i < steps.length - 1 && <div className="fv-step-line" style={{ background: s.active ? s.color : 'rgba(255,255,255,0.07)' }} />}
                <span className="fv-step-label" style={{ color: s.active ? s.color : undefined }}>{s.label}</span>
                <span className="fv-step-desc">{s.desc}</span>
              </div>
            ))}
          </div>
          <div className="fv-pipeline-urgency">
            <span>Urgency</span>
            <span className="fv-urgency-badge">High</span>
          </div>
        </div>
      </div>
    )
  }

  if (type === 'ring') {
    return (
      <div className="visual fv-ring">
        <div className="fv-ring-card">
          <div className="fv-ring-chart">
            <svg viewBox="0 0 120 120" width="140" height="140">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="url(#ringGrad)" strokeWidth="10"
                strokeDasharray="280" strokeDashoffset="31" strokeLinecap="round"
                transform="rotate(-90 60 60)" />
              <defs>
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FF2E93" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <text x="60" y="56" textAnchor="middle" fill="#e5e7eb" fontSize="20" fontWeight="800">89%</text>
              <text x="60" y="72" textAnchor="middle" fill="#9ca3af" fontSize="8">Overall</text>
            </svg>
          </div>
          <div className="fv-ring-subjects">
            {[
              { name: 'DSA', pct: 92, color: '#10B981' },
              { name: 'OS', pct: 78, color: '#F59E0B' },
              { name: 'DBMS', pct: 95, color: '#3B82F6' },
              { name: 'CN', pct: 71, color: '#FF2E93' },
            ].map(s => (
              <div className="fv-ring-row" key={s.name}>
                <span className="fv-ring-subj">{s.name}</span>
                <div className="fv-ring-bar-wrap">
                  <div className="fv-ring-bar" style={{ width: `${s.pct}%`, background: s.color }} />
                </div>
                <span className="fv-ring-pct" style={{ color: s.color }}>{s.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (type === 'slots') {
    const slots = [
      { time: '4 PM', sport: 'Cricket', status: 'free' },
      { time: '5 PM', sport: 'Football', status: 'booked' },
      { time: '6 PM', sport: 'Basketball', status: 'free' },
      { time: '7 PM', sport: 'Badminton', status: 'free' },
    ]
    return (
      <div className="visual fv-slots">
        <div className="fv-slots-card">
          <div className="fv-slots-head">
            <span className="fv-slots-title">🏟️ Ground Booking</span>
            <span className="fv-slots-date">Today</span>
          </div>
          <div className="fv-slots-grid">
            {slots.map(s => (
              <div className={`fv-slot ${s.status === 'booked' ? 'fv-slot--booked' : 'fv-slot--free'}`} key={s.time}>
                <span className="fv-slot-time">{s.time}</span>
                <span className="fv-slot-sport">{s.sport}</span>
                <span className="fv-slot-badge">{s.status === 'booked' ? 'Booked' : 'Available'}</span>
              </div>
            ))}
          </div>
          <button className="fv-slots-cta">Reserve a Slot →</button>
        </div>
      </div>
    )
  }

  // Planner
  const tasks = [
    { title: 'Revise DSA Graphs', due: 'Tonight', done: false, priority: 'high' },
    { title: 'Submit OS Notes', due: 'Tomorrow', done: true, priority: 'medium' },
    { title: 'Mock Interview Prep', due: 'Friday', done: false, priority: 'high' },
    { title: 'DBMS Assignment', due: 'Saturday', done: false, priority: 'low' },
  ]
  return (
    <div className="visual fv-planner">
      <div className="fv-planner-card">
        <div className="fv-planner-head">
          <span className="fv-planner-title">📋 Study Planner</span>
          <span className="fv-planner-count">3 pending</span>
        </div>
        <div className="fv-planner-progress">
          <div className="fv-planner-bar">
            <div className="fv-planner-fill" style={{ width: '25%' }} />
          </div>
          <span>1 of 4 done</span>
        </div>
        <div className="fv-planner-tasks">
          {tasks.map(t => (
            <div className={`fv-task ${t.done ? 'fv-task--done' : ''}`} key={t.title}>
              <div className={`fv-task-check ${t.done ? 'fv-task-check--done' : ''}`}>
                {t.done && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
              </div>
              <div className="fv-task-info">
                <span className="fv-task-title">{t.title}</span>
                <span className="fv-task-due">Due: {t.due}</span>
              </div>
              <span className={`fv-task-priority fv-task-priority--${t.priority}`}>{t.priority}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function CampusLife() {
  const highlights = [
    { icon: '🍽️', label: 'Smart Mess Access', sub: 'QR-based meal entry' },
    { icon: '📊', label: 'Live Attendance', sub: 'Subject-wise tracking' },
    { icon: '🏟️', label: 'Ground Booking', sub: 'Zero double-booking' },
    { icon: '📋', label: 'Complaint Desk', sub: 'Anonymous & tracked' },
    { icon: '📅', label: 'Study Planner', sub: 'Task recovery built-in' },
    { icon: '🔐', label: 'Secure Sessions', sub: 'Local-first privacy' },
  ]

  return (
    <section id="campus-life" className="campus-life-new reveal">
      <div className="cl-inner">
        <div className="cl-text">
          <p className="eyebrow">Campus Life</p>
          <h2>One rhythm for hostel operations.</h2>
          <p>
            The dashboard keeps admin work quiet in the background while students get direct actions, live state, and fewer counters to visit.
          </p>
          <Link className="primary-action" to="/dashboard">Open Dashboard →</Link>
        </div>
        <div className="cl-grid">
          {highlights.map((h) => (
            <div className="cl-card" key={h.label}>
              <span className="cl-card-icon">{h.icon}</span>
              <strong className="cl-card-label">{h.label}</strong>
              <span className="cl-card-sub">{h.sub}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="cl-orb cl-orb-1" />
      <div className="cl-orb cl-orb-2" />
    </section>
  )
}

function Faqs() {
  const [open, setOpen] = useState<number | null>(0)

  const faqs = [
    ['Does this need a backend?', 'The current build uses local storage for demo-ready sessions and data. It is structured so APIs can replace local state later without changing the UI layer.'],
    ['Can QR codes expire?', 'Yes. The mess module simulates QR payloads with user ID, date, meal type, and a short expiry window. After expiry the QR becomes invalid and a new one must be generated.'],
    ['Is the complaint flow anonymous?', 'Students can submit with or without identity while still seeing status movement from Pending → In Progress → Resolved.'],
    ['Can I use this for a real hostel?', 'The frontend is production-ready. You would need to wire up a backend (Node.js, Firebase, etc.) to replace the local storage layer for real multi-user use.'],
    ['What tech stack does this use?', 'React, TypeScript, React Router, and plain CSS with CSS custom properties. No UI library — every component is hand-crafted.'],
  ]

  return (
    <section id="faqs" className="faqs-new reveal">
      <div className="faqs-inner">
        <div className="faqs-head">
          <p className="eyebrow">FAQs</p>
          <h2>Clear by default.</h2>
          <p>Everything you need to know about CampusOS before you dive in.</p>
        </div>
        <div className="faqs-list">
          {faqs.map(([question, answer], i) => (
            <div className={`faq-item ${open === i ? 'faq-item--open' : ''}`} key={question}>
              <button className="faq-question" onClick={() => setOpen(open === i ? null : i)}>
                <span>{question}</span>
                <span className="faq-chevron">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </span>
              </button>
              {open === i && (
                <p className="faq-answer">{answer}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || 'Campus User')
    const email = String(form.get('email') || '')
    const password = String(form.get('password') || '')

    if (!email.includes('@') || password.length < 6) {
      setError('Use a valid email and a password with at least 6 characters.')
      return
    }

    setLoading(true)
    setError('')
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName: name })
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
      navigate('/dashboard')
    } catch (err: any) {
      console.error('Auth error:', err)
      let msg = 'Authentication failed. Please try again.'
      
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Invalid email or password. Please check your credentials.'
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered. Please sign in instead.'
      } else if (err.code === 'auth/weak-password') {
        msg = 'Password is too weak. Please use at least 6 characters.'
      } else if (err.code === 'auth/invalid-email') {
        msg = 'Please enter a valid email address.'
      } else if (err.message) {
        msg = err.message.replace('Firebase: ', '').replace(/\(auth\/.*\)/, '').trim()
      }
      
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const modules = ['Mess System', 'Attendance', 'Complaints', 'Ground Booking', 'Study Planner']

  return (
    <div className="auth-fullscreen">
      {/* Left showcase panel */}
      <div className="auth-left">
        <div className="auth-left-inner">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-dot" />
            Scaler CampusOS
          </Link>

          <div className="auth-left-content">
            <p className="auth-left-eyebrow">Trusted by 500+ students</p>
            <h2 className="auth-left-heading">
              One system.<br />Every campus need.
            </h2>
            <p className="auth-left-sub">
              Manage meals, attendance, complaints, ground bookings and study plans — all from a single calm dashboard.
            </p>

            <div className="auth-module-list">
              {modules.map((m, i) => (
                <div className="auth-module-item" key={m} style={{ animationDelay: `${i * 0.1}s` }}>
                  <span className="auth-module-dot" />
                  {m}
                </div>
              ))}
            </div>
          </div>

          <div className="auth-left-stats">
            <div className="auth-stat">
              <strong>500+</strong>
              <span>Students</span>
            </div>
            <div className="auth-stat">
              <strong>95%</strong>
              <span>Attendance rate</span>
            </div>
            <div className="auth-stat">
              <strong>200+</strong>
              <span>Daily meals</span>
            </div>
          </div>
        </div>

        {/* Decorative glow orbs */}
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      {/* Right form panel */}
      <div className="auth-right">
        <div className="auth-form-card">
          <div className="auth-form-header">
            <div className="auth-form-icon">
              {mode === 'login' ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              )}
            </div>
            <div>
              <p className="auth-form-eyebrow">{mode === 'login' ? 'Welcome back' : 'Get started'}</p>
              <h1 className="auth-form-title">{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
            </div>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <div className="auth-field-group">
                <label className="auth-label">Full Name</label>
                <div className="auth-input-wrap">
                  <svg className="auth-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                  </svg>
                  <input name="name" type="text" placeholder="Your full name" required className="auth-input" />
                </div>
              </div>
            )}

            <div className="auth-field-group">
              <label className="auth-label">Email Address</label>
              <div className="auth-input-wrap">
                <svg className="auth-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <input name="email" type="email" placeholder="you@campus.edu" required className="auth-input" />
              </div>
            </div>

            <div className="auth-field-group">
              <div className="auth-label-row">
                <label className="auth-label">Password</label>
                {mode === 'login' && <span className="auth-forgot">Forgot password?</span>}
              </div>
              <div className="auth-input-wrap">
                <svg className="auth-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input name="password" type={showPass ? 'text' : 'password'} placeholder="Min. 6 characters" required minLength={6} className="auth-input auth-input-pass" />
                <button type="button" className="auth-pass-toggle" onClick={() => setShowPass(p => !p)} tabIndex={-1}>
                  {showPass ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="auth-error">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {error}
              </div>
            )}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? (
                <span className="auth-spinner" />
              ) : (
                <>
                  {mode === 'login' ? 'Sign in to CampusOS' : 'Create my account'}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>

          <p className="auth-switch-text">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <Link to={mode === 'login' ? '/register' : '/login'} className="auth-switch-link">
              {mode === 'login' ? 'Register here' : 'Sign in'}
            </Link>
          </p>

          <p className="auth-terms">
            By continuing, you agree to CampusOS{' '}
            <span className="auth-terms-link">Terms of Service</span> and{' '}
            <span className="auth-terms-link">Privacy Policy</span>.
          </p>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const { user: fbUser } = useAuth()
  const user = getFirebaseUser(fbUser)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const dashModules = [
    {
      name: 'Mess',
      path: '/mess',
      metric: 'QR Ready',
      metricSub: 'Lunch active',
      status: 'active',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </svg>
      ),
      detail: 'Opt in, generate QR, scan at counter.',
      color: '#FF2E93',
    },
    {
      name: 'Attendance',
      path: '/attendance',
      metric: '89%',
      metricSub: '3 subjects at risk',
      status: 'warning',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      detail: 'Track subject-wise records and alerts.',
      color: '#F59E0B',
    },
    {
      name: 'Complaints',
      path: '/complaints',
      metric: '3 Live',
      metricSub: '1 in progress',
      status: 'live',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
      detail: 'Raise and track hostel issues.',
      color: '#8B5CF6',
    },
    {
      name: 'Booking',
      path: '/booking',
      metric: '12 Slots',
      metricSub: 'Next: 4 PM free',
      status: 'active',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
      detail: 'Reserve sports grounds without clashes.',
      color: '#10B981',
    },
    {
      name: 'Planner',
      path: '/planner',
      metric: '7 Tasks',
      metricSub: '2 due today',
      status: 'pending',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      ),
      detail: 'Manage tasks and track productivity.',
      color: '#3B82F6',
    },
  ]

  const activity = [
    { label: 'Mess QR generated', time: '12:02 PM', type: 'mess' },
    { label: 'Attendance marked — DSA', time: '10:15 AM', type: 'attendance' },
    { label: 'Complaint #3 moved to In Progress', time: 'Yesterday', type: 'complaint' },
    { label: 'Ground booked — 5 PM slot', time: 'Yesterday', type: 'booking' },
  ]

  return (
    <div className="db-shell">
      {/* Sidebar */}
      <aside className="db-sidebar">
        <Link to="/" className="db-logo">
          <span className="db-logo-dot" />
          <span>CampusOS</span>
        </Link>

        <nav className="db-nav">
          <p className="db-nav-label">Modules</p>
          {dashModules.map((m) => (
            <Link to={m.path} className="db-nav-item" key={m.name}>
              <span className="db-nav-icon" style={{ color: m.color }}>{m.icon}</span>
              <span>{m.name}</span>
            </Link>
          ))}
        </nav>

        <div className="db-sidebar-footer">
          <div className="db-user-chip">
            <div className="db-avatar">{(user?.name?.[0] || 'S').toUpperCase()}</div>
            <div className="db-user-info">
              <strong>{user?.name?.split(' ')[0] || 'Student'}</strong>
              <span>{user?.email || 'campus@edu.in'}</span>
            </div>
          </div>
          <button className="db-logout" onClick={() => { signOut(auth); window.location.href = '/login' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="db-main">
        {/* Top bar */}
        <header className="db-topbar">
          <div className="db-topbar-left">
            <h2 className="db-topbar-title">Dashboard</h2>
            <span className="db-topbar-date">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="db-topbar-right">
            <div className="db-status-pill">
              <span className="db-status-dot" />
              All systems operational
            </div>
          </div>
        </header>

        <div className="db-content">
          {/* Hero greeting */}
          <div className="db-hero">
            <div className="db-hero-text">
              <p className="db-hero-eyebrow">{greeting}</p>
              <h1 className="db-hero-name">{user?.name?.split(' ')[0] || 'Student'} <span className="db-hero-wave">👋</span></h1>
              <p className="db-hero-sub">Here's your campus overview for today. Everything is synced and ready.</p>
            </div>
            <div className="db-hero-stats">
              <div className="db-hero-stat">
                <strong>94%</strong>
                <span>Campus Health</span>
              </div>
              <div className="db-hero-stat">
                <strong>5</strong>
                <span>Modules Active</span>
              </div>
              <div className="db-hero-stat db-hero-stat--accent">
                <strong>2</strong>
                <span>Tasks Due Today</span>
              </div>
            </div>
            <div className="db-hero-orb db-hero-orb-1" />
            <div className="db-hero-orb db-hero-orb-2" />
          </div>

          {/* Module grid */}
          <div className="db-section">
            <div className="db-section-head">
              <h3 className="db-section-title">Your Modules</h3>
              <span className="db-section-count">{dashModules.length} active</span>
            </div>
            <div className="db-modules-grid">
              {dashModules.map((m, i) => (
                <Link to={m.path} className="db-module-card" key={m.name} style={{ '--card-color': m.color, animationDelay: `${i * 0.07}s` } as React.CSSProperties}>
                  <div className="db-module-top">
                    <div className="db-module-icon" style={{ background: `${m.color}18`, border: `1px solid ${m.color}30`, color: m.color }}>
                      {m.icon}
                    </div>
                    <span className={`db-module-badge db-module-badge--${m.status}`}>
                      {m.status === 'active' ? 'Active' : m.status === 'warning' ? 'Warning' : m.status === 'live' ? 'Live' : 'Pending'}
                    </span>
                  </div>
                  <div className="db-module-body">
                    <h4 className="db-module-name">{m.name}</h4>
                    <p className="db-module-detail">{m.detail}</p>
                  </div>
                  <div className="db-module-foot">
                    <div>
                      <strong className="db-module-metric" style={{ color: m.color }}>{m.metric}</strong>
                      <span className="db-module-sub">{m.metricSub}</span>
                    </div>
                    <span className="db-module-arrow">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                      </svg>
                    </span>
                  </div>
                  <div className="db-module-glow" style={{ background: `radial-gradient(circle at 50% 100%, ${m.color}22, transparent 70%)` }} />
                </Link>
              ))}
            </div>
          </div>

          {/* Bottom row: activity + quick stats */}
          <div className="db-bottom-row">
            {/* Recent activity */}
            <div className="db-activity-card">
              <div className="db-section-head">
                <h3 className="db-section-title">Recent Activity</h3>
                <span className="db-section-count">Today</span>
              </div>
              <div className="db-activity-list">
                {activity.map((a, i) => (
                  <div className="db-activity-item" key={i}>
                    <div className={`db-activity-dot db-activity-dot--${a.type}`} />
                    <div className="db-activity-info">
                      <span className="db-activity-label">{a.label}</span>
                      <span className="db-activity-time">{a.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick stats */}
            <div className="db-quick-stats">
              <div className="db-section-head">
                <h3 className="db-section-title">Quick Stats</h3>
              </div>
              <div className="db-qs-list">
                <div className="db-qs-item">
                  <span className="db-qs-label">Meals this week</span>
                  <div className="db-qs-bar-wrap">
                    <div className="db-qs-bar" style={{ width: '78%', background: '#FF2E93' }} />
                  </div>
                  <span className="db-qs-val">14 / 18</span>
                </div>
                <div className="db-qs-item">
                  <span className="db-qs-label">Overall attendance</span>
                  <div className="db-qs-bar-wrap">
                    <div className="db-qs-bar" style={{ width: '89%', background: '#F59E0B' }} />
                  </div>
                  <span className="db-qs-val">89%</span>
                </div>
                <div className="db-qs-item">
                  <span className="db-qs-label">Tasks completed</span>
                  <div className="db-qs-bar-wrap">
                    <div className="db-qs-bar" style={{ width: '60%', background: '#3B82F6' }} />
                  </div>
                  <span className="db-qs-val">9 / 15</span>
                </div>
                <div className="db-qs-item">
                  <span className="db-qs-label">Complaints resolved</span>
                  <div className="db-qs-bar-wrap">
                    <div className="db-qs-bar" style={{ width: '66%', background: '#8B5CF6' }} />
                  </div>
                  <span className="db-qs-val">2 / 3</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MessPage() {
  const [meal, setMeal] = useState('Dinner')
  const [qr, setQr] = useState('')
  const [feedback, setFeedback] = useState('')
  const [rating, setRating] = useState(5)
  const [feedbackSent, setFeedbackSent] = useState(false)
  const { user: fbUser } = useAuth()
  const user = getFirebaseUser(fbUser)
  const selectedMenu = todaysMenu.find((item) => item.meal === meal) || todaysMenu[3]

  function generateQr() {
    const payload = `${user?.email || 'student'}:${new Date().toLocaleDateString()}:${meal}:expires-10m`
    setQr(payload)
    setFeedbackSent(false)
  }

  function submitFeedback(e: React.FormEvent) {
    e.preventDefault()
    setFeedbackSent(true)
  }

  const mealIcons: Record<string, string> = { Breakfast: '🌅', Lunch: '☀️', Snacks: '🍎', Dinner: '🌙' }
  const mealColors: Record<string, string> = { Breakfast: '#F59E0B', Lunch: '#10B981', Snacks: '#3B82F6', Dinner: '#8B5CF6' }

  return (
    <ModulePage title="Mess System" subtitle="Opt in, generate QR access, and share feedback after your meal.">
      <div className="mess-pro-layout">

        {/* Left — Control */}
        <div className="mess-pro-left">
          {/* Meal selector */}
          <div className="mess-pro-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Select Meal</span>
            </div>
            <div className="mess-meal-tabs">
              {todaysMenu.map((item) => (
                <button
                  key={item.meal}
                  className={`mess-meal-tab ${meal === item.meal ? 'mess-meal-tab--active' : ''}`}
                  style={{ '--tab-color': mealColors[item.meal] } as React.CSSProperties}
                  onClick={() => { setMeal(item.meal); setQr(''); setFeedbackSent(false) }}
                >
                  <span className="mess-meal-tab-icon">{mealIcons[item.meal]}</span>
                  <span className="mess-meal-tab-name">{item.meal}</span>
                  <span className="mess-meal-tab-time">{item.time}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Selected meal info */}
          <div className="mess-pro-card mess-selected-card" style={{ '--sel-color': mealColors[meal] } as React.CSSProperties}>
            <div className="mess-selected-top">
              <div>
                <span className="mess-pro-eyebrow">{selectedMenu.time}</span>
                <h3 className="mess-selected-title">{selectedMenu.meal}</h3>
              </div>
              <span className="mess-selected-icon">{mealIcons[meal]}</span>
            </div>
            <p className="mess-selected-menu">{selectedMenu.menu}</p>
            <div className="mess-selected-tags">
              <span>Fresh daily</span>
              <span>QR expires in 10 min</span>
              <span>Feedback enabled</span>
            </div>
            <button className="mess-generate-btn" onClick={generateQr}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
                <path d="M14 14h3v3m0 4h4v-4m-4 0h-3" />
              </svg>
              Generate Meal QR
            </button>
          </div>
        </div>

        {/* Centre — QR */}
        <div className="mess-pro-center">
          <div className="mess-pro-card mess-qr-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Secure Meal Pass</span>
              {qr && <span className="mess-qr-live-badge">
                <span className="mess-qr-live-dot" />
                Active
              </span>}
            </div>

            <div className="mess-qr-display">
              <QrCode payload={qr} />
              {!qr && (
                <p className="mess-qr-placeholder">Generate a QR to get your meal pass</p>
              )}
            </div>

            {qr && (
              <>
                <div className="mess-qr-meta">
                  <div className="mess-qr-meta-item">
                    <span>Student</span>
                    <strong>{user?.name?.split(' ')[0] || 'Student'}</strong>
                  </div>
                  <div className="mess-qr-meta-item">
                    <span>Meal</span>
                    <strong>{meal}</strong>
                  </div>
                  <div className="mess-qr-meta-item">
                    <span>Expires</span>
                    <strong className="mess-qr-expires">10 min</strong>
                  </div>
                </div>
                <code className="mess-qr-code">{qr}</code>
              </>
            )}
          </div>

          {/* Feedback */}
          {qr && (
            <div className="mess-pro-card mess-feedback-card">
              <div className="mess-pro-card-head">
                <span className="mess-pro-eyebrow">Rate Your Meal</span>
              </div>
              {feedbackSent ? (
                <div className="mess-feedback-thanks">
                  <span>✅</span>
                  <strong>Thanks for your feedback!</strong>
                  <p>Your rating helps improve campus meals.</p>
                </div>
              ) : (
                <form className="mess-feedback-form" onSubmit={submitFeedback}>
                  <div className="mess-stars">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button type="button" key={s} className={`mess-star ${s <= rating ? 'mess-star--on' : ''}`} onClick={() => setRating(s)}>★</button>
                    ))}
                  </div>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="How was the meal? Any suggestions?"
                    className="mess-feedback-textarea"
                    rows={3}
                  />
                  <button type="submit" className="mess-feedback-btn">Submit Feedback</button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right — Today's Menu */}
        <div className="mess-pro-right">
          <div className="mess-pro-card mess-menu-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Today's Menu</span>
              <span className="mess-menu-date">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            </div>
            <div className="mess-menu-list">
              {todaysMenu.map((item) => (
                <div key={item.meal} className={`mess-menu-item ${item.meal === meal ? 'mess-menu-item--active' : ''}`}
                  onClick={() => { setMeal(item.meal); setQr(''); setFeedbackSent(false) }}
                  style={{ '--item-color': mealColors[item.meal] } as React.CSSProperties}
                >
                  <div className="mess-menu-item-icon">{mealIcons[item.meal]}</div>
                  <div className="mess-menu-item-body">
                    <div className="mess-menu-item-top">
                      <strong>{item.meal}</strong>
                      <span className="mess-menu-item-time">{item.time}</span>
                    </div>
                    <p className="mess-menu-item-desc">{item.menu}</p>
                  </div>
                  {item.meal === meal && (
                    <div className="mess-menu-item-sel">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </ModulePage>
  )
}

function AttendancePage() {
  const [selectedDay, setSelectedDay] = useState('Monday')
  const [selectedSubject, setSelectedSubject] = useState(attendanceSubjects[0].name)
  const [marked, setMarked] = useState<Record<string, boolean>>({})

  const subjectRows = attendanceSubjects.map((subject) => {
    const key = `${selectedDay}-${subject.name}`
    const isScheduled = subject.schedule.includes(selectedDay)
    const present = subject.present + (marked[key] ? 1 : 0)
    const total = subject.total + (isScheduled && marked[key] ? 1 : 0)
    return {
      ...subject, key, isScheduled,
      isMarked: Boolean(marked[key]),
      total, present,
      percentage: Math.round((present / total) * 100),
    }
  })

  const activeSubject = subjectRows.find((s) => s.name === selectedSubject) || subjectRows[0]
  const overallPresent = subjectRows.reduce((s, r) => s + r.present, 0)
  const overallTotal = subjectRows.reduce((s, r) => s + r.total, 0)
  const overallPct = Math.round((overallPresent / overallTotal) * 100)
  const atRisk = subjectRows.filter((s) => s.percentage < 75)

  function markPresent() {
    if (!activeSubject.isScheduled || activeSubject.isMarked) return
    setMarked((c) => ({ ...c, [activeSubject.key]: true }))
  }

  const pctColor = overallPct >= 85 ? '#10B981' : overallPct >= 75 ? '#F59E0B' : '#FF2E93'

  return (
    <ModulePage title="Attendance" subtitle="Subject-wise tracking with one mark per class and risk alerts.">
      <div className="mess-pro-layout mess-pro-layout--attendance">

        {/* Left — Overview & Risk */}
        <div className="mess-pro-left">
          {/* Overall ring */}
          <div className="mess-pro-card atp-ring-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Overall Attendance</span>
            </div>
            <div className="atp-ring-wrap">
              <svg viewBox="0 0 120 120" width="130" height="130">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                <circle cx="60" cy="60" r="50" fill="none" stroke={pctColor} strokeWidth="10"
                  strokeDasharray="314" strokeDashoffset={314 - (314 * overallPct / 100)}
                  strokeLinecap="round" transform="rotate(-90 60 60)"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
                <text x="60" y="56" textAnchor="middle" fill="#e5e7eb" fontSize="22" fontWeight="800">{overallPct}%</text>
                <text x="60" y="72" textAnchor="middle" fill="#9ca3af" fontSize="8">{overallPresent}/{overallTotal} classes</text>
              </svg>
            </div>
            <div className={`atp-status-pill ${overallPct < 75 ? 'atp-status-pill--danger' : overallPct < 85 ? 'atp-status-pill--warn' : 'atp-status-pill--ok'}`}>
              {overallPct < 75 ? '⚠️ Attendance at risk' : overallPct < 85 ? '📊 Moderate — improve' : '✅ Healthy attendance'}
            </div>
          </div>

          {/* Risk alerts */}
          {atRisk.length > 0 && (
            <div className="mess-pro-card atp-risk-card">
              <div className="mess-pro-card-head">
                <span className="mess-pro-eyebrow">⚠️ At Risk ({atRisk.length})</span>
              </div>
              <div className="atp-risk-list">
                {atRisk.map((s) => (
                  <div className="atp-risk-item" key={s.name}>
                    <span>{s.name}</span>
                    <strong style={{ color: '#FF2E93' }}>{s.percentage}%</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Center — Actions */}
        <div className="mess-pro-right">
          {/* Day + subject selector */}
          <div className="mess-pro-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Mark Attendance</span>
            </div>
            <div className="atp-field">
              <label className="atp-label">Select Day</label>
              <div className="atp-day-pills">
                {attendanceDays.map((d) => (
                  <button key={d} className={`atp-day-pill ${selectedDay === d ? 'atp-day-pill--active' : ''}`}
                    onClick={() => setSelectedDay(d)}>{d.slice(0, 3)}</button>
                ))}
              </div>
            </div>
            <div className="atp-field">
              <label className="atp-label">Select Subject</label>
              <select className="atp-select" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                {attendanceSubjects.map((s) => <option key={s.name}>{s.name}</option>)}
              </select>
            </div>
            <div className="atp-active-info">
              <div className="atp-active-row">
                <span>Faculty</span><strong>{activeSubject.faculty}</strong>
              </div>
              <div className="atp-active-row">
                <span>Status</span>
                <strong style={{ color: activeSubject.isScheduled ? '#10B981' : '#9ca3af' }}>
                  {activeSubject.isScheduled ? 'Class today' : 'No class'}
                </strong>
              </div>
              <div className="atp-active-row">
                <span>Current</span><strong>{activeSubject.percentage}%</strong>
              </div>
            </div>
            <button className="mess-generate-btn"
              disabled={!activeSubject.isScheduled || activeSubject.isMarked}
              onClick={markPresent}
              style={{
                background: activeSubject.isMarked ? 'rgba(52,211,153,0.1)' : undefined,
                boxShadow: activeSubject.isMarked ? 'none' : undefined,
                color: activeSubject.isMarked ? '#34d399' : undefined
              }}>
              {activeSubject.isMarked ? '✅ Marked Present' : activeSubject.isScheduled ? 'Mark Present' : 'No Class Today'}
            </button>
          </div>

          {/* Signal check */}
          <div className="mess-pro-card atp-signal-card">
            <div className="atp-signal-row">
              <div className="atp-signal-dot" />
              <span>QR location matched · Device signature stable</span>
            </div>
            <span className="atp-signal-note">One mark allowed per subject per day</span>
          </div>
        </div>

        {/* Right — subject table */}
        <div className="mess-pro-center">
          <div className="mess-pro-card atp-table-card">
            <div className="mess-pro-card-head">
              <span className="mess-pro-eyebrow">Subject Register</span>
              <span className="mess-menu-date">{selectedDay}</span>
            </div>
            <div className="atp-subject-list">
              {subjectRows.map((s) => (
                <div key={s.name}
                  className={`atp-subject-row ${s.name === selectedSubject ? 'atp-subject-row--active' : ''} ${s.percentage < 75 ? 'atp-subject-row--risk' : ''}`}
                  onClick={() => setSelectedSubject(s.name)}>
                  <div className="atp-subject-info">
                    <strong className="atp-subject-name">{s.name}</strong>
                    <span className="atp-subject-faculty">{s.faculty}</span>
                  </div>
                  <div className="atp-subject-days">
                    {attendanceDays.map((d) => (
                      <span key={d} className={`atp-day-dot ${s.schedule.includes(d) ? 'atp-day-dot--on' : ''} ${d === selectedDay && s.schedule.includes(d) ? 'atp-day-dot--today' : ''}`}
                        title={d}>{d.slice(0, 1)}</span>
                    ))}
                  </div>
                  <div className="atp-subject-bar-wrap">
                    <div className="atp-subject-bar"
                      style={{ width: `${s.percentage}%`, background: s.percentage < 75 ? '#FF2E93' : s.percentage < 85 ? '#F59E0B' : '#10B981' }} />
                  </div>
                  <div className="atp-subject-score">
                    <strong style={{ color: s.percentage < 75 ? '#FF2E93' : s.percentage < 85 ? '#F59E0B' : '#10B981' }}>{s.percentage}%</strong>
                    <span>{s.present}/{s.total}</span>
                  </div>
                  <span className={`atp-subject-tag ${s.isScheduled ? s.isMarked ? 'atp-tag--done' : 'atp-tag--today' : 'atp-tag--none'}`}>
                    {s.isScheduled ? s.isMarked ? 'Present' : 'Today' : 'Off'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </ModulePage>
  )
}

function BookingPage() {
  const [booked, setBooked] = useState(['7 PM'])
  const [team, setTeam] = useState('Phoenix FC')
  const [selectedEquipment, setSelectedEquipment] = useState(['Football'])
  const [justBooked, setJustBooked] = useState('')
  const [selectedGround, setSelectedGround] = useState('Main Ground')
  const slots = ['4 PM', '5 PM', '6 PM', '7 PM', '8 PM', '9 PM']
  const sportIcons: Record<string, string> = { Football: '⚽', 'Cricket Kit': '🏏', 'Badminton Set': '🏸', Basketball: '🏀', 'Training Cones': '🔶', Scoreboard: '📊' }

  const grounds = [
    { name: 'Main Ground', sport: 'Football / Cricket', capacity: '22 players', icon: '🏟️' },
    { name: 'Indoor Court', sport: 'Badminton / TT', capacity: '8 players', icon: '🏸' },
    { name: 'Basketball Court', sport: 'Basketball', capacity: '10 players', icon: '🏀' },
  ]

  function book(slot: string) {
    if (!booked.includes(slot)) {
      setBooked([...booked, slot])
      setJustBooked(slot)
      setTimeout(() => setJustBooked(''), 2000)
    }
  }

  function toggleEquipment(name: string) {
    setSelectedEquipment((items) =>
      items.includes(name) ? items.filter((i) => i !== name) : [...items, name]
    )
  }

  const freeCount = slots.filter((s) => !booked.includes(s)).length
  const bookedCount = booked.length
  const totalSlots = slots.length
  const occupancyPct = Math.round((bookedCount / totalSlots) * 100)
  const occupancyColor = occupancyPct >= 80 ? '#FF2E93' : occupancyPct >= 50 ? '#F59E0B' : '#10B981'

  return (
    <ModulePage title="Ground Booking" subtitle="Reserve a slot for your team. Double booking is blocked automatically.">
      <div className="bk-layout">

        {/* Left — Ground selection + Stats */}
        <div className="bk-left">
          {/* Occupancy ring */}
          <div className="bk-card bk-ring-card">
            <div className="bk-card-head">
              <span className="bk-eyebrow">Today's Occupancy</span>
            </div>
            <div className="bk-ring-wrap">
              <svg viewBox="0 0 120 120" width="130" height="130">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                <circle cx="60" cy="60" r="50" fill="none" stroke={occupancyColor} strokeWidth="10"
                  strokeDasharray="314" strokeDashoffset={314 - (314 * occupancyPct / 100)}
                  strokeLinecap="round" transform="rotate(-90 60 60)"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
                <text x="60" y="56" textAnchor="middle" fill="#e5e7eb" fontSize="22" fontWeight="800">{freeCount}</text>
                <text x="60" y="72" textAnchor="middle" fill="#9ca3af" fontSize="8">slots free</text>
              </svg>
            </div>
            <div className="bk-mini-stats">
              <div className="bk-mini-stat"><strong style={{ color: '#10B981' }}>{freeCount}</strong><span>Available</span></div>
              <div className="bk-mini-stat"><strong style={{ color: '#F59E0B' }}>{bookedCount}</strong><span>Booked</span></div>
              <div className="bk-mini-stat"><strong style={{ color: '#3B82F6' }}>{totalSlots}</strong><span>Total</span></div>
            </div>
          </div>

          {/* Ground selector */}
          <div className="bk-card">
            <div className="bk-card-head">
              <span className="bk-eyebrow">Select Ground</span>
            </div>
            <div className="bk-ground-list">
              {grounds.map((g) => (
                <button key={g.name}
                  className={`bk-ground-item ${selectedGround === g.name ? 'bk-ground-item--active' : ''}`}
                  onClick={() => setSelectedGround(g.name)}>
                  <span className="bk-ground-icon">{g.icon}</span>
                  <div className="bk-ground-info">
                    <strong>{g.name}</strong>
                    <span>{g.sport}</span>
                  </div>
                  <span className="bk-ground-cap">{g.capacity}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Booking rules */}
          <div className="bk-card bk-rules-card">
            <div className="bk-rules-row">
              <div className="bk-rules-dot" />
              <span>Double-booking prevention active</span>
            </div>
            <span className="bk-rules-note">Max 2 slots per team · Equipment auto-reserved</span>
          </div>
        </div>

        {/* Center — Slot booking */}
        <div className="bk-center">
          <div className="bk-card bk-slots-card">
            <div className="bk-card-head">
              <span className="bk-eyebrow">Time Slots — Today</span>
              <div className="bk-slots-meta">
                <span className="bk-slots-ground-badge">
                  <span className="bk-slots-ground-dot" />
                  {selectedGround}
                </span>
                <span className="bk-free-badge">{freeCount} free</span>
              </div>
            </div>

            {/* Team name input */}
            <div className="bk-team-section">
              <label className="bk-team-label">Team Name</label>
              <input className="bk-team-input" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Enter team name" />
            </div>

            {/* Progress bar */}
            <div className="bk-occupancy-bar-wrap">
              <div className="bk-occupancy-bar" style={{ width: `${occupancyPct}%`, background: occupancyColor }} />
            </div>
            <div className="bk-occupancy-label">
              <span>{occupancyPct}% occupied</span>
              <span>{freeCount} of {totalSlots} available</span>
            </div>

            {/* Slots */}
            <div className="bk-slots">
              {slots.map((slot, i) => {
                const taken = booked.includes(slot)
                const fresh = justBooked === slot
                return (
                  <button key={slot} className={`bk-slot ${taken ? 'bk-slot--booked' : 'bk-slot--free'} ${fresh ? 'bk-slot--fresh' : ''}`}
                    disabled={taken} onClick={() => book(slot)}
                    style={{ animationDelay: `${i * 0.06}s` }}>
                    <div className="bk-slot-left">
                      <span className="bk-slot-index">#{i + 1}</span>
                      <div className="bk-slot-info">
                        <span className="bk-slot-time">{slot}</span>
                        <span className="bk-slot-sport">{selectedGround}</span>
                      </div>
                    </div>
                    <div className="bk-slot-right">
                      {taken && <span className="bk-slot-team">{fresh ? team : 'Reserved'}</span>}
                      <span className={`bk-slot-badge ${taken ? 'bk-slot-badge--taken' : 'bk-slot-badge--free'}`}>
                        {fresh ? '✅ Booked!' : taken ? '🔒 Booked' : 'Reserve →'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right — Equipment + Summary */}
        <div className="bk-right">
          <div className="bk-card">
            <div className="bk-card-head">
              <span className="bk-eyebrow">Equipment</span>
              <span className="bk-sel-count">{selectedEquipment.length} selected</span>
            </div>
            <div className="bk-equipment-grid">
              {equipmentItems.map((item) => {
                const sel = selectedEquipment.includes(item.name)
                return (
                  <button key={item.name} className={`bk-equip-btn ${sel ? 'bk-equip-btn--sel' : ''}`}
                    onClick={() => toggleEquipment(item.name)}>
                    <span className="bk-equip-icon">{sportIcons[item.name] || '🎯'}</span>
                    <strong className="bk-equip-name">{item.name}</strong>
                    <span className="bk-equip-stock">{item.stock} available</span>
                    {sel && <span className="bk-equip-check">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bk-card bk-summary-card">
            <div className="bk-card-head">
              <span className="bk-eyebrow">Booking Summary</span>
              <span className="bk-summary-status">
                <span className="bk-summary-status-dot" />
                Confirmed
              </span>
            </div>
            <div className="bk-summary-rows">
              <div className="bk-summary-row">
                <span>Team</span>
                <strong>{team || '—'}</strong>
              </div>
              <div className="bk-summary-row">
                <span>Ground</span>
                <strong>{selectedGround}</strong>
              </div>
              <div className="bk-summary-row">
                <span>Slots booked</span>
                <strong style={{ color: '#F59E0B' }}>{booked.length} / {totalSlots}</strong>
              </div>
              <div className="bk-summary-row">
                <span>Time</span>
                <strong>{booked.join(', ')}</strong>
              </div>
              <div className="bk-summary-row">
                <span>Equipment</span>
                <strong>{selectedEquipment.length ? selectedEquipment.join(', ') : 'None'}</strong>
              </div>
              <div className="bk-summary-row bk-summary-row--highlight">
                <span>Conflict check</span>
                <strong style={{ color: '#10B981' }}>✅ Clear</strong>
              </div>
            </div>
          </div>
        </div>

      </div>
    </ModulePage>
  )
}

function ComplaintsPage() {
  const { user: fbUser } = useAuth()
  const [complaints, setComplaints] = useState(initialComplaints)
  const [submitted, setSubmitted] = useState(false)

  // Real-time Firestore listener for complaints
  useEffect(() => {
    if (!fbUser) return
    const q = query(
      collection(db, 'users', fbUser.uid, 'complaints'),
      orderBy('createdAt', 'desc')
    )
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => {
        const data = d.data()
        return {
          id: Number(data.id) || Date.now(),
          category: data.category || '',
          urgency: data.urgency || '',
          status: data.status || 'Pending',
          anonymous: Boolean(data.anonymous),
          description: data.description || '',
        } as Complaint
      })
      if (docs.length > 0) setComplaints(docs)
    }, () => {
      // If Firestore fails (e.g. no config), keep initial data
    })
    return unsub
  }, [fbUser])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next: Complaint = {
      id: 1400 + complaints.length + 1,
      category: String(form.get('category')),
      urgency: String(form.get('urgency')),
      status: 'Pending',
      anonymous: form.get('anonymous') === 'on',
      description: String(form.get('description')),
    }

    // Save to Firestore if user is signed in
    if (fbUser) {
      try {
        await addDoc(collection(db, 'users', fbUser.uid, 'complaints'), {
          ...next,
          createdAt: serverTimestamp(),
        })
      } catch {
        // Fallback to local state if Firestore fails
        setComplaints([next, ...complaints])
      }
    } else {
      setComplaints([next, ...complaints])
    }

    event.currentTarget.reset()
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 2500)
  }

  const statusColor: Record<string, string> = { Pending: '#F59E0B', 'In Progress': '#8B5CF6', Resolved: '#10B981' }
  const urgencyColor: Record<string, string> = { Low: '#10B981', Medium: '#F59E0B', High: '#FF2E93' }
  const stats = [
    { label: 'Total', value: complaints.length, color: '#e5e7eb' },
    { label: 'Pending', value: complaints.filter(c => c.status === 'Pending').length, color: '#F59E0B' },
    { label: 'In Progress', value: complaints.filter(c => c.status === 'In Progress').length, color: '#8B5CF6' },
    { label: 'Resolved', value: complaints.filter(c => c.status === 'Resolved').length, color: '#10B981' },
  ]

  return (
    <ModulePage title="Complaints" subtitle="Submit with context, urgency, and transparent status tracking.">
      <div className="cp-layout">

        {/* Left — form */}
        <div className="cp-left">
          <div className="cp-card">
            <div className="cp-card-head">
              <span className="cp-eyebrow">New Ticket</span>
              {submitted && <span className="cp-submitted-badge">✅ Submitted</span>}
            </div>
            <h3 className="cp-form-title">Report an Issue</h3>
            <p className="cp-form-sub">Send the right context once. The hostel team sees category, urgency, and evidence in one place.</p>
            <form className="cp-form" onSubmit={submit}>
              <div className="cp-field-row">
                <div className="cp-field">
                  <label className="cp-label">Category</label>
                  <select name="category" className="cp-select">
                    <option>Maintenance</option>
                    <option>Cleanliness</option>
                    <option>Internet</option>
                    <option>Security</option>
                  </select>
                </div>
                <div className="cp-field">
                  <label className="cp-label">Urgency</label>
                  <select name="urgency" className="cp-select">
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
              </div>
              <div className="cp-field">
                <label className="cp-label">Description</label>
                <textarea name="description" className="cp-textarea" placeholder="Describe the issue clearly…" required rows={4} />
              </div>
              <div className="cp-field">
                <label className="cp-label">Attachment (optional)</label>
                <input type="file" className="cp-file" aria-label="Complaint image" />
              </div>
              <label className="cp-anon-row">
                <input type="checkbox" name="anonymous" className="cp-checkbox" />
                <span className="cp-anon-text">Submit anonymously</span>
                <span className="cp-anon-note">Your identity won't be shared with the team</span>
              </label>
              <button className="cp-submit-btn" type="submit">Submit Complaint →</button>
            </form>
          </div>
        </div>

        {/* Right — tracker */}
        <div className="cp-right">
          {/* Stats */}
          <div className="cp-stats-row">
            {stats.map((s) => (
              <div className="cp-stat" key={s.label}>
                <strong style={{ color: s.color }}>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          {/* Pipeline */}
          <div className="cp-card cp-pipeline-card">
            <div className="cp-pipeline-head">
              <span className="cp-eyebrow">Resolution flow</span>
              <p className="cp-pipeline-lede">Tickets move left to right as the hostel team picks them up.</p>
            </div>
            <div className="cp-pipeline">
              {(['Pending', 'In Progress', 'Resolved'] as const).map((s, i, arr) => (
                <Fragment key={s}>
                  <div className="cp-pipe-step">
                    <div
                      className="cp-pipe-icon"
                      style={{
                        background: `${statusColor[s]}18`,
                        border: `1px solid ${statusColor[s]}40`,
                        color: statusColor[s],
                      }}
                    >
                      {i === 0 ? '🕐' : i === 1 ? '⚙️' : '✅'}
                    </div>
                    <span className="cp-pipe-label" style={{ color: statusColor[s] }}>
                      {s}
                    </span>
                  </div>
                  {i < arr.length - 1 && <div className="cp-pipe-connector" aria-hidden />}
                </Fragment>
              ))}
            </div>
          </div>

          {/* Complaint list */}
          <div className="cp-card cp-list-card">
            <div className="cp-card-head cp-list-card-head">
              <span className="cp-eyebrow">Active complaints</span>
              <span className="cp-list-count">{complaints.length} total</span>
            </div>
            <div className="cp-list">
              {complaints.map((c) => (
                <div className="cp-item" key={c.id}>
                  <div className="cp-item-top">
                    <div className="cp-item-left">
                      <span className="cp-item-id">#{c.id}</span>
                      <strong className="cp-item-cat">{c.category}</strong>
                    </div>
                    <div className="cp-item-badges">
                      <span className="cp-badge" style={{ background: `${urgencyColor[c.urgency]}18`, border: `1px solid ${urgencyColor[c.urgency]}40`, color: urgencyColor[c.urgency] }}>{c.urgency}</span>
                      <span className="cp-badge" style={{ background: `${statusColor[c.status]}18`, border: `1px solid ${statusColor[c.status]}40`, color: statusColor[c.status] }}>{c.status}</span>
                    </div>
                  </div>
                  <p className="cp-item-desc">{c.description}</p>
                  <span className="cp-item-anon">{c.anonymous ? '🔒 Anonymous' : '👤 Identity shared'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </ModulePage>
  )
}

function PlannerPage() {
  const { user: fbUser } = useAuth()
  const [tasks, setTasks] = useState(initialTasks)
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all')
  const [dueOption, setDueOption] = useState('Tonight')
  // Map Firestore doc IDs to numeric task IDs for the UI
  const [docIdMap, setDocIdMap] = useState<Record<number, string>>({})
  const complete = tasks.filter((t) => t.done).length
  const productivity = tasks.length > 0 ? Math.round((complete / tasks.length) * 100) : 0

  // Real-time Firestore listener for tasks
  useEffect(() => {
    if (!fbUser) return
    const q = query(
      collection(db, 'users', fbUser.uid, 'tasks'),
      orderBy('createdAt', 'desc')
    )
    const unsub = onSnapshot(q, (snap) => {
      const newMap: Record<number, string> = {}
      const docs = snap.docs.map((d) => {
        const data = d.data()
        const numId = data.id || Math.abs(d.id.split('').reduce((a: number, b: string) => ((a << 5) - a) + b.charCodeAt(0), 0))
        newMap[numId] = d.id
        return {
          id: numId,
          title: data.title || '',
          due: data.due || '',
          done: Boolean(data.done),
        } as Task
      })
      if (docs.length > 0) {
        setTasks(docs)
        setDocIdMap(newMap)
      }
    }, () => {
      // If Firestore fails, keep initial tasks
    })
    return unsub
  }, [fbUser])

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newTask = { id: Date.now(), title: String(form.get('title')), due: dueOption, done: false }

    if (fbUser) {
      try {
        await addDoc(collection(db, 'users', fbUser.uid, 'tasks'), {
          ...newTask,
          createdAt: serverTimestamp(),
        })
      } catch {
        setTasks([...tasks, newTask])
      }
    } else {
      setTasks([...tasks, newTask])
    }
    event.currentTarget.reset()
  }

  async function toggle(id: number) {
    const task = tasks.find((t) => t.id === id)
    if (!task) return

    if (fbUser && docIdMap[id]) {
      try {
        await updateDoc(doc(db, 'users', fbUser.uid, 'tasks', docIdMap[id]), {
          done: !task.done,
        })
      } catch {
        setTasks(tasks.map((t) => t.id === id ? { ...t, done: !t.done } : t))
      }
    } else {
      setTasks(tasks.map((t) => t.id === id ? { ...t, done: !t.done } : t))
    }
  }

  async function remove(id: number) {
    if (fbUser && docIdMap[id]) {
      try {
        await deleteDoc(doc(db, 'users', fbUser.uid, 'tasks', docIdMap[id]))
      } catch {
        setTasks(tasks.filter((t) => t.id !== id))
      }
    } else {
      setTasks(tasks.filter((t) => t.id !== id))
    }
  }

  const suggestion = productivity < 40
    ? 'Start with the easiest task to build momentum.'
    : productivity < 70
      ? 'Move one missed task to the next focused block.'
      : 'Great streak! Protect your next deep work slot.'
  const suggestionIcon = productivity < 40 ? '🚀' : productivity < 70 ? '💡' : '🔥'
  const pctColor = productivity >= 80 ? '#10B981' : productivity >= 50 ? '#F59E0B' : '#FF2E93'

  const filtered = tasks.filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.done : !t.done
  )

  const dueOptions = ['Tonight', 'Tomorrow', 'This Week', 'Friday', 'Saturday']

  const weekDays = [
    { day: 'Mon', tasks: 3, done: 2 },
    { day: 'Tue', tasks: 4, done: 3 },
    { day: 'Wed', tasks: 2, done: 2 },
    { day: 'Thu', tasks: 5, done: 1 },
    { day: 'Fri', tasks: 3, done: 0 },
  ]

  return (
    <ModulePage title="Study Planner" subtitle="Track work, recover missed tasks, and keep momentum visible.">
      <div className="pl-layout">

        {/* Left — Productivity stats */}
        <div className="pl-left">
          {/* Productivity ring */}
          <div className="pl-card pl-ring-card">
            <div className="pl-card-head">
              <span className="pl-eyebrow">Productivity</span>
              <span className={`pl-status-pill ${productivity >= 80 ? 'pl-status-pill--ok' : productivity >= 50 ? 'pl-status-pill--warn' : 'pl-status-pill--danger'}`}>
                {productivity >= 80 ? '🔥 On Fire' : productivity >= 50 ? '📊 Moderate' : '⚠️ Needs Focus'}
              </span>
            </div>
            <div className="pl-ring-wrap">
              <svg viewBox="0 0 120 120" width="130" height="130">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                <circle cx="60" cy="60" r="50" fill="none" stroke={pctColor} strokeWidth="10"
                  strokeDasharray="314" strokeDashoffset={314 - (314 * productivity / 100)}
                  strokeLinecap="round" transform="rotate(-90 60 60)"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
                <text x="60" y="56" textAnchor="middle" fill="#e5e7eb" fontSize="22" fontWeight="800">{productivity}%</text>
                <text x="60" y="72" textAnchor="middle" fill="#9ca3af" fontSize="8">{complete}/{tasks.length} done</text>
              </svg>
            </div>
            <div className="pl-stats-row">
              <div className="pl-stat"><strong style={{ color: '#10B981' }}>{complete}</strong><span>Done</span></div>
              <div className="pl-stat"><strong style={{ color: '#F59E0B' }}>{tasks.length - complete}</strong><span>Pending</span></div>
              <div className="pl-stat"><strong style={{ color: '#3B82F6' }}>{tasks.length}</strong><span>Total</span></div>
            </div>
          </div>

          {/* Smart suggestion */}
          <div className="pl-card pl-suggestion-card">
            <div className="pl-card-head">
              <span className="pl-eyebrow">Smart Suggestion</span>
            </div>
            <div className="pl-suggestion">
              <span className="pl-suggestion-icon">{suggestionIcon}</span>
              <span>{suggestion}</span>
            </div>
          </div>

          {/* Weekly overview */}
          <div className="pl-card pl-week-card">
            <div className="pl-card-head">
              <span className="pl-eyebrow">Weekly Overview</span>
            </div>
            <div className="pl-week-bars">
              {weekDays.map((w) => {
                const pct = w.tasks > 0 ? Math.round((w.done / w.tasks) * 100) : 0
                return (
                  <div className="pl-week-col" key={w.day}>
                    <div className="pl-week-bar-track">
                      <div className="pl-week-bar-fill" style={{
                        height: `${pct}%`,
                        background: pct >= 80 ? '#10B981' : pct >= 50 ? '#F59E0B' : 'rgba(255,255,255,0.1)'
                      }} />
                    </div>
                    <span className="pl-week-day">{w.day}</span>
                    <span className="pl-week-count">{w.done}/{w.tasks}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Center — Task list */}
        <div className="pl-center">
          <div className="pl-card pl-tasks-card">
            <div className="pl-tasks-head">
              <div className="pl-tasks-head-left">
                <span className="pl-eyebrow">Tasks</span>
                <span className="pl-tasks-count">{filtered.length} items</span>
              </div>
              <div className="pl-filter-tabs">
                {(['all', 'pending', 'done'] as const).map((f) => (
                  <button key={f} className={`pl-filter-tab ${filter === f ? 'pl-filter-tab--active' : ''}`}
                    onClick={() => setFilter(f)}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Progress bar */}
            <div className="pl-progress-wrap">
              <div className="pl-progress-bar" style={{ width: `${productivity}%`, background: pctColor }} />
            </div>
            <div className="pl-progress-label">
              <span>{complete} of {tasks.length} completed</span>
              <span style={{ color: pctColor }}>{productivity}%</span>
            </div>

            <div className="pl-task-list">
              {filtered.length === 0 && (
                <div className="pl-empty">
                  <span className="pl-empty-icon">📋</span>
                  <span>No {filter === 'all' ? '' : filter} tasks yet.</span>
                </div>
              )}
              {filtered.map((task, i) => (
                <div key={task.id} className={`pl-task-item ${task.done ? 'pl-task-item--done' : ''}`}
                  style={{ animationDelay: `${i * 0.05}s` }}>
                  <button className={`pl-task-check ${task.done ? 'pl-task-check--done' : ''}`} onClick={() => toggle(task.id)}>
                    {task.done && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
                  </button>
                  <div className="pl-task-body">
                    <span className="pl-task-title">{task.title}</span>
                    <span className="pl-task-due">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      {task.due}
                    </span>
                  </div>
                  <span className={`pl-task-status ${task.done ? 'pl-task-status--done' : 'pl-task-status--pending'}`}>
                    {task.done ? 'Done' : 'Pending'}
                  </span>
                  <button className="pl-task-del" onClick={() => remove(task.id)} title="Remove">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — Add task + Study tips */}
        <div className="pl-right">
          {/* Add task */}
          <div className="pl-card pl-add-card">
            <div className="pl-card-head">
              <span className="pl-eyebrow">Add New Task</span>
            </div>
            <form className="pl-add-form" onSubmit={addTask}>
              <div className="pl-add-field">
                <label className="pl-add-label">Task Title</label>
                <input name="title" className="pl-input" placeholder="e.g. Revise DSA graphs" required />
              </div>
              <div className="pl-add-field">
                <label className="pl-add-label">Due</label>
                <div className="pl-due-pills">
                  {dueOptions.map((d) => (
                    <button key={d} type="button"
                      className={`pl-due-pill ${dueOption === d ? 'pl-due-pill--active' : ''}`}
                      onClick={() => setDueOption(d)}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <button className="pl-add-btn" type="submit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Task
              </button>
            </form>
          </div>

          {/* Study tips */}
          <div className="pl-card pl-tips-card">
            <div className="pl-card-head">
              <span className="pl-eyebrow">Study Tips</span>
            </div>
            <div className="pl-tips-list">
              <div className="pl-tip-item">
                <span className="pl-tip-icon">🎯</span>
                <div className="pl-tip-body">
                  <strong>Focus blocks</strong>
                  <span>Work in 25-min Pomodoro intervals with 5-min breaks.</span>
                </div>
              </div>
              <div className="pl-tip-item">
                <span className="pl-tip-icon">🔄</span>
                <div className="pl-tip-body">
                  <strong>Auto-reschedule</strong>
                  <span>Missed tasks roll forward to your next available slot.</span>
                </div>
              </div>
              <div className="pl-tip-item">
                <span className="pl-tip-icon">📈</span>
                <div className="pl-tip-body">
                  <strong>Track streaks</strong>
                  <span>Complete 3+ tasks daily to maintain your momentum.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Signal card */}
          <div className="pl-card pl-signal-card">
            <div className="pl-signal-row">
              <div className="pl-signal-dot" />
              <span>Auto-recovery enabled · Synced locally</span>
            </div>
            <span className="pl-signal-note">Tasks persist across sessions via local storage</span>
          </div>
        </div>

      </div>
    </ModulePage>
  )
}

function ModulePage({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <Shell>
      <section className="module-page">
        <Link to="/dashboard" className="back-link">Back to dashboard</Link>
        <div className="dashboard-head">
          <p className="eyebrow">CampusOS Module</p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {children}
      </section>
    </Shell>
  )
}

function DecorativeSlides() {
  return (
    <div className="decorative-slides" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  )
}

function QrCode({ payload }: { payload: string }) {
  const size = 21
  const seed = payload || 'campus-os-preview'
  const cells = Array.from({ length: size * size }, (_, index) => {
    const x = index % size
    const y = Math.floor(index / size)
    const inFinder =
      (x < 7 && y < 7) ||
      (x > size - 8 && y < 7) ||
      (x < 7 && y > size - 8)

    if (inFinder) {
      const localX = x < 7 ? x : x - (size - 7)
      const localY = y < 7 ? y : y - (size - 7)
      return localX === 0 || localX === 6 || localY === 0 || localY === 6 || (localX >= 2 && localX <= 4 && localY >= 2 && localY <= 4)
    }

    const charCode = seed.charCodeAt((x * 7 + y * 11) % seed.length)
    return (charCode + x * 13 + y * 17 + x * y) % 5 < 2
  })

  return (
    <div className={`meal-qr ${payload ? 'active' : ''}`} aria-label={payload ? 'Generated meal QR code' : 'QR preview'}>
      {cells.map((filled, index) => <span key={index} className={filled ? 'filled' : ''} />)}
    </div>
  )
}

function useReveal() {
  useEffect(() => {
    const targets = document.querySelectorAll('.reveal')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('visible')
      })
    }, { threshold: 0.2 })

    targets.forEach((target) => observer.observe(target))
    return () => observer.disconnect()
  }, [])
}

export default App
