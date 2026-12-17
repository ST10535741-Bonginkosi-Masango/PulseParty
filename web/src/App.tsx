import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

function trapFocus(element: HTMLElement) {
  const focusableElements = element.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  const firstElement = focusableElements[0]
  const lastElement = focusableElements[focusableElements.length - 1]

  function handleTab(e: KeyboardEvent) {
    if (e.key !== 'Tab') return
    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault()
        lastElement?.focus()
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault()
        firstElement?.focus()
      }
    }
  }

  element.addEventListener('keydown', handleTab)
  firstElement?.focus()

  return () => element.removeEventListener('keydown', handleTab)
}
import {
  Activity as ActivityIcon,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Compass,
  Heart,
  MapPin,
  MoonStar,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react'
import L from 'leaflet'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './Revamp.css'

type Category = 'Social' | 'Sports' | 'Study' | 'Outdoors' | 'Food' | 'Arts'
type Visibility = 'Friends' | 'Local' | 'Public'
type GenderOption = 'All genders' | 'Women' | 'Men' | 'Non-binary people' | 'Other / self-described'
type Page = 'Live' | 'Create' | 'Events' | 'Nightlife' | 'Heatmap' | 'Forecast'

const genderOptions: GenderOption[] = [
  'All genders',
  'Women',
  'Men',
  'Non-binary people',
  'Other / self-described',
]

type Activity = {
  id: string
  title: string
  category: Category
  date: string
  time: string
  location: string
  host: string
  hostInitials: string
  description: string
  capacity: number
  participantCount: number
  visibility: Visibility
  lat: number
  lng: number
  minimumAge?: number
  maximumAge?: number
  genderCriteria?: GenderOption[]
  hostedByMe?: boolean
}

type HostedEvent = {
  id: string
  title: string
  venue: string
  area: string
  date: string
  time: string
  kind: string
  ticketPrice: number
  capacity: number
  agePolicy: string
  attendeeRules: string
  description: string
}

type NightlifeBeat = {
  time: string
  activity: number
  title: string
  story: string
  spot: string
  location: [number, number]
}

const STORAGE_KEY = 'pulseparty.activities.v1'
const REQUESTS_KEY = 'pulseparty.requests.v1'
const SAVED_KEY = 'pulseparty.saved.v1'
const BLOCKED_KEY = 'pulseparty.blocked-hosts.v1'
const HOSTED_EVENTS_KEY = 'pulseparty.hosted-events.v1'
const EVENT_FEE_RATE = 0.1
const DEMO_LOCATION: [number, number] = [-33.9378, 18.4678]
const today = new Date()
const localDateValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const dateOffset = (days: number) => {
  const date = new Date(today)
  date.setDate(date.getDate() + days)
  return localDateValue(date)
}
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const scrollToPageTop = () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })

const areas = [
  { name: 'Observatory', lat: -33.9378, lng: 18.4678 },
  { name: 'Rondebosch', lat: -33.9631, lng: 18.4762 },
  { name: 'Woodstock', lat: -33.9268, lng: 18.4476 },
  { name: 'Gardens', lat: -33.9321, lng: 18.4116 },
  { name: 'Mowbray', lat: -33.9475, lng: 18.4752 },
]

const initialActivities: Activity[] = [
  {
    id: 'sunset-social',
    title: 'Golden hour picnic at the park',
    category: 'Social',
    date: dateOffset(0),
    time: '17:30',
    location: 'Observatory',
    host: 'Nandi M.',
    hostInitials: 'NM',
    description: 'Bring a blanket and something to snack on. We’ll find a spot, meet some new faces and catch the sunset together.',
    capacity: 10,
    participantCount: 6,
    visibility: 'Local',
    lat: -33.9378,
    lng: 18.4678,
  },
  {
    id: 'five-a-side',
    title: 'Five-a-side, all levels welcome',
    category: 'Sports',
    date: dateOffset(0),
    time: '18:15',
    location: 'Mowbray',
    host: 'Liam K.',
    hostInitials: 'LK',
    description: 'A relaxed kickabout after work. We have a ball and bibs — just bring water and a good attitude.',
    capacity: 10,
    participantCount: 7,
    visibility: 'Local',
    lat: -33.9467,
    lng: 18.4758,
  },
  {
    id: 'study-session',
    title: 'Quiet study session + coffee',
    category: 'Study',
    date: dateOffset(1),
    time: '10:00',
    location: 'Rondebosch',
    host: 'Ava R.',
    hostInitials: 'AR',
    description: 'A couple of focused hours, short breaks, and a table big enough for everyone. Bring whatever you’re working on.',
    capacity: 6,
    participantCount: 3,
    visibility: 'Local',
    lat: -33.9624,
    lng: 18.4771,
  },
  {
    id: 'city-hike',
    title: 'Easy morning hike & fresh air',
    category: 'Outdoors',
    date: dateOffset(2),
    time: '08:00',
    location: 'Gardens',
    host: 'Thabo S.',
    hostInitials: 'TS',
    description: 'An easy-paced group hike with great views. First-timers are very welcome; we’ll share the exact meeting point after approval.',
    capacity: 8,
    participantCount: 5,
    visibility: 'Public',
    lat: -33.9314,
    lng: 18.4128,
  },
  {
    id: 'art-evening',
    title: 'Sketch, sip & switch off',
    category: 'Arts',
    date: dateOffset(3),
    time: '18:00',
    location: 'Woodstock',
    host: 'Zoe P.',
    hostInitials: 'ZP',
    description: 'No experience needed. Bring a sketchbook if you have one; there’ll be spare paper and plenty of inspiration.',
    capacity: 8,
    participantCount: 4,
    visibility: 'Public',
    lat: -33.9272,
    lng: 18.4484,
  },
  {
    id: 'board-games',
    title: 'Board games and good company',
    category: 'Social',
    date: dateOffset(1),
    time: '19:00',
    location: 'Observatory',
    host: 'Ethan D.',
    hostInitials: 'ED',
    description: 'A low-key games night with a mix of quick games and longer favourites. Come solo or bring a friend.',
    capacity: 8,
    participantCount: 5,
    visibility: 'Friends',
    lat: -33.9389,
    lng: 18.469,
  },
]

