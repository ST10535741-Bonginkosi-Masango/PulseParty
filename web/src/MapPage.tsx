import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react'
import L from 'leaflet'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'

import './Revamp.css'

export type MapMode = 'live' | 'nightlife' | 'forecast'

type MapBeat = {
  id: string
  time: string
  activity: number
  title: string
  story: string
  spot: string
  location: [number, number]
}

type MapStory = {
  id: string
  place: string
  area: string
  type: string
  beats: MapBeat[]
}

const mapStories: MapStory[] = [
  {
    id: 'lower-main-road',
    place: 'Lower Main Road',
    area: 'Observatory',
    type: 'Popular nightlife strip',
    beats: [
      { id: 'lmr-1', time: '18:00', activity: 14, title: 'The first plans land', story: 'Friends start meeting for food. The street is still easy to move through.', spot: 'Dinner strip', location: [-33.9384, 18.4666] },
      { id: 'lmr-2', time: '20:00', activity: 38, title: 'Small quests connect', story: 'Dinner plans turn into live music, late coffee, and friends joining along the way.', spot: 'Live-music cluster', location: [-33.9371, 18.4682] },
      { id: 'lmr-3', time: '22:00', activity: 69, title: 'The strip comes alive', story: 'More venues fill in and groups start choosing their next stop together.', spot: 'Venue row', location: [-33.9362, 18.4672] },
      { id: 'lmr-4', time: '00:00', activity: 91, title: 'Peak of the night', story: 'The busiest chapter in this sample story. Plan a calm route home before heading out.', spot: 'Late-night hub', location: [-33.9378, 18.4692] },
    ],
  },
  {
    id: 'long-street',
    place: 'Long Street',
    area: 'Cape Town CBD',
    type: 'City-centre hotspot',
    beats: [
      { id: 'ls-1', time: '18:00', activity: 19, title: 'The evening starts slowly', story: 'Early diners and small groups begin arriving around the city centre.', spot: 'Early-evening corner', location: [-33.9234, 18.4174] },
      { id: 'ls-2', time: '20:00', activity: 47, title: 'More places join in', story: 'Restaurants and music spots bring a steady flow of people into the area.', spot: 'Restaurant cluster', location: [-33.9241, 18.4186] },
      { id: 'ls-3', time: '22:00', activity: 78, title: 'A lively middle chapter', story: 'The sample crowd builds as more groups move between venues.', spot: 'Music-and-dining row', location: [-33.9252, 18.4178] },
      { id: 'ls-4', time: '00:00', activity: 86, title: 'Late-night energy', story: 'The area stays busy in this example. Keep your group together and use trusted transport.', spot: 'Late-night hub', location: [-33.9245, 18.4158] },
    ],
  },
  {
    id: 'va-waterfront',
    place: 'V&A Waterfront',
    area: 'Waterfront',
    type: 'Waterfront hotspot',
    beats: [
      { id: 'vaw-1', time: '17:00', activity: 28, title: 'The waterfront wakes up', story: 'After-work meetups, visitors, and locals start filling the restaurants and promenade.', spot: 'Promenade meet-up', location: [-33.9076, 18.4206] },
      { id: 'vaw-2', time: '19:00', activity: 63, title: 'Dinner turns into a wander', story: 'Music, dinner plans, and the waterfront bring more people into the area.', spot: 'Restaurant terrace', location: [-33.9088, 18.4214] },
      { id: 'vaw-3', time: '21:00', activity: 87, title: 'The busiest chapter', story: 'The evening peak in this sample story, with venues and public spaces at their liveliest.', spot: 'Evening peak', location: [-33.9068, 18.4198] },
      { id: 'vaw-4', time: '23:00', activity: 42, title: 'A softer finish', story: 'The area quiets down as visitors head to their next stop or arrange a ride home.', spot: 'Quieter waterfront', location: [-33.9094, 18.4197] },
    ],
  },
]

