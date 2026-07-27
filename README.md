# Casino Empire Tycoon

A dependency-free, text-driven casino management browser game. It runs entirely in the browser and saves locally with `localStorage`.

## Play locally

Open `index.html` in a browser, or run a local static server:

```bash
npx serve .
```

## Deploy to Vercel

1. Create a new GitHub repository.
2. Upload every file in this folder to the repository root.
3. In Vercel, select **Add New → Project** and import the repository.
4. Leave the framework preset as **Other** and deploy.

No environment variables, database, or build step are required.

## Current gameplay systems

- Weekly casino operations and financial simulation
- Procedurally generated Las Vegas rival casinos
- Facility construction and upgrades
- Staffing, managers, wages, morale, and training
- Slots, tables, hotel, dining, entertainment, sportsbook, poker, spa, security, surveillance, marketing, loyalty and retail
- Dynamic market trends and seasonal demand
- Strategy controls for pricing, reinvestment, comps, risk and marketing
- Story events with branching choices
- VIP contracts, inspections, reputation, heat and compliance
- Loans, debt repayment and emergency financing
- Achievements, milestones and legacy score
- Three manual save slots, autosave, export and import
- Multiple difficulties, property concepts and starting locations

## Editing

Most balance values and content are in the data sections at the top of `app.js`:

- `FACILITY_DEFS`
- `EVENTS`
- `CAMPAIGNS`
- `ARCHETYPES`
- `DIFFICULTIES`

The UI theme is controlled in `styles.css`.