const publicEvents = [
  { title: 'Sunset Live Festival', venue: 'Green Point Park', area: 'Green Point', date: dateOffset(1), time: '18:30', kind: 'Concert', crowd: 92, image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=85' },
  { title: 'Lentedag', venue: 'Rondebosch Common', area: 'Rondebosch', date: dateOffset(2), time: '09:00', kind: 'Festival', crowd: 84, image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=85' },
  { title: 'Neighbourhood Night Market', venue: 'The Old Biscuit Mill', area: 'Woodstock', date: dateOffset(3), time: '17:00', kind: 'Market', crowd: 88, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85' },
  { title: 'Cape Town Match Night', venue: 'Cape Town Stadium', area: 'Green Point', date: dateOffset(5), time: '19:00', kind: 'Sports', crowd: 96, image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1000&q=85' },
  { title: 'Jazz After Dark', venue: 'The Blue Room', area: 'City Centre', date: dateOffset(7), time: '20:00', kind: 'Live music', crowd: 76, image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=85' },
]

const nightlifeStories: { id: string; place: string; area: string; type: string; beats: NightlifeBeat[] }[] = [
  {
    id: 'lower-main-road',
    place: 'Lower Main Road',
    area: 'Observatory',
    type: 'Popular nightlife strip',
    beats: [
      { time: '18:00', activity: 14, title: 'The first plans land', story: 'Friends start meeting for food. The street is still easy to move through.', spot: 'Dinner strip', location: [-33.9384, 18.4666] },
      { time: '20:00', activity: 38, title: 'Small quests connect', story: 'Dinner plans turn into live music, late coffee, and friends joining along the way.', spot: 'Live-music cluster', location: [-33.9371, 18.4682] },
      { time: '22:00', activity: 69, title: 'The strip comes alive', story: 'More venues fill in and groups start choosing their next stop together.', spot: 'Venue row', location: [-33.9362, 18.4672] },
      { time: '00:00', activity: 91, title: 'Peak of the night', story: 'The busiest chapter in this sample story. Plan a calm route home before heading out.', spot: 'Late-night hub', location: [-33.9378, 18.4692] },
    ],
  },
  {
    id: 'long-street',
    place: 'Long Street',
    area: 'Cape Town CBD',
    type: 'City-centre hotspot',
    beats: [
      { time: '18:00', activity: 19, title: 'The evening starts slowly', story: 'Early diners and small groups begin arriving around the city centre.', spot: 'Early-evening corner', location: [-33.9234, 18.4174] },
      { time: '20:00', activity: 47, title: 'More places join in', story: 'Restaurants and music spots bring a steady flow of people into the area.', spot: 'Restaurant cluster', location: [-33.9241, 18.4186] },
      { time: '22:00', activity: 78, title: 'A lively middle chapter', story: 'The sample crowd builds as more groups move between venues.', spot: 'Music-and-dining row', location: [-33.9252, 18.4178] },
      { time: '00:00', activity: 86, title: 'Late-night energy', story: 'The area stays busy in this example. Keep your group together and use trusted transport.', spot: 'Late-night hub', location: [-33.9245, 18.4158] },
    ],
  },
  {
    id: 'va-waterfront',
    place: 'V&A Waterfront',
    area: 'Waterfront',
    type: 'Waterfront hotspot',
    beats: [
      { time: '17:00', activity: 28, title: 'The waterfront wakes up', story: 'After-work meetups, visitors, and locals start filling the restaurants and promenade.', spot: 'Promenade meet-up', location: [-33.9076, 18.4206] },
      { time: '19:00', activity: 63, title: 'Dinner turns into a wander', story: 'Music, dinner plans, and the waterfront bring more people into the area.', spot: 'Restaurant terrace', location: [-33.9088, 18.4214] },
      { time: '21:00', activity: 87, title: 'The busiest chapter', story: 'The evening peak in this sample story, with venues and public spaces at their liveliest.', spot: 'Evening peak', location: [-33.9068, 18.4198] },
      { time: '23:00', activity: 42, title: 'A softer finish', story: 'The area quiets down as visitors head to their next stop or arrange a ride home.', spot: 'Quieter waterfront', location: [-33.9094, 18.4197] },
    ],
  },
]

const categoryStyles: Record<Category, string> = {
  Social: 'social',
  Sports: 'sports',
  Study: 'study',
  Outdoors: 'outdoors',
  Food: 'food',
  Arts: 'arts',
}

function isActivity(value: unknown): value is Activity {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    ['Social', 'Sports', 'Study', 'Outdoors', 'Food', 'Arts'].includes(String(item.category)) &&
    typeof item.date === 'string' &&
    typeof item.time === 'string' &&
    typeof item.location === 'string' &&
    typeof item.host === 'string' &&
    typeof item.hostInitials === 'string' &&
    typeof item.description === 'string' &&
    typeof item.capacity === 'number' &&
    typeof item.participantCount === 'number' &&
    ['Friends', 'Local', 'Public'].includes(String(item.visibility)) &&
    typeof item.lat === 'number' &&
    typeof item.lng === 'number' &&
    (item.minimumAge === undefined || typeof item.minimumAge === 'number') &&
    (item.maximumAge === undefined || typeof item.maximumAge === 'number') &&
    (item.genderCriteria === undefined ||
      (Array.isArray(item.genderCriteria) &&
        item.genderCriteria.every((gender) => genderOptions.some((option) => option === gender))))
  )
}

function isHostedEvent(value: unknown): value is HostedEvent {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.venue === 'string' &&
    typeof item.area === 'string' &&
    typeof item.date === 'string' &&
    typeof item.time === 'string' &&
    typeof item.kind === 'string' &&
    typeof item.ticketPrice === 'number' &&
    Number.isFinite(item.ticketPrice) &&
    item.ticketPrice >= 0 &&
    typeof item.capacity === 'number' &&
    Number.isInteger(item.capacity) &&
    item.capacity > 0 &&
    typeof item.agePolicy === 'string' &&
    typeof item.attendeeRules === 'string' &&
    typeof item.description === 'string'
  )
}

function isGenderOption(value: string): value is GenderOption {
  return genderOptions.some((option) => option === value)
}

function formatAgeRange(activity: Activity) {
  if (activity.minimumAge === undefined && activity.maximumAge === undefined) return 'Not specified'
  if (activity.maximumAge === undefined) return `${activity.minimumAge}+`
  return `${activity.minimumAge ?? 18}–${activity.maximumAge}`
}

function formatGenderCriteria(activity: Activity) {
  return activity.genderCriteria?.length ? activity.genderCriteria.join(', ') : 'All genders'
}

function getStoredList(key: string): string[] {
  const raw = window.localStorage.getItem(key)
  if (!raw) return []
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
    throw new Error('Saved SIDE QUESTS preferences could not be read.')
  }
  return parsed
}

function loadStoredState() {
  try {
    const rawActivities = window.localStorage.getItem(STORAGE_KEY)
    let activities: Activity[] = []
    if (rawActivities) {
      const parsed: unknown = JSON.parse(rawActivities)
      if (!Array.isArray(parsed) || !parsed.every(isActivity)) {
        throw new Error('Saved activities are in an unsupported format.')
      }
      activities = parsed
    }
    const rawHostedEvents = window.localStorage.getItem(HOSTED_EVENTS_KEY)
    let hostedEvents: HostedEvent[] = []
    if (rawHostedEvents) {
      const parsed: unknown = JSON.parse(rawHostedEvents)
      if (!Array.isArray(parsed) || !parsed.every(isHostedEvent)) {
        throw new Error('Saved hosted events are in an unsupported format.')
      }
      hostedEvents = parsed
    }
    return {
      activities,
      hostedEvents,
      requests: getStoredList(REQUESTS_KEY),
      saved: getStoredList(SAVED_KEY),
      blockedHosts: getStoredList(BLOCKED_KEY),
      error: '',
    }
  } catch (error) {
    return {
      activities: [],
      hostedEvents: [],
      requests: [],
      saved: [],
      blockedHosts: [],
      error: error instanceof Error ? error.message : 'Local data could not be loaded.',
    }
  }
}

function formatActivityDate(date: string, time: string) {
  const value = new Date(`${date}T${time}`)
  const dateLabel = date === dateOffset(0)
    ? 'Today'
    : date === dateOffset(1)
      ? 'Tomorrow'
      : value.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${dateLabel}, ${value.toLocaleTimeString('en-ZA', { hour: 'numeric', minute: '2-digit' })}`
}

function formatRand(amount: number) {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(amount)
}

function distanceInMeters(from: [number, number], to: [number, number]) {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const [lat1, lng1] = from.map(radians)
  const [lat2, lng2] = to.map(radians)
  const latDelta = lat2 - lat1
  const lngDelta = lng2 - lng1
  const value = Math.sin(latDelta / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(lngDelta / 2) ** 2
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

function App() {
  const [storedState] = useState(loadStoredState)
  const [activities, setActivities] = useState(() => [...storedState.activities, ...initialActivities])
  const [hostedEvents, setHostedEvents] = useState(storedState.hostedEvents)
  const [requests, setRequests] = useState(storedState.requests)
  const [saved, setSaved] = useState(storedState.saved)
  const [blockedHosts, setBlockedHosts] = useState(storedState.blockedHosts)
  const [page, setPage] = useState<Page>('Live')
  const [query, setQuery] = useState('')
  const [eventFocus, setEventFocus] = useState(0)
  const [isHostEventOpen, setIsHostEventOpen] = useState(false)
  const [nightlifeStoryId, setNightlifeStoryId] = useState(nightlifeStories[0].id)
  const [nightlifeBeatIndex, setNightlifeBeatIndex] = useState(0)
  const nightlifeBeatsRef = useRef<HTMLDivElement>(null)
  const [userLocation, setUserLocation] = useState(DEMO_LOCATION)
  const [locationLabel, setLocationLabel] = useState('Observatory, Cape Town')
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [activityToEdit, setActivityToEdit] = useState<Activity | null>(null)
  const [notification, setNotification] = useState('')
  const [storageError, setStorageError] = useState(storedState.error)
  const [joiningId, setJoiningId] = useState<string | null>(null)

  function persist(key: string, value: unknown): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Your changes could not be saved.')
      return false
    }
  }

  const areaActivities = useMemo(() => {
    return activities.filter((activity) => {
      const distance = distanceInMeters(userLocation, [activity.lat, activity.lng])
      const isInArea = activity.visibility === 'Local' || activity.visibility === 'Public'
      return isInArea && distance <= 20_000 && !blockedHosts.includes(activity.host)
    })
  }, [activities, blockedHosts, userLocation])

  const visibleActivities = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return areaActivities.filter((activity) => {
      const queryMatches = !normalizedQuery || [
        activity.title,
        activity.category,
        activity.location,
        activity.host,
      ].some((value) => value.toLowerCase().includes(normalizedQuery))
      return activity.visibility === 'Local' && queryMatches
    }).sort((left, right) => new Date(`${left.date}T${left.time}`).getTime() - new Date(`${right.date}T${right.time}`).getTime())
  }, [areaActivities, query])

  const nearbyCount = visibleActivities.length
  const selectedEvent = publicEvents[eventFocus]
  const selectedNightlifeStory = nightlifeStories.find((story) => story.id === nightlifeStoryId) ?? nightlifeStories[0]
  const selectedNightlifeBeat = selectedNightlifeStory.beats[nightlifeBeatIndex] ?? selectedNightlifeStory.beats[0]

  useEffect(() => {
    const beatsContainer = nightlifeBeatsRef.current
    if (page !== 'Nightlife' || !beatsContainer) return

    let observer: IntersectionObserver | null = null
    const observeBeats = () => {
      observer?.disconnect()
      const isScrollable = ['auto', 'scroll'].includes(getComputedStyle(beatsContainer).overflowY)
      const root = isScrollable ? beatsContainer : null
      const rootHeight = root?.clientHeight ?? window.innerHeight
      const triggerTop = Math.round(rootHeight * (root ? 0.3 : 0.62))
      const triggerBottom = Math.round(rootHeight * (root ? 0.4 : 0.2))
      const chapters = Array.from(beatsContainer.querySelectorAll<HTMLElement>('[data-beat-index]'))

      observer = new IntersectionObserver(
        () => {
          const rootBounds = root?.getBoundingClientRect()
          const bandTop = (rootBounds?.top ?? 0) + triggerTop
          const bandBottom = (rootBounds?.bottom ?? window.innerHeight) - triggerBottom
          const activeChapter = chapters
            .map((chapter) => {
              const bounds = chapter.getBoundingClientRect()
              const visibleHeight = Math.max(0, Math.min(bounds.bottom, bandBottom) - Math.max(bounds.top, bandTop))
              return { chapter, ratio: visibleHeight / Math.max(bounds.height, 1), visibleHeight }
            })
            .filter((candidate) => candidate.visibleHeight > 0)
            .sort((left, right) => right.ratio - left.ratio)[0]?.chapter
          const index = Number(activeChapter?.dataset.beatIndex)
          if (Number.isInteger(index)) setNightlifeBeatIndex(index)
        },
        { root, rootMargin: `-${triggerTop}px 0px -${triggerBottom}px 0px`, threshold: [0, 0.25, 0.5, 0.75, 1] },
      )

      chapters.forEach((chapter) => observer?.observe(chapter))
    }

    observeBeats()
    window.addEventListener('resize', observeBeats)
    return () => {
      window.removeEventListener('resize', observeBeats)
      observer?.disconnect()
    }
  }, [page, selectedNightlifeStory.id])

  function showNotification(message: string) {
    setNotification(message)
    window.setTimeout(() => setNotification(''), 3200)
  }

  function locateNearby() {
    if (!navigator.geolocation) {
      showNotification('Location is not available in this browser. Showing Observatory.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation([coords.latitude, coords.longitude])
        setLocationLabel('your location')
        showNotification('Showing nearby activities. Map pins stay approximate.')
      },
      () => showNotification('Location access was unavailable. Showing Observatory.'),
      { enableHighAccuracy: false, maximumAge: 300_000, timeout: 10_000 },
    )
  }

  function requestToJoin(activity: Activity) {
    if (activity.participantCount >= activity.capacity || requests.includes(activity.id)) return
    setJoiningId(activity.id)
    const nextRequests = [...requests, activity.id]
    setRequests(nextRequests)
    persist(REQUESTS_KEY, nextRequests)
    showNotification('Join request saved on this device; host approval is not connected in this demo.')
    setTimeout(() => setJoiningId(null), 800)
  }

  function toggleSaved(activity: Activity) {
    const nextSaved = saved.includes(activity.id)
      ? saved.filter((id) => id !== activity.id)
      : [...saved, activity.id]
    setSaved(nextSaved)
    persist(SAVED_KEY, nextSaved)
  }

  function createActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const title = String(formData.get('title') ?? '').trim()
    const description = String(formData.get('description') ?? '').trim()
    const category = String(formData.get('category') ?? 'Social') as Category
    const date = String(formData.get('date') ?? '')
    const time = String(formData.get('time') ?? '')
    const locationName = String(formData.get('location') ?? 'Observatory')
    const capacity = Number(formData.get('capacity'))
    const visibility = String(formData.get('visibility') ?? 'Local') as Visibility
    const minimumAge = Number(formData.get('minimumAge'))
    const maximumAgeValue = String(formData.get('maximumAge') ?? '').trim()
    const maximumAge = maximumAgeValue ? Number(maximumAgeValue) : undefined
    const selectedGenders = formData.getAll('genderCriteria').filter((value): value is string => typeof value === 'string')
    const genderCriteria = selectedGenders.filter(isGenderOption)
    const area = areas.find((item) => item.name === locationName) ?? areas[0]

    const minimumCapacity = activityToEdit?.participantCount ?? 2
    if (
      !title ||
      !description ||
      !date ||
      !time ||
      !Number.isInteger(capacity) ||
      capacity < minimumCapacity ||
      capacity > 100 ||
      !Number.isInteger(minimumAge) ||
      minimumAge < 18 ||
      minimumAge > 120 ||
      (maximumAge !== undefined &&
        (!Number.isInteger(maximumAge) || maximumAge < minimumAge || maximumAge > 120)) ||
      genderCriteria.length === 0
    ) {
      showNotification(`Check required fields, capacity (${minimumCapacity}–100), age range (18–120), and invite gender.`)
      return
    }

    const activity: Activity = {
      id: activityToEdit?.id ?? crypto.randomUUID(),
      title,
      category,
      date,
      time,
      location: area.name,
      host: 'Alex Morgan',
      hostInitials: 'AM',
      description,
      capacity,
      participantCount: activityToEdit?.participantCount ?? 1,
      visibility,
      lat: area.lat + (Math.random() - 0.5) * 0.002,
      lng: area.lng + (Math.random() - 0.5) * 0.002,
      minimumAge,
      maximumAge,
      genderCriteria: genderCriteria.includes('All genders') ? ['All genders'] : genderCriteria,
      hostedByMe: true,
    }
    const nextActivities = activityToEdit
      ? [activity, ...activities.filter((item) => item.id !== activityToEdit.id)]
      : [activity, ...activities]
    setActivities(nextActivities)
    persist(STORAGE_KEY, nextActivities.filter((item) => item.hostedByMe))
    setPage('Live')
    setIsCreateOpen(false)
    setActivityToEdit(null)
    showNotification(activityToEdit ? 'Your activity was updated on this device.' : 'Activity saved on this device; it is not visible to other users.')
  }

  function createHostedEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const title = String(formData.get('title') ?? '').trim()
    const venue = String(formData.get('venue') ?? '').trim()
    const area = String(formData.get('area') ?? '')
    const date = String(formData.get('date') ?? '')
    const time = String(formData.get('time') ?? '')
    const kind = String(formData.get('kind') ?? '')
    const ticketPrice = Number(formData.get('ticketPrice'))
    const capacity = Number(formData.get('capacity'))
    const agePolicy = String(formData.get('agePolicy') ?? '')
    const attendeeRules = String(formData.get('attendeeRules') ?? '').trim()
    const description = String(formData.get('description') ?? '').trim()
    const safetyAgreed = formData.get('safetyAgreement') === 'on'

    if (
      !title || !venue || !area || !date || !time || !kind || !agePolicy || !attendeeRules || !description ||
      !Number.isFinite(ticketPrice) || ticketPrice < 0 || ticketPrice > 100_000 ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > 10_000 ||
      !safetyAgreed
    ) {
      showNotification('Check the event details, ticket price, capacity, and required safety agreement.')
      return
    }

    const nextEvents = [{
      id: crypto.randomUUID(),
      title,
      venue,
      area,
      date,
      time,
      kind,
      ticketPrice,
      capacity,
      agePolicy,
      attendeeRules,
      description,
    }, ...hostedEvents]
    if (!persist(HOSTED_EVENTS_KEY, nextEvents)) {
      showNotification('Event could not be saved on this device. Check browser storage and try again.')
      return
    }

    setHostedEvents(nextEvents)
    setIsHostEventOpen(false)
    showNotification('Event saved on this device. Ticket payments and distribution are not connected.')
  }

  function reportActivity(activity: Activity) {
    showNotification(`Reports for “${activity.title}” are not sent to moderators in this demo.`)
    setSelectedActivity(null)
  }

  function blockHost(activity: Activity) {
    const nextBlockedHosts = blockedHosts.includes(activity.host) ? blockedHosts : [...blockedHosts, activity.host]
    setBlockedHosts(nextBlockedHosts)
    persist(BLOCKED_KEY, nextBlockedHosts)
    const hiddenIds = new Set(activities.filter((item) => item.host === activity.host).map((item) => item.id))
    const nextRequests = requests.filter((id) => !hiddenIds.has(id))
    const nextSaved = saved.filter((id) => !hiddenIds.has(id))
    setRequests(nextRequests)
    setSaved(nextSaved)
    persist(REQUESTS_KEY, nextRequests)
    persist(SAVED_KEY, nextSaved)
    setSelectedActivity(null)
    showNotification(`${activity.host}’s activities are hidden in this browser only.`)
  }

  function editActivity(activity: Activity) {
    setActivityToEdit(activity)
    setSelectedActivity(null)
    setIsCreateOpen(true)
  }

  function cancelActivity(activity: Activity) {
    const nextActivities = activities.filter((item) => item.id !== activity.id)
    setActivities(nextActivities)
    persist(STORAGE_KEY, nextActivities.filter((item) => item.hostedByMe))
    const nextRequests = requests.filter((id) => id !== activity.id)
    const nextSaved = saved.filter((id) => id !== activity.id)
    setRequests(nextRequests)
    setSaved(nextSaved)
    persist(REQUESTS_KEY, nextRequests)
    persist(SAVED_KEY, nextSaved)
    setSelectedActivity(null)
    showNotification('Your activity was removed from this device.')
  }

  const navItems: { label: Page; icon: typeof Compass }[] = [
    { label: 'Live', icon: Compass },
    { label: 'Create', icon: Plus },
    { label: 'Events', icon: Ticket },
    { label: 'Nightlife', icon: MoonStar },
    { label: 'Heatmap', icon: MapPin },
    { label: 'Forecast', icon: CloudSun },
  ]

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="site-header">
        <a className="brand" href="#" aria-label="SIDE QUESTS home" onClick={(event) => { event.preventDefault(); setPage('Live') }}>
          <span className="brand-mark"><ActivityIcon size={20} strokeWidth={2.7} /></span>
          <span>SIDE <b>QUESTS</b></span>
        </a>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              aria-current={page === label ? 'page' : undefined}
              aria-label={label}
              className={`nav-item ${page === label ? 'is-active' : ''}`}
              key={label}
              onClick={() => {
                setPage(label)
                if (label === 'Nightlife') {
                  if (nightlifeBeatsRef.current) nightlifeBeatsRef.current.scrollTop = 0
                  setNightlifeBeatIndex(0)
                }
                scrollToPageTop()
              }}
              type="button"
            >
              <Icon size={16} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="header-tools">
          {page === 'Live' && (
            <label className="search-field">
              <Search size={17} />
              <input aria-label="Search nearby side quests" onChange={(event) => setQuery(event.target.value)} placeholder="Search nearby" value={query} />
            </label>
          )}
          <button className="location-button" type="button" aria-label="Update nearby location" onClick={locateNearby}>
            <MapPin size={16} /><span>{locationLabel}</span>
          </button>
        </div>
      </header>

      <aside className="prototype-banner" role="note">
        <strong>Prototype only:</strong> quests, hosts, events, crowd estimates, tickets, join requests, and reports are sample or device-local data—not live, verified, or monitored. Age and gender preferences are host-provided and aren’t checked. Precise location is requested only when you choose it; OpenStreetMap may receive the map area you view. Don’t share private addresses or rely on this demo to arrange meetups.
      </aside>

      <main className="page-content" id="main-content" tabIndex={-1}>
        {page === 'Live' && (
          <section className="live-page">
            <div className="page-intro live-intro">
              <div>
                <p className="eyebrow"><span className="live-dot" /> OPEN SIDE QUESTS · {locationLabel.toUpperCase()}</p>
                <h1>Your neighbourhood,<br /><em>off the usual path.</em></h1>
                <p className="welcome-subtitle">Only live, local plans. Pick one and make today a story.</p>
              </div>
              <button className="primary-button" onClick={() => setPage('Create')} type="button"><Plus size={17} /> Create a side quest</button>
            </div>

            <section className="live-stage" aria-labelledby="live-heading">
              <div className="section-heading">
                <div><p className="eyebrow">RIGHT AROUND YOU</p><h2 id="live-heading">Local side quests</h2></div>
                <span className="live-count"><i /> {nearbyCount} live {nearbyCount === 1 ? 'quest' : 'quests'}</span>
              </div>
              {storageError && <div className="storage-notice" role="status">{storageError} Your changes may not persist after closing this tab.</div>}
              {visibleActivities.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon"><Compass size={23} /></span>
                  <h3>No local quests yet</h3>
                  <p>{query ? 'Try another search, or make the first plan in your area.' : 'Start a small plan nearby and give someone a reason to get out.'}</p>
                  <button className="primary-button" onClick={() => setPage('Create')} type="button"><Plus size={16} /> Create the first quest</button>
                </div>
              ) : (
                <div className="stacking-deck">
                  {visibleActivities.map((activity, index) => (
                    <div className={`stacked-card stacked-card-${index % 3}`} key={activity.id}>
                      <ActivityCard
                        activity={activity}
                        isRequested={requests.includes(activity.id)}
                        isSaved={saved.includes(activity.id)}
                        isJoining={joiningId === activity.id}
                        onOpen={() => setSelectedActivity(activity)}
                        onRequest={() => requestToJoin(activity)}
                        onSave={() => toggleSaved(activity)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="live-footer"><ShieldCheck size={15} /> Use public meetup areas. This prototype has no private messaging or host approval.</div>
            </section>
          </section>
        )}

        {page === 'Create' && (
          <section className="create-page">
            <div className="page-intro">
              <div>
                <p className="eyebrow">MAKE THE FIRST MOVE</p>
                <h1>Start a <em>side quest.</em></h1>
                <p className="welcome-subtitle">Keep it simple. Pick a place, invite your neighbourhood, see what happens.</p>
              </div>
              <span className="create-illustration"><Sparkles size={24} /></span>
            </div>
            <form className="quest-form" onSubmit={createActivity}>
              <label className="form-field form-full"><span>What are you planning?</span><input maxLength={70} name="title" placeholder="e.g. Sunset walk and snacks" required /></label>
              <label className="form-field"><span>Quest type</span><select name="category"><option>Social</option><option>Sports</option><option>Study</option><option>Outdoors</option><option>Food</option><option>Arts</option></select></label>
              <label className="form-field"><span>Who can find it?</span><select name="visibility" defaultValue="Local"><option>Local</option><option>Public</option><option>Friends</option></select></label>
              <label className="form-field"><span>Date</span><input min={dateOffset(0)} name="date" type="date" defaultValue={dateOffset(0)} required /></label>
              <label className="form-field"><span>Start time</span><input name="time" type="time" defaultValue="18:00" required /></label>
              <label className="form-field"><span>Area</span><select name="location">{areas.map((area) => <option key={area.name}>{area.name}</option>)}</select></label>
              <label className="form-field"><span>Guest spots</span><input max="100" min="2" name="capacity" type="number" defaultValue="8" required /></label>
              <label className="form-field"><span>Minimum age (18+)</span><input max="120" min="18" name="minimumAge" type="number" defaultValue="18" required /></label>
              <label className="form-field"><span>Maximum age (optional)</span><input max="120" min="18" name="maximumAge" placeholder="No upper limit" type="number" /></label>
              <GenderCriteriaFields defaultValue={['All genders']} />
              <label className="form-field form-full"><span>A little more about it</span><textarea maxLength={400} name="description" placeholder="What should people bring or know?" required rows={3} /></label>
              <div className="form-safety form-full"><ShieldCheck size={17} /><span>Use an approximate area. Age and gender are invitation preferences only; this demo doesn’t verify them or send invitations.</span></div>
              <div className="form-actions form-full">
                <button className="text-button" onClick={() => setPage('Live')} type="button">Back to live quests</button>
                <button className="primary-button" type="submit"><Plus size={16} /> Publish side quest</button>
              </div>
            </form>
          </section>
        )}

        {page === 'Events' && (
          <section className="events-page">
            <div className="page-intro">
              <div><p className="eyebrow">OUT IN THE CITY</p><h1>Big plans, <em>shared here.</em></h1><p className="welcome-subtitle">Concerts, community days, and other good reasons to go out.</p></div>
              <span className="events-note"><Ticket size={16} /> Public events</span>
            </div>
            <div className="coverflow-wrap">
              <button className="coverflow-arrow" type="button" aria-label="Previous event" onClick={() => setEventFocus((eventFocus + publicEvents.length - 1) % publicEvents.length)}><ChevronLeft size={21} /></button>
              <div className="coverflow" aria-label="Featured public events">
                {publicEvents.map((event, index) => {
                  const position = (index - eventFocus + publicEvents.length + Math.floor(publicEvents.length / 2)) % publicEvents.length - Math.floor(publicEvents.length / 2)
                  return (
                    <button
                      aria-label={`${event.kind}: ${event.title}, ${event.area}`}
                      aria-pressed={eventFocus === index}
                      className="cover-event"
                      data-position={position}
                      key={event.title}
                      onClick={() => setEventFocus(index)}
                      style={{ backgroundImage: `url("${event.image}")` }}
                      type="button"
                    >
                      <span className="event-kind-tag">{event.kind}</span>
                      <span className="cover-event-overlay">
                        <strong>{event.title}</strong>
                        <small>{event.area} · {formatActivityDate(event.date, event.time)}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
              <button className="coverflow-arrow" type="button" aria-label="Next event" onClick={() => setEventFocus((eventFocus + 1) % publicEvents.length)}><ChevronRight size={21} /></button>
            </div>
            <article className="event-detail">
              <div><p className="eyebrow">{selectedEvent.kind} <span>·</span> {selectedEvent.area.toUpperCase()}</p><h2>{selectedEvent.title}</h2><p>{selectedEvent.venue} · {formatActivityDate(selectedEvent.date, selectedEvent.time)}</p></div>
              <button className="primary-button" onClick={() => showNotification('Ticket checkout is not connected in this demo yet.')} type="button"><Ticket size={16} /> Get tickets <ArrowUpRight size={15} /></button>
            </article>
            <section aria-labelledby="host-event-heading" className="host-events-section">
              <div className="host-events-heading">
                <div><p className="eyebrow">YOUR EVENT, YOUR CROWD</p><h2 id="host-event-heading">Host an event</h2></div>
                {!isHostEventOpen && <button className="primary-button" onClick={() => setIsHostEventOpen(true)} type="button"><Plus size={16} /> Create an event</button>}
              </div>
              {isHostEventOpen && (
                <HostEventForm
                  onCancel={() => setIsHostEventOpen(false)}
                  onSubmit={createHostedEvent}
                />
              )}
              {hostedEvents.length > 0 && (
                <div className="hosted-event-list" aria-label="Events hosted on this device">
                  {hostedEvents.map((hostedEvent) => {
                    const fee = hostedEvent.ticketPrice * EVENT_FEE_RATE
                    return (
                      <article className="hosted-event-card" key={hostedEvent.id}>
                        <div className="hosted-event-topline"><span>{hostedEvent.kind} · {hostedEvent.area}</span><span>{formatActivityDate(hostedEvent.date, hostedEvent.time)}</span></div>
                        <h3>{hostedEvent.title}</h3>
                        <p>{hostedEvent.venue} · Up to {hostedEvent.capacity} guests · {hostedEvent.agePolicy}</p>
                        <p className="hosted-event-description">{hostedEvent.description}</p>
                        <p className="hosted-event-rules"><strong>Attendee rules:</strong> {hostedEvent.attendeeRules}</p>
                        <div className="hosted-event-price">
                          <strong>{hostedEvent.ticketPrice === 0 ? 'Free entry' : `${formatRand(hostedEvent.ticketPrice)} per ticket`}</strong>
                          {hostedEvent.ticketPrice > 0 && <span>10% fee {formatRand(fee)} · you receive {formatRand(hostedEvent.ticketPrice - fee)} per ticket</span>}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
              {hostedEvents.length === 0 && !isHostEventOpen && (
                <p className="host-events-empty">Set your ticket price and event safety rules. Your event and fee breakdown will be saved here on this device.</p>
              )}
            </section>
            <p className="prototype-note">Public listings are sample content. Hosted events are device-local prototypes: the 10% service fee is an estimate, and payments, ticket delivery, and event verification are not connected.</p>
          </section>
        )}

        {page === 'Nightlife' && (
          <section className="nightlife-page">
            <div className="page-intro nightlife-intro">
              <div>
                <p className="eyebrow">THE CITY AFTER DARK</p>
                <h1>Follow the <em>crowd.</em></h1>
                <p className="welcome-subtitle">Scroll through how the city’s busiest spots fill up and wind down through the night.</p>
              </div>
              <span className="nightlife-icon"><MoonStar size={25} /></span>
            </div>

            <div className="nightlife-place-picker">
              <label>
                <span>Choose a place</span>
                <select
                  aria-label="Choose a nightlife place"
                  onChange={(event) => {
                    if (nightlifeBeatsRef.current) nightlifeBeatsRef.current.scrollTop = 0
                    setNightlifeStoryId(event.target.value)
                    setNightlifeBeatIndex(0)
                    scrollToPageTop()
                  }}
                  value={nightlifeStoryId}
                >
                  {nightlifeStories.map((story) => (
                    <option key={story.id} value={story.id}>{story.place} · {story.area}</option>
                  ))}
                </select>
              </label>
              <span className="nightlife-place-type"><MapPin size={14} /> {selectedNightlifeStory.type}</span>
            </div>

            <div className="nightlife-story-grid">
              <article className="nightlife-scene">
                <div className="nightlife-scene-heading">
                  <span>{selectedNightlifeStory.area} · STORY MAP</span>
                  <strong>{selectedNightlifeBeat.activity}% activity</strong>
                </div>
                <div
                  aria-label={`Illustrative sample map at ${selectedNightlifeStory.place}, moving to ${selectedNightlifeBeat.spot}: ${selectedNightlifeBeat.activity} percent activity`}
                  className="nightlife-visual"
                  role="region"
                >
                  <MapContainer
                    key={selectedNightlifeStory.id}
                    center={selectedNightlifeBeat.location}
                    doubleClickZoom={false}
                    dragging={false}
                    keyboard={false}
                    scrollWheelZoom={false}
                    touchZoom={false}
                    zoom={16}
                    zoomControl={false}
                  >
                    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <NightlifeMapFocus center={selectedNightlifeBeat.location} />
                    <Circle center={selectedNightlifeBeat.location} radius={60 + selectedNightlifeBeat.activity * 1.1} pathOptions={{ color: '#d7ed65', fillColor: '#d7ed65', fillOpacity: 0.3, opacity: 0.8, weight: 2 }} />
                    <Marker
                      icon={L.divIcon({ className: 'nightlife-map-marker', html: '<span></span>', iconSize: [32, 32], iconAnchor: [16, 16] })}
                      key={selectedNightlifeBeat.spot}
                      position={selectedNightlifeBeat.location}
                      title={selectedNightlifeBeat.spot}
                    >
                      <Popup><strong>{selectedNightlifeBeat.spot}</strong><br />{selectedNightlifeBeat.activity}% illustrative activity</Popup>
                    </Marker>
                  </MapContainer>
                  <span className="nightlife-map-caption">ILLUSTRATIVE HOTSPOTS · NOT LIVE</span>
                </div>
                <div className="nightlife-progress" aria-label={`${selectedNightlifeBeat.activity}% sample activity`}>
                  <span style={{ width: `${selectedNightlifeBeat.activity}%` }} />
                </div>
                <div aria-atomic="true" aria-live="polite" className="nightlife-scene-copy">
                  <p className="eyebrow">CHAPTER {String(nightlifeBeatIndex + 1).padStart(2, '0')} / {selectedNightlifeStory.beats.length}</p>
                  <h2>{selectedNightlifeBeat.title}</h2>
                  <p>{selectedNightlifeBeat.story}</p>
                </div>
              </article>

              <aside className="nightlife-timeline">
                <p className="eyebrow">THE NIGHT, IN CHAPTERS</p>
                <h2>{selectedNightlifeStory.place}</h2>
                <p className="nightlife-timeline-intro">Scroll through the night to watch this sample place fill and wind down.</p>
                <div aria-label={`${selectedNightlifeStory.place} sample timeline`} className="nightlife-beats" ref={nightlifeBeatsRef}>
                  {selectedNightlifeStory.beats.map((beat, index) => (
                    <article
                      aria-current={nightlifeBeatIndex === index ? 'step' : undefined}
                      className={`nightlife-beat ${nightlifeBeatIndex === index ? 'is-active' : ''}`}
                      data-beat-index={index}
                      key={beat.time}
                    >
                      <span className="nightlife-beat-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="nightlife-beat-copy">
                        <small>{beat.time} · {beat.activity}% activity</small>
                        <strong>{beat.title}</strong>
                        <span>{beat.story}</span>
                      </span>
                    </article>
                  ))}
                </div>
                <div className="nightlife-safety-note">
                  Crowd levels are illustrative samples—not live occupancy, venue capacity, or individual tracking.
                </div>
              </aside>
            </div>

            <div className="nightlife-cta">
              <div>
                <p className="eyebrow">MAKE YOUR OWN CHAPTER</p>
                <h2>Turn the next stop into a side quest.</h2>
              </div>
              <button className="primary-button" onClick={() => setPage('Create')} type="button"><Plus size={16} /> Plan a side quest</button>
            </div>
            <p className="prototype-note">This storytelling timeline uses sample data. No live venue, crowd, event, or safety feed is connected.</p>
          </section>
        )}

        {page === 'Heatmap' && (
          <section className="heatmap-page">
            <div className="page-intro">
              <div><p className="eyebrow"><span className="live-dot" /> LIVE ACTIVITY SIGNALS</p><h1>Feel the city <em>moving.</em></h1><p className="welcome-subtitle">A live view of public and local quests around {locationLabel}.</p></div>
              <div className="signal-pill"><span className="live-dot" /> {areaActivities.length} open signals</div>
            </div>
            <div className="story-grid">
              <div className="heatmap-map map-frame">
                <MapContainer key={userLocation.join(',')} center={userLocation} zoom={13} scrollWheelZoom={false} zoomControl={false}>
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <MapControls center={userLocation} />
                  {areas.map((area) => {
                    const count = areaActivities.filter((activity) => activity.location === area.name).length
                    if (count === 0) return null
                    const fillColor = count >= 3 ? '#d95b3a' : count === 2 ? '#eea934' : '#f2d263'
                    return <Circle key={area.name} center={[area.lat, area.lng]} radius={400 + count * 250} pathOptions={{ color: fillColor, fillColor, fillOpacity: 0.3 + Math.min(count * 0.08, 0.28), opacity: 0.2, weight: 1 }} />
                  })}
                  {areaActivities.map((activity, index) => (
                    <Marker key={activity.id} position={[activity.lat, activity.lng]} icon={L.divIcon({ className: `event-marker event-marker-${index % 5}`, html: '<span></span>', iconSize: [30, 38], iconAnchor: [15, 34] })} eventHandlers={{ click: () => setSelectedActivity(activity) }}>
                      <Popup><strong>{activity.title}</strong><br />{activity.location} · {formatActivityDate(activity.date, activity.time)}</Popup>
                    </Marker>
                  ))}
                </MapContainer>
                <div className="map-radius-label"><span /> Activity is approximate</div>
              </div>
              <aside className="story-panel">
                <p className="eyebrow">THE NEIGHBOURHOOD STORY</p>
                <h2>{areaActivities.length ? 'A little more life around the corner.' : 'A quiet moment in the neighbourhood.'}</h2>
                <p>Every glow marks an open side quest. Stronger colour means more plans and people gathering nearby.</p>
                <div className="story-stat"><strong>{areaActivities.length.toString().padStart(2, '0')}</strong><span>open local signals</span></div>
                <div className="area-list">
                  {areas.map((area) => {
                    const count = areaActivities.filter((activity) => activity.location === area.name).length
                    return <div className="area-row" key={area.name}><span>{area.name}</span><span className="area-bar"><i style={{ width: `${Math.min(100, Math.max(8, count * 30))}%` }} /></span><b>{count}</b></div>
                  })}
                </div>
              </aside>
            </div>
            <p className="prototype-note">Map signals use sample listings and approximate areas. This prototype does not stream live GPS data. OpenStreetMap tile requests may reveal the viewed map area to its provider.</p>
          </section>
        )}

        {page === 'Forecast' && (
          <section className="forecast-page">
            <div className="page-intro">
              <div><p className="eyebrow">WHAT’S AHEAD</p><h1>Plan for the <em>good kind of busy.</em></h1><p className="welcome-subtitle">A neighbourhood outlook shaped by public events and local interest.</p></div>
              <span className="forecast-icon"><CloudSun size={24} /></span>
            </div>
            <div className="forecast-banner">
              <span className="forecast-sun"><CloudSun size={25} /></span>
              <div><p className="eyebrow">WEEKEND OUTLOOK · CAPE TOWN</p><h2>{selectedEvent.title} could make {selectedEvent.area} a little busier.</h2><p>Check the event calendar before picking your route or meet-up spot.</p></div>
            </div>
            <div className="forecast-grid">
              {publicEvents.map((event, index) => (
                <article className="forecast-card" key={event.title}>
                  <div className="forecast-card-top"><span className={`forecast-marker forecast-marker-${index}`}><Ticket size={16} /></span><span className="forecast-time">{formatActivityDate(event.date, event.time)}</span></div>
                  <p className="eyebrow">{event.area.toUpperCase()} · {event.kind.toUpperCase()}</p>
                  <h3>{event.title}</h3>
                  <div className="forecast-meter"><span style={{ width: `${event.crowd}%` }} /></div>
                  <div className="forecast-reading"><span>Expected area activity</span><strong>{event.crowd > 85 ? 'High' : event.crowd > 75 ? 'Building' : 'Steady'}</strong></div>
                </article>
              ))}
            </div>
            <div className="forecast-footnote"><ShieldCheck size={16} /><span>Forecasts are directional estimates based on sample public-event listings and local quest activity—not a live crowd or weather feed.</span></div>
          </section>
        )}
      </main>

      {notification && (
        <div className="toast" role="status">
          <div className="toast-content"><Check size={17} />{notification}</div>
          <div className="toast-progress"><div className="toast-progress-bar" /></div>
        </div>
      )}

      {selectedActivity && (
        <ActivityDetail
          activity={selectedActivity}
          isRequested={requests.includes(selectedActivity.id)}
          isSaved={saved.includes(selectedActivity.id)}
          onClose={() => setSelectedActivity(null)}
          onRequest={() => requestToJoin(selectedActivity)}
          onSave={() => toggleSaved(selectedActivity)}
          onReport={() => reportActivity(selectedActivity)}
          onBlock={() => blockHost(selectedActivity)}
          onEdit={() => editActivity(selectedActivity)}
          onCancel={() => cancelActivity(selectedActivity)}
          joiningId={joiningId}
        />
      )}

      {isCreateOpen && (
        <CreateActivityModal
          initialActivity={activityToEdit}
          onClose={() => { setIsCreateOpen(false); setActivityToEdit(null) }}
          onSubmit={createActivity}
        />
      )}
    </div>
  )
}

function MapControls({ center }: { center: [number, number] }) {
  const map = useMap()
  return (
    <div className="map-zoom-controls" onDoubleClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()}>
      <button type="button" aria-label="Zoom in" onClick={(event) => { event.stopPropagation(); map.setZoom(map.getZoom() + 1) }}>+</button>
      <button type="button" aria-label="Zoom out" onClick={(event) => { event.stopPropagation(); map.setZoom(map.getZoom() - 1) }}>−</button>
      <button type="button" aria-label="Recenter map" onClick={(event) => { event.stopPropagation(); map.setView(center, 13) }}><MapPin size={13} /></button>
    </div>
  )
}

function NightlifeMapFocus({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    if (prefersReducedMotion()) {
      map.setView(center, 16, { animate: false })
      return
    }
    map.flyTo(center, 16, { duration: 1.1 })
  }, [center, map])

  return null
}

function ActivityCard({
  activity,
  isRequested,
  isSaved,
  isJoining,
  onOpen,
  onRequest,
  onSave,
}: {
  activity: Activity
  isRequested: boolean
  isSaved: boolean
  isJoining: boolean
  onOpen: () => void
  onRequest: () => void
  onSave: () => void
}) {
  const isFull = activity.participantCount >= activity.capacity
  return (
    <article className="activity-card">
      <button className="card-image-button" type="button" onClick={onOpen} aria-label={`View ${activity.title}`}>
        <div className={`activity-image image-${categoryStyles[activity.category]}`}>
          <span className={`category-tag tag-${categoryStyles[activity.category]}`}>{activity.category}</span>
          <span className="visibility-tag"><MapPin size={11} /> {activity.visibility}</span>
          <span className="image-date"><CalendarDays size={12} /> {formatActivityDate(activity.date, activity.time)}</span>
        </div>
      </button>
      <div className="card-body">
        <div className="card-title-row">
          <button className="card-title" type="button" onClick={onOpen}>{activity.title}</button>
          <button className={`save-button ${isSaved ? 'is-saved' : ''}`} type="button" onClick={onSave} aria-label={isSaved ? 'Remove from saved activities' : 'Save activity'}>
            <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <div className="card-location"><MapPin size={13} /> {activity.location} <span>·</span> <span>Hosted by {activity.host}</span></div>
        <div className="card-bottom">
          <div className="attendee-stack"><span className="avatar attendee-one">{activity.hostInitials}</span><span className="avatar attendee-two">{activity.hostInitials}</span><span className="attendee-count">{activity.participantCount}/{activity.capacity} going</span></div>
          <button className={`join-button ${isRequested ? 'requested' : ''} ${isJoining ? 'joining' : ''}`} disabled={isFull || isRequested || isJoining} onClick={onRequest} type="button">
            {isJoining ? <><span className="spinner" /> Sending…</> : isRequested ? <><Check size={14} /> Requested</> : isFull ? 'Full' : 'Ask to join'}
          </button>
        </div>
      </div>
    </article>
  )
}

function ActivityDetail({
  activity,
  isRequested,
  isSaved,
  onClose,
  onRequest,
  onSave,
  onReport,
  onBlock,
  onEdit,
  onCancel,
  joiningId,
}: {
  activity: Activity
  isRequested: boolean
  isSaved: boolean
  onClose: () => void
  onRequest: () => void
  onSave: () => void
  onReport: () => void
  onBlock: () => void
  onEdit: () => void
  onCancel: () => void
  joiningId: string | null
}) {
  const isFull = activity.participantCount >= activity.capacity
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => trapFocus(panelRef.current!), [])
  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={panelRef} className="detail-panel" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <button className="close-button" type="button" onClick={onClose} aria-label="Close activity details"><X size={19} /></button>
        <div className={`detail-image image-${categoryStyles[activity.category]}`}>
          <span className={`category-tag tag-${categoryStyles[activity.category]}`}>{activity.category}</span>
          <span className="detail-date">{formatActivityDate(activity.date, activity.time)}</span>
        </div>
        <div className="detail-content">
          <div className="detail-location"><MapPin size={14} /> {activity.location}, Cape Town <span className="detail-approx">Approximate area</span></div>
          <h2 id="detail-title">{activity.title}</h2>
          <p className="detail-description">{activity.description}</p>
          <div className="detail-info-grid">
            <div><CalendarDays size={16} /><span><small>WHEN</small><strong>{formatActivityDate(activity.date, activity.time)}</strong></span></div>
            <div><Users size={16} /><span><small>WHO’S GOING</small><strong>{activity.participantCount} of {activity.capacity} spots</strong></span></div>
          </div>
          <div className="detail-audience">
            <div><small>AGE GUIDELINE</small><strong>{formatAgeRange(activity)}</strong></div>
            <div><small>INVITE GENDER</small><strong>{formatGenderCriteria(activity)}</strong></div>
            <p>These are host-provided preferences, not verified eligibility checks.</p>
          </div>
          <div className="host-row"><span className="avatar host-avatar">{activity.hostInitials}</span><div><small>HOSTED BY</small><strong>{activity.host}</strong></div><span className="host-badge">Unverified host</span></div>
          <div className="detail-safety"><ShieldCheck size={17} /><p><strong>Prototype safety note.</strong> Join requests aren’t sent to hosts, and this demo has no private messaging. Keep private addresses out of listings.</p></div>
          {activity.hostedByMe ? (
            <div className="detail-actions">
              <button className="save-detail" type="button" onClick={onEdit}>Edit activity</button>
              <button className="join-detail cancel-activity-button" type="button" onClick={onCancel}>Cancel activity</button>
            </div>
          ) : (
            <>
              <div className="detail-actions">
                <button className={`save-detail ${isSaved ? 'is-saved' : ''}`} type="button" onClick={onSave}><Heart size={17} fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? 'Saved' : 'Save'}</button>
                <button className={`join-detail ${joiningId === activity.id ? 'joining' : ''}`} type="button" disabled={isFull || isRequested || joiningId === activity.id} onClick={onRequest}>{joiningId === activity.id ? <><span className="spinner" /> Sending…</> : isRequested ? <><Check size={17} /> Request sent</> : isFull ? 'Activity full' : <>Request to join <ArrowUpRight size={16} /></>}</button>
              </div>
              <div className="detail-moderation"><button type="button" onClick={onReport}>Report activity</button><span>·</span><button type="button" onClick={onBlock}>Hide host</button><small>Reports aren’t sent; hiding applies only in this browser.</small></div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

function HostEventForm({ onCancel, onSubmit }: {
  onCancel: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  const [ticketPrice, setTicketPrice] = useState(0)
  const fee = ticketPrice * EVENT_FEE_RATE
  const hostAmount = ticketPrice - fee

  return (
    <form className="host-event-form" onSubmit={onSubmit}>
      <div className="host-event-form-heading">
        <p className="eyebrow">EVENT DETAILS</p>
        <p>Set a ticket price, publish attendee expectations, and plan for a safer event.</p>
      </div>
      <div className="create-form">
        <label className="form-field form-full"><span>Event name</span><input autoFocus maxLength={70} name="title" placeholder="e.g. Rooftop jazz night" required /></label>
        <label className="form-field"><span>Venue name (no private addresses)</span><input maxLength={80} name="venue" placeholder="e.g. The Old Biscuit Mill" required /></label>
        <label className="form-field"><span>Area</span><select defaultValue="Observatory" name="area"><option>Observatory</option><option>Rondebosch</option><option>Woodstock</option><option>Gardens</option><option>Mowbray</option><option>Green Point</option><option>City Centre</option><option>Waterfront</option></select></label>
        <label className="form-field"><span>Event type</span><select name="kind"><option>Concert</option><option>Festival</option><option>Market</option><option>Sports</option><option>Live music</option><option>Community</option></select></label>
        <label className="form-field"><span>Age policy</span><select name="agePolicy"><option>All ages</option><option>18+</option><option>21+</option></select></label>
        <label className="form-field"><span>Date</span><input min={dateOffset(0)} name="date" type="date" defaultValue={dateOffset(0)} required /></label>
        <label className="form-field"><span>Start time</span><input name="time" type="time" defaultValue="18:00" required /></label>
        <label className="form-field"><span>Ticket price (ZAR)</span><input max="100000" min="0" name="ticketPrice" onChange={(event) => setTicketPrice(Number(event.target.value))} required step="0.01" type="number" value={ticketPrice} /></label>
        <label className="form-field"><span>Guest capacity</span><input max="10000" min="1" name="capacity" required type="number" defaultValue="50" /></label>
        <div className="host-event-fee form-full" aria-live="polite">
          <strong>{ticketPrice === 0 ? 'Free entry' : `${formatRand(ticketPrice)} ticket`}</strong>
          <span>Platform fee (10%): {formatRand(fee)}</span>
          <span>Estimated host amount per ticket: {formatRand(hostAmount)}</span>
          <small>Estimate only. No payments or payouts are processed in this prototype.</small>
        </div>
        <label className="form-field form-full"><span>Event description</span><textarea maxLength={400} name="description" placeholder="What should guests expect?" required rows={3} /></label>
        <label className="form-field form-full"><span>Attendee rules</span><textarea maxLength={400} name="attendeeRules" placeholder="Set clear conduct, entry, and venue-specific expectations." required rows={3} /></label>
        <fieldset className="host-event-safety form-full">
          <legend><ShieldCheck size={15} /> Safety checklist</legend>
          <ul>
            <li>Use a public or venue-approved space; never post a private home address.</li>
            <li>Keep attendance within venue capacity and share entry and exit guidance.</li>
            <li>Set clear respectful-conduct rules and a plan for getting help if someone feels unsafe.</li>
            <li>Encourage guests to arrange trusted transport and look out for one another.</li>
          </ul>
          <label className="host-event-agreement"><input name="safetyAgreement" required type="checkbox" /> I have reviewed these precautions and will communicate event-specific safety rules to guests.</label>
        </fieldset>
      </div>
      <div className="host-event-actions">
        <button className="cancel-button" onClick={onCancel} type="button">Cancel</button>
        <button className="primary-button" type="submit"><Ticket size={16} /> Save event</button>
      </div>
    </form>
  )
}

function CreateActivityModal({ initialActivity, onClose, onSubmit }: {
  initialActivity: Activity | null
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  const isEditing = initialActivity !== null
  const modalRef = useRef<HTMLElement>(null)
  useEffect(() => trapFocus(modalRef.current!), [])
  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={modalRef} className="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
        <div className="modal-header">
          <div><span className="modal-kicker"><Sparkles size={13} /> {isEditing ? 'UPDATE YOUR PLAN' : 'MAKE A PLAN'}</span><h2 id="create-title">{isEditing ? 'Edit your activity.' : 'Start something good.'}</h2><p>{isEditing ? 'Keep the details up to date for everyone going.' : 'Bring your people together — or meet some new ones.'}</p></div>
          <button className="close-button" type="button" onClick={onClose} aria-label="Close form"><X size={19} /></button>
        </div>
        <form className="create-form" onSubmit={onSubmit}>
          <label className="form-field form-full"><span>What are you planning?</span><input autoFocus maxLength={70} name="title" placeholder="e.g. Sunday morning beach walk" defaultValue={initialActivity?.title ?? ''} required /></label>
          <label className="form-field"><span>Category</span><select name="category" defaultValue={initialActivity?.category ?? 'Social'}><option>Social</option><option>Sports</option><option>Study</option><option>Outdoors</option><option>Food</option><option>Arts</option></select></label>
          <label className="form-field"><span>Who can discover it?</span><select name="visibility" defaultValue={initialActivity?.visibility ?? 'Local'}><option>Friends</option><option>Local</option><option>Public</option></select><small className="form-hint">Friends-only stays private · Local quests appear nearby · Public quests appear on the area map</small></label>
          <label className="form-field"><span>Date</span><input min={dateOffset(0)} name="date" type="date" defaultValue={initialActivity?.date ?? dateOffset(0)} required /></label>
          <label className="form-field"><span>Start time</span><input name="time" type="time" defaultValue={initialActivity?.time ?? '18:00'} required /></label>
          <label className="form-field"><span>Approximate area</span><select name="location" defaultValue={initialActivity?.location ?? 'Observatory'}>{areas.map((area) => <option key={area.name}>{area.name}</option>)}</select></label>
          <label className="form-field"><span>How many people?</span><input max="100" min="2" name="capacity" type="number" defaultValue={initialActivity?.capacity ?? 8} required /></label>
          <label className="form-field"><span>Minimum age (18+)</span><input max="120" min="18" name="minimumAge" type="number" defaultValue={initialActivity?.minimumAge ?? 18} required /></label>
          <label className="form-field"><span>Maximum age (optional)</span><input max="120" min="18" name="maximumAge" placeholder="No upper limit" type="number" defaultValue={initialActivity?.maximumAge ?? ''} /></label>
          <GenderCriteriaFields defaultValue={initialActivity?.genderCriteria ?? ['All genders']} />
          <label className="form-field form-full"><span>Tell people a little more</span><textarea maxLength={400} name="description" placeholder="What should people know before they join?" defaultValue={initialActivity?.description ?? ''} required rows={3} /></label>
          <div className="form-safety form-full"><ShieldCheck size={16} /><span>Age and gender are invitation preferences only; this demo doesn’t verify them or send invitations.</span></div>
          <div className="form-actions form-full"><button className="cancel-button" onClick={onClose} type="button">Cancel</button><button className="primary-button" type="submit">{isEditing ? <Check size={16} /> : <Plus size={16} />} {isEditing ? 'Save changes' : 'Publish activity'}</button></div>
        </form>
      </section>
    </div>
  )
}

function GenderCriteriaFields({ defaultValue }: { defaultValue: GenderOption[] }) {
  const [selectedGenders, setSelectedGenders] = useState<GenderOption[]>(defaultValue)

  function toggleGender(gender: GenderOption) {
    if (gender === 'All genders') {
      setSelectedGenders(selectedGenders.includes(gender) ? [] : ['All genders'])
      return
    }

    const selectedWithoutAll = selectedGenders.filter((value) => value !== 'All genders')
    const nextSelection = selectedWithoutAll.includes(gender)
      ? selectedWithoutAll.filter((value) => value !== gender)
      : [...selectedWithoutAll, gender]
    setSelectedGenders(nextSelection)
  }

  return (
    <fieldset className="gender-criteria form-full">
      <legend>Who would you like to invite?</legend>
      <div className="gender-options">
        {genderOptions.map((gender) => (
          <label key={gender}>
            <input
              checked={selectedGenders.includes(gender)}
              name="genderCriteria"
              onChange={() => toggleGender(gender)}
              type="checkbox"
              value={gender}
            />
            <span>{gender}</span>
          </label>
        ))}
      </div>
      <small>Choose one or more groups, or select all genders. Guest gender isn’t collected or verified in this demo.</small>
    </fieldset>
  )
}

export default App