const forecastBeats: MapBeat[] = [
  { id: 'fc-1', time: 'Tomorrow', activity: 72, title: 'Neighbourhood Night Market', story: 'Woodstock buzzing with evening market energy. Expect busy streets around the Old Biscuit Mill.', spot: 'Woodstock', location: [-33.9268, 18.4476] },
  { id: 'fc-2', time: 'In 3 days', activity: 84, title: 'Lentedag Festival', story: 'Rondebosch Common festival draws crowds. Plan transport early — parking will be tight.', spot: 'Rondebosch', location: [-33.9631, 18.4762] },
  { id: 'fc-3', time: 'In 7 days', activity: 92, title: 'Sunset Live Festival', story: 'Green Point Park concert. Peak activity around gates 1 hour before doors open.', spot: 'Green Point', location: [-33.9052, 18.4068] },
]

const areas = [
  { name: 'Observatory', lat: -33.9378, lng: 18.4678 },
  { name: 'Rondebosch', lat: -33.9631, lng: 18.4762 },
  { name: 'Woodstock', lat: -33.9268, lng: 18.4476 },
  { name: 'Gardens', lat: -33.9321, lng: 18.4116 },
  { name: 'Mowbray', lat: -33.9475, lng: 18.4752 },
]

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface MapPageProps {
  mapMode: MapMode
  setMapMode: (mode: MapMode) => void
  timelineIndex: number
  setTimelineIndex: (index: number | ((prev: number) => number)) => void
  areaActivities: Array<{
    id: string
    title: string
    category: string
    date: string
    time: string
    location: string
    host: string
    hostInitials: string
    description: string
    capacity: number
    participantCount: number
    visibility: string
    lat: number
    lng: number
  }>
  userLocation: [number, number]
  locationLabel: string
  formatActivityDate: (date: string, time: string) => string
  onSelectActivity: (activity: any) => void
  onCreateQuest: () => void
}

