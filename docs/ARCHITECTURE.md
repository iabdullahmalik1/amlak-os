# Architecture

## Stack

Vite 8, React 19, TypeScript 7, Tailwind CSS 4, Radix primitives, Motion, Zustand, Sonner and Lucide icons. The app is a single-page application with hash routes (`#/screen/param?query`), so it runs from any static host without server rewrites.

## Layers

```
src/
  os/            Amlak OS kernel: the domain model, journeys, roles, records and the store
    types.ts     Orgs, people, properties, listings, cases, tokens, funds, pools, ledger, consents, approvals
    journeys.ts  14 journey definitions: steps, owners, connectors and the rule each step enforces
    roles.ts     35 views: group, product, navigation, the actors each view acts as, and access
    seed/        Organisations, people, properties and every record the platform starts with
    store.ts     State, actions (advance a step, issue an offer, place an order, decide an approval)
                 and the side effects each completed step has on holdings, wallets, tokens and the ledger
    media.ts     Photo, avatar and logo helpers
  lib/           Formatting (AED, dates, percentages) and the hash router
  ui/            Design system: kit (buttons, cards, stats, tables, sheets, charts), domain components
                 (journey track, step action, case and listing cards) and the OS map
  shell/         Presenter bar and view picker, consumer shell, workspace shell, search and notifications
  brand/         Amlak tile, lockup, splash screen and Powered by DAO Proptech
  screens/       Screens by product: consumer/, pro, partner, developer, console, gov, shared
```

## How a journey moves

1. A case is created from a journey definition with its parties (customer, agent, bank, valuer and so on).
2. The active step names an actor. `canAct` matches the current view's actors and organisation against the case parties, so only the owner of the step sees the action.
3. Taking the action calls `advance`, which marks the step done, records who took it and when, logs an event for every party, and runs the step's side effects.
4. If the next step belongs to Amlak OS it completes on its own after a short interval (`scheduleAuto`), as an integration call would.
5. Every view reads the same store, so the next owner sees the step in their queue immediately.

Approvals use maker and checker: the person who raises an item cannot approve it, the platform administrator included.

## Access

`canOpen(role, screen)` in `roles.ts` decides what a view may open: the screens in its navigation, plus detail screens (a case, a property, a token, a fund) reached from them. The administrator view opens everything. A link to a screen outside a view's access opens that view's home.

## Records

State is kept in the browser under `amlak-os.v1`. Bump `version` in `store.ts` when the records change shape; saved views keep their role and theme and the records reload. **Restore records** resets to the starting state.

## Build

Workspaces (Pro, Partner Hub, Developers, console, supervisory) load on first use as separate chunks, so the Amlak app opens without them.
