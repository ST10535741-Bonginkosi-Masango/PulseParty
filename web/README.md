# SIDE QUESTS web prototype

A mobile-first local activity prototype built with React, TypeScript, Vite, and OpenStreetMap. The demo is centred on Observatory, Cape Town, and has six focused experiences:

- Live local side quests in a stacked-card landing page
- A dedicated side-quest creation form
- Public event discovery with a cover-flow presentation and ticket CTA
- A scroll-driven nightlife story following how busy city hotspots fill and wind down
- An activity heatmap with approximate map pins
- An event-informed neighbourhood forecast

The current version uses sample activities and browser `localStorage`; its default location is Observatory, Cape Town, and browser location is only requested when you press the location button. OpenStreetMap tile requests may reveal the viewed map area to its tile provider; sample event photos are loaded from Unsplash. Public events, ticket checkout, nightlife timelines, heatmap signals, and forecasts are prototype data and are not connected to organisers, venues, or live feeds.

This prototype does not include accounts, a friends graph, a server, host-side request approval, private messaging, notifications to other users, or a connected moderation service. Reports are not sent to moderators, and hiding a host only affects the current browser. Host profiles are unverified. Hosts can set an 18+ age guideline and choose gender preferences for display, but these preferences are not verified or enforced and guest gender is not collected. Do not use this prototype to arrange real-world meetups or enter private addresses or sensitive information.

## Run locally

```sh
npm install
npm run dev
```

## Verify

```sh
npm run build
npm run lint
```