function MapFocus({ center }: { center: [number, number] }) {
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

export function MapPage({
  mapMode,
  setMapMode,
  timelineIndex,
  setTimelineIndex,
  areaActivities,
  userLocation,
  locationLabel,
  formatActivityDate,
  onSelectActivity,
  onCreateQuest,
}: MapPageProps) {
  const timelineRef = useRef<HTMLDivElement>(null)

  function getCurrentStory(): MapStory {
    return mapStories.find(s => s.id === 'lower-main-road')!
  }

  function getTimelineBeats(): MapBeat[] {
    switch (mapMode) {
      case 'nightlife':
        return getCurrentStory().beats
      case 'forecast':
        return forecastBeats
      default:
        return areaActivities.map((a) => ({
          id: a.id,
          time: formatActivityDate(a.date, a.time),
          activity: Math.min(100, Math.round((a.participantCount / a.capacity) * 100)),
          title: a.title,
          story: a.description,
          spot: a.location,
          location: [a.lat, a.lng],
        }))
    }
  }

  function stepTimeline(delta: number) {
    const beats = getTimelineBeats()
    setTimelineIndex((prev) => Math.max(0, Math.min(beats.length - 1, prev + delta)))
  }

  function isTimelineAtEnd(): boolean {
    return timelineIndex >= getTimelineBeats().length - 1
  }

  function getMapCenter(): [number, number] {
    const beats = getTimelineBeats()
    const beat = beats[timelineIndex] || beats[0]
    return beat?.location || userLocation
  }

  function getMapZoom(): number {
    return mapMode === 'live' ? 13 : 16
  }

  function getMapKey(): string {
    return `${mapMode}-${timelineIndex}`
  }

  function getSceneTitle(): string {
    switch (mapMode) {
      case 'live': return `LIVE · ${locationLabel.toUpperCase()}`
      case 'nightlife': return `${getCurrentStory().area} · STORY MAP`
      case 'forecast': return `FORECAST · ${forecastBeats[timelineIndex]?.spot?.toUpperCase() || 'CAPE TOWN'}`
      default: return 'MAP'
    }
  }

  function getActivityPercent(): number {
    const beats = getTimelineBeats()
    return beats[timelineIndex]?.activity || 0
  }

  function getMapAriaLabel(): string {
    const beat = getTimelineBeats()[timelineIndex]
    if (!beat) return 'Map view'
    return `Illustrative sample map at ${beat.spot}, ${beat.activity} percent activity`
  }

  function getMapCaption(): string {
    switch (mapMode) {
      case 'live': return 'LIVE ACTIVITY · APPROXIMATE AREAS'
      case 'nightlife': return 'ILLUSTRATIVE HOTSPOTS · NOT LIVE'
      case 'forecast': return 'FORECAST ESTIMATE · NOT LIVE'
      default: return ''
    }
  }

  function getChapterLabel(): string {
    const beats = getTimelineBeats()
    return `CHAPTER ${String(timelineIndex + 1).padStart(2, '0')} / ${beats.length}`
  }

  function getCurrentTitle(): string {
    return getTimelineBeats()[timelineIndex]?.title || ''
  }

  function getCurrentStoryText(): string {
    return getTimelineBeats()[timelineIndex]?.story || ''
  }

  function getTimelineLabel(): string {
    const beat = getTimelineBeats()[timelineIndex]
    return beat ? `${beat.time} · ${beat.activity}%` : ''
  }

  function getTimelineTitle(): string {
    switch (mapMode) {
      case 'live': return 'LIVE SIGNALS'
      case 'nightlife': return 'THE NIGHT, IN CHAPTERS'
      case 'forecast': return 'UPCOMING DAYS'
      default: return 'TIMELINE'
    }
  }

  function getTimelinePlace(): string {
    switch (mapMode) {
      case 'live': return locationLabel
      case 'nightlife': return getCurrentStory().place
      case 'forecast': return 'CAPE TOWN'
      default: return ''
    }
  }

  function getTimelineIntro(): string {
    switch (mapMode) {
      case 'live': return 'Tap a signal to see details. Live quests update in real-time.'
      case 'nightlife': return 'Scroll through the night to watch this sample place fill and wind down.'
      case 'forecast': return 'Swipe through upcoming days to see expected activity hotspots.'
      default: return ''
    }
  }

  function getSafetyNote(): string {
    switch (mapMode) {
      case 'live': return 'Signals show approximate activity from local quests. Not live GPS tracking.'
      case 'nightlife': return 'Crowd levels are illustrative samples—not live occupancy or individual tracking.'
      case 'forecast': return 'Forecasts are directional estimates based on sample events—not live crowd data.'
      default: return ''
    }
  }

  function renderMapLayers() {
    switch (mapMode) {
      case 'live': {
        return (
          <>
            <MapControls center={userLocation} />
            {areas.map((area) => {
              const count = areaActivities.filter((activity) => activity.location === area.name).length
              if (count === 0) return null
              const fillColor = count >= 3 ? '#d95b3a' : count === 2 ? '#eea934' : '#f2d263'
              return <Circle key={area.name} center={[area.lat, area.lng]} radius={400 + count * 250} pathOptions={{ color: fillColor, fillColor, fillOpacity: 0.3 + Math.min(count * 0.08, 0.28), opacity: 0.2, weight: 1 }} />
            })}
            {areaActivities.map((activity, index) => (
              <Marker key={activity.id} position={[activity.lat, activity.lng]} icon={L.divIcon({ className: `event-marker event-marker-${index % 5}`, html: '<span></span>', iconSize: [30, 38], iconAnchor: [15, 34] })} eventHandlers={{ click: () => onSelectActivity(activity) }}>
                <Popup><strong>{activity.title}</strong><br />{activity.location} · {formatActivityDate(activity.date, activity.time)}</Popup>
              </Marker>
            ))}
          </>
        )
      }
      case 'nightlife': {
        const beat = getTimelineBeats()[timelineIndex]
        return (
          <>
            <MapFocus center={beat.location} />
            <Circle center={beat.location} radius={60 + beat.activity * 1.1} pathOptions={{ color: '#d7ed65', fillColor: '#d7ed65', fillOpacity: 0.3, opacity: 0.8, weight: 2 }} />
            <Marker
              icon={L.divIcon({ className: 'nightlife-map-marker', html: '<span></span>', iconSize: [32, 32], iconAnchor: [16, 16] })}
              key={beat.spot}
              position={beat.location}
              title={beat.spot}
            >
              <Popup><strong>{beat.spot}</strong><br />{beat.activity}% illustrative activity</Popup>
            </Marker>
          </>
        )
      }
      case 'forecast': {
        const beat = getTimelineBeats()[timelineIndex]
        return (
          <>
            <MapFocus center={beat.location} />
            <Circle center={beat.location} radius={500 + beat.activity * 4} pathOptions={{ color: '#d7ed65', fillColor: '#d7ed65', fillOpacity: 0.25, opacity: 0.7, weight: 2 }} />
            <Marker
              icon={L.divIcon({ className: 'nightlife-map-marker', html: '<span></span>', iconSize: [32, 32], iconAnchor: [16, 16] })}
              key={beat.spot}
              position={beat.location}
              title={beat.spot}
            >
              <Popup><strong>{beat.spot}</strong><br />{beat.activity}% expected activity</Popup>
            </Marker>
          </>
        )
      }
      default:
        return null
    }
  }

  return (
    <section className="map-page">
      <div className="page-intro map-intro">
        <div>
          <p className="eyebrow"><span className="live-dot" /> LIVE MAP</p>
          <h1>Watch the city <em>breathe.</em></h1>
          <p className="welcome-subtitle">Live activity, nightlife stories, and multi-day forecast — one animated map.</p>
        </div>
        <div className="map-controls">
          <select
            aria-label="Map view mode"
            value={mapMode}
            onChange={(e) => {
              setMapMode(e.target.value as MapMode)
              setTimelineIndex(0)
            }}
          >
            <option value="live">Live Now</option>
            <option value="nightlife">Nightlife Story</option>
            <option value="forecast">3-Day Forecast</option>
          </select>
          <div className="timeline-controls" style={{ display: mapMode === 'live' ? 'none' : 'flex' }}>
            <button className="timeline-btn" onClick={() => stepTimeline(-1)} disabled={timelineIndex === 0} aria-label="Previous"><ChevronLeft size={18} /></button>
            <span className="timeline-label">{getTimelineLabel()}</span>
            <button className="timeline-btn" onClick={() => stepTimeline(1)} disabled={isTimelineAtEnd()} aria-label="Next"><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      <div className="map-story-grid">
        <article className="map-scene">
          <div className="map-scene-heading">
            <span>{getSceneTitle()}</span>
            <strong>{getActivityPercent()}% activity</strong>
          </div>
          <div
            aria-label={getMapAriaLabel()}
            className="map-visual"
            role="region"
          >
            <MapContainer
              key={getMapKey()}
              center={getMapCenter()}
              doubleClickZoom={false}
              dragging={mapMode === 'live'}
              keyboard={false}
              scrollWheelZoom={mapMode === 'live'}
              touchZoom={mapMode === 'live'}
              zoom={getMapZoom()}
              zoomControl={false}
            >
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapFocus center={getMapCenter()} />
              {renderMapLayers()}
            </MapContainer>
            <span className="map-caption">{getMapCaption()}</span>
          </div>
          <div className="map-progress" aria-label={`${getActivityPercent()}% activity`}>
            <span style={{ width: `${getActivityPercent()}%` }} />
          </div>
          <div aria-atomic="true" aria-live="polite" className="map-scene-copy">
            <p className="eyebrow">{getChapterLabel()}</p>
            <h2>{getCurrentTitle()}</h2>
            <p>{getCurrentStoryText()}</p>
          </div>
        </article>

        <aside className="map-timeline">
          <p className="eyebrow">{getTimelineTitle()}</p>
          <h2>{getTimelinePlace()}</h2>
          <p className="timeline-intro">{getTimelineIntro()}</p>
          <div aria-label={`${getTimelinePlace()} timeline`} className="map-beats" ref={timelineRef}>
            {getTimelineBeats().map((beat, index) => (
              <article
                aria-current={timelineIndex === index ? 'step' : undefined}
                className={`map-beat ${timelineIndex === index ? 'is-active' : ''}`}
                data-beat-index={index}
                key={beat.id}
              >
                <span className="map-beat-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="map-beat-copy">
                  <small>{beat.time} · {beat.activity}% activity</small>
                  <strong>{beat.title}</strong>
                  <span>{beat.story}</span>
                </span>
              </article>
            ))}
          </div>
          <div className="map-safety-note">
            {getSafetyNote()}
          </div>
        </aside>
      </div>

      <div className="map-cta">
        <div>
          <p className="eyebrow">MAKE YOUR MOVE</p>
          <h2>Turn the vibe into a side quest.</h2>
        </div>
        <button className="primary-button" onClick={onCreateQuest} type="button"><Plus size={16} /> Plan a side quest</button>
      </div>
      <p className="prototype-note">This map combines live signals, nightlife storytelling, and forecast estimates. No live venue, crowd, event, or safety feed is connected.</p>
    </section>
  )
}