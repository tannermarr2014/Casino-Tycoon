/* Casino Empire Tycoon
   Dependency-free single-page simulation.
   All saves remain in the player's browser via localStorage. */

(() => {
  'use strict';

  const VERSION = '0.9.0';
  const AUTOSAVE_KEY = 'casinoEmpire.autosave.v1';
  const SLOT_PREFIX = 'casinoEmpire.slot.';
  const META_KEY = 'casinoEmpire.meta.v1';

  const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const numFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  const LOCATIONS = {
    strip: { name: 'Las Vegas Strip', cash: 1350000, rent: 66000, traffic: 1.28, competition: 1.24, description: 'Huge upside, huge overhead, and ruthless competition.' },
    downtown: { name: 'Downtown Las Vegas', cash: 1025000, rent: 39000, traffic: 1.02, competition: 0.96, description: 'Lower overhead with a loyal, value-driven crowd.' },
    outskirts: { name: 'Las Vegas Outskirts', cash: 875000, rent: 24000, traffic: 0.83, competition: 0.72, description: 'A patient build with room to expand and fewer direct rivals.' }
  };

  const ARCHETYPES = {
    luxury: { name: 'Luxury Resort', icon: '◆', description: 'High room rates, stronger VIP appeal, expensive service expectations.', cash: 150000, reputation: 8, vip: 6, satisfaction: 4, modifiers: { hotel: 1.18, spa: 1.22, tables: 1.08, wages: 1.12 } },
    entertainment: { name: 'Entertainment Palace', icon: '★', description: 'Shows and nightlife generate traffic, buzz, and volatile weeks.', cash: 90000, reputation: 5, vip: 2, satisfaction: 2, modifiers: { entertainment: 1.30, dining: 1.10, traffic: 1.08 } },
    value: { name: 'People’s Casino', icon: '♣', description: 'Affordable rooms, loyal locals, and high-volume slot play.', cash: 60000, reputation: 1, vip: -2, satisfaction: 6, modifiers: { slots: 1.22, loyalty: 1.18, roomPrice: 0.90 } },
    oldschool: { name: 'Old Vegas', icon: '♠', description: 'Table games, personal service, and classic casino atmosphere.', cash: 105000, reputation: 4, vip: 3, satisfaction: 3, modifiers: { tables: 1.22, poker: 1.16, marketing: 0.92 } },
    modern: { name: 'Modern Mega-Casino', icon: '⬡', description: 'Balanced growth, data-driven operations, and efficient expansion.', cash: 80000, reputation: 3, vip: 1, satisfaction: 3, modifiers: { surveillance: 1.15, marketing: 1.12, construction: 0.94 } }
  };

  const DIFFICULTIES = {
    relaxed: { name: 'Relaxed', description: 'More forgiving cash flow and gentler rivals.', revenue: 1.12, costs: 0.90, events: 0.82, rival: 0.88, startCash: 250000 },
    standard: { name: 'Standard', description: 'The intended tycoon challenge.', revenue: 1, costs: 1, events: 1, rival: 1, startCash: 0 },
    mogul: { name: 'Mogul', description: 'Thin margins, aggressive rivals, and harsher consequences.', revenue: 0.91, costs: 1.13, events: 1.18, rival: 1.17, startCash: -150000 }
  };

  const FACILITY_DEFS = {
    slots: { name: 'Slot Floor', icon: '◈', category: 'Gaming', baseCost: 95000, baseRevenue: 61000, staff: 7, capacity: 260, description: 'Reliable volume gaming and the financial backbone of most casinos.', effects: 'Revenue • guest volume' },
    tables: { name: 'Table Games', icon: '♠', category: 'Gaming', baseCost: 135000, baseRevenue: 79000, staff: 15, capacity: 120, description: 'Blackjack, roulette, craps and baccarat with higher upside and volatility.', effects: 'Revenue • VIP appeal' },
    poker: { name: 'Poker Room', icon: '♣', category: 'Gaming', baseCost: 112000, baseRevenue: 36000, staff: 9, capacity: 85, description: 'A reputation-driven room that attracts regulars and tournament traffic.', effects: 'Loyalty • reputation' },
    sportsbook: { name: 'Sportsbook', icon: '▤', category: 'Gaming', baseCost: 148000, baseRevenue: 50000, staff: 8, capacity: 150, description: 'Seasonal betting demand with major-event spikes and added compliance risk.', effects: 'Revenue • event spikes' },
    hotel: { name: 'Hotel Tower', icon: '▥', category: 'Resort', baseCost: 190000, baseRevenue: 47000, staff: 17, capacity: 170, description: 'Rooms keep guests on property and support every other department.', effects: 'Guest capacity • room revenue' },
    dining: { name: 'Dining Collection', icon: '✦', category: 'Resort', baseCost: 108000, baseRevenue: 31000, staff: 16, capacity: 140, description: 'Restaurants, buffets and bars that raise satisfaction and dwell time.', effects: 'Satisfaction • non-gaming revenue' },
    entertainment: { name: 'Showroom & Nightlife', icon: '★', category: 'Resort', baseCost: 172000, baseRevenue: 29000, staff: 12, capacity: 240, description: 'Headline acts, comedy, clubs and special events that create demand.', effects: 'Traffic • reputation' },
    spa: { name: 'Spa & Pool', icon: '≈', category: 'Resort', baseCost: 138000, baseRevenue: 23000, staff: 10, capacity: 95, description: 'Premium amenities that improve luxury appeal and hotel pricing.', effects: 'Satisfaction • VIP appeal' },
    retail: { name: 'Retail Promenade', icon: '◇', category: 'Resort', baseCost: 88000, baseRevenue: 20000, staff: 7, capacity: 100, description: 'Shops and attractions that monetize non-gamblers and families.', effects: 'Revenue • family traffic' },
    security: { name: 'Security Department', icon: '⬟', category: 'Operations', baseCost: 98000, baseRevenue: 0, staff: 13, capacity: 0, description: 'Protects guests, reduces theft, and controls dangerous incidents.', effects: 'Security • risk reduction' },
    surveillance: { name: 'Surveillance & Analytics', icon: '◉', category: 'Operations', baseCost: 124000, baseRevenue: 0, staff: 8, capacity: 0, description: 'Cameras, fraud detection and player analytics improve control.', effects: 'Compliance • hold efficiency' },
    marketing: { name: 'Marketing Office', icon: '↗', category: 'Operations', baseCost: 92000, baseRevenue: 0, staff: 7, capacity: 0, description: 'Campaign capacity, brand awareness and smarter guest acquisition.', effects: 'Traffic • campaign power' },
    loyalty: { name: 'Players Club', icon: '◎', category: 'Operations', baseCost: 108000, baseRevenue: 0, staff: 6, capacity: 0, description: 'Rewards, offers and host relationships turn visitors into regulars.', effects: 'Retention • VIP development' }
  };

  const CAMPAIGNS = [
    { id: 'locals', name: 'Locals Week', cost: 28000, duration: 3, traffic: 0.09, loyalty: 3, reputation: 0, description: 'Meal credits and slot offers for Southern Nevada residents.' },
    { id: 'digital', name: 'Digital Blitz', cost: 44000, duration: 4, traffic: 0.14, loyalty: 0, reputation: 1, description: 'Paid search, social clips and travel retargeting.' },
    { id: 'highroller', name: 'High-Roller Invitation', cost: 68000, duration: 3, traffic: 0.05, loyalty: 0, reputation: 2, vip: 7, description: 'Private hosts target wealthy guests with premium packages.' },
    { id: 'festival', name: 'Property Festival', cost: 92000, duration: 2, traffic: 0.27, loyalty: 1, reputation: 3, description: 'A weekend festival built to pack the property.' },
    { id: 'tour', name: 'National Travel Partnership', cost: 125000, duration: 6, traffic: 0.19, loyalty: 2, reputation: 4, description: 'Airline and travel-site packages broaden your reach.' },
    { id: 'comeback', name: 'Reputation Recovery', cost: 52000, duration: 4, traffic: 0.04, loyalty: 1, reputation: 7, description: 'Service guarantees and public outreach after bad press.' }
  ];

  const MANAGERS = [
    { name: 'Elena Voss', specialty: 'Hotel', facility: 'hotel', skill: 8, salary: 9200, trait: 'Raises room revenue and satisfaction.' },
    { name: 'Marcus Reed', specialty: 'Gaming', facility: 'tables', skill: 9, salary: 11800, trait: 'Improves table hold but can attract heat.' },
    { name: 'Dana Cho', specialty: 'Marketing', facility: 'marketing', skill: 8, salary: 8400, trait: 'Campaigns are cheaper and more effective.' },
    { name: 'Raymond Cole', specialty: 'Security', facility: 'security', skill: 7, salary: 7800, trait: 'Reduces incident probability.' },
    { name: 'Isabella Cruz', specialty: 'Food & Beverage', facility: 'dining', skill: 9, salary: 10100, trait: 'Improves dining revenue and guest satisfaction.' },
    { name: 'Victor Shaw', specialty: 'VIP Relations', facility: 'loyalty', skill: 8, salary: 9900, trait: 'Develops more VIPs and improves retention.' },
    { name: 'Avery Knox', specialty: 'Entertainment', facility: 'entertainment', skill: 9, salary: 10600, trait: 'Show events draw more traffic.' },
    { name: 'Nina Patel', specialty: 'Compliance', facility: 'surveillance', skill: 8, salary: 8900, trait: 'Reduces fines and inspection failures.' },
    { name: 'Tommy Bishop', specialty: 'Slots', facility: 'slots', skill: 7, salary: 7400, trait: 'Raises slot utilization and player loyalty.' },
    { name: 'Gene Park', specialty: 'Finance', facility: 'finance', skill: 9, salary: 12000, trait: 'Reduces interest and operating leakage.' }
  ];

  const RIVAL_PREFIX = ['Crown', 'Silver', 'Royal', 'Golden', 'Grand', 'Neon', 'Desert', 'Imperial', 'Sapphire', 'Lucky', 'Starlight', 'Crimson'];
  const RIVAL_SUFFIX = ['Palace', 'Mirage', 'Regency', 'Canyon', 'Monarch', 'Horizon', 'Oasis', 'Fortune', 'Pavilion', 'Resort', 'Club', 'Empire'];

  const ACHIEVEMENTS = [
    { id: 'firstProfit', icon: '₿', name: 'Black Ink', description: 'Finish a week with at least $100,000 profit.', test: s => s.records.bestProfit >= 100000 },
    { id: 'million', icon: '$', name: 'Liquid Millionaire', description: 'Hold $2,000,000 in cash.', test: s => s.cash >= 2000000 },
    { id: 'tenMillion', icon: '◆', name: 'Casino Mogul', description: 'Reach a $10,000,000 property valuation.', test: s => valuation(s) >= 10000000 },
    { id: 'topThree', icon: '③', name: 'Strip Contender', description: 'Climb into the top three in market power.', test: s => getPlayerRank(s) <= 3 },
    { id: 'numberOne', icon: '①', name: 'King of Vegas', description: 'Become the number-one casino in the market.', test: s => getPlayerRank(s) === 1 },
    { id: 'beloved', icon: '♥', name: 'Guest Favorite', description: 'Reach 90 satisfaction and 80 reputation.', test: s => s.satisfaction >= 90 && s.reputation >= 80 },
    { id: 'fiveYears', icon: 'V', name: 'Built to Last', description: 'Complete five full in-game years.', test: s => s.year >= 6 },
    { id: 'debtFree', icon: '✓', name: 'Paid in Full', description: 'Repay all debt after having borrowed at least $500,000.', test: s => s.debt <= 0 && s.records.maxDebt >= 500000 },
    { id: 'vip', icon: '♛', name: 'Whale Watcher', description: 'Build a roster of 50 VIP guests.', test: s => s.vipGuests >= 50 },
    { id: 'empire', icon: '▦', name: 'Everything Under One Roof', description: 'Own every facility at level 1 or higher.', test: s => Object.values(s.facilities).every(f => f.level >= 1) },
    { id: 'perfectInspection', icon: '◉', name: 'Spotless Books', description: 'Pass a major inspection with no violations.', test: s => s.records.perfectInspections >= 1 },
    { id: 'survivor', icon: '⚑', name: 'Against the Odds', description: 'Recover from less than $25,000 cash to over $750,000.', test: s => s.records.recovery }
  ];

  const EVENTS = [
    {
      id:'whale', tag:'VIP Opportunity', title:'A Whale Wants the Entire Top Floor',
      text:'A private host has brought in a wealthy international guest who wants privacy, credit, and a memorable weekend. The upside is enormous, but so is the exposure.',
      condition:s=>s.facilities.hotel.level>0 && s.facilities.tables.level>0,
      choices:[
        { label:'Roll out the gold carpet', desc:'Approve a premium package and generous credit.', hint:'Costs $85,000 • high upside • adds heat', cost:85000, effects:{ vipGuests:6, reputation:3, heat:7 }, random:[{chance:.62,effects:{cash:240000},log:'The guest played deep into the night and left your casino a major winner.'},{chance:1,effects:{cash:-145000,reputation:-2},log:'The guest beat the house and departed with an expensive story.'}] },
        { label:'Offer a controlled package', desc:'Limit the exposure while still providing a high-end experience.', hint:'Costs $35,000 • moderate upside', cost:35000, effects:{ vipGuests:3, reputation:1 }, random:[{chance:.68,effects:{cash:98000},log:'The controlled package produced a healthy return.'},{chance:1,effects:{cash:-38000},log:'The guest ran hot, but the loss stayed manageable.'}] },
        { label:'Decline the action', desc:'Protect the bankroll and avoid credit risk.', hint:'Safer • reputation may dip', effects:{reputation:-2,heat:-2}, log:'Your hosts quietly turned the guest away.' }
      ]
    },
    {
      id:'inspection', tag:'Regulatory', title:'Gaming Control Board Inspection',
      text:'Inspectors arrive without warning. They request cage records, surveillance logs, self-exclusion procedures, and staff certifications.',
      choices:[
        { label:'Cooperate completely', desc:'Give inspectors full access and dedicate staff to the review.', hint:'Costs $24,000 • outcome depends on compliance', cost:24000, custom:s=>inspectionOutcome(s,1.15) },
        { label:'Use outside compliance counsel', desc:'Bring in specialists to manage every request.', hint:'Costs $72,000 • safer outcome', cost:72000, custom:s=>inspectionOutcome(s,1.45) },
        { label:'Slow-walk the requests', desc:'Buy time, but risk angering the regulators.', hint:'Adds heat • dangerous', effects:{heat:9}, custom:s=>inspectionOutcome(s,.72) }
      ]
    },
    {
      id:'chef', tag:'Talent', title:'Celebrity Chef Looking for a Home',
      text:'A television chef wants to open a signature restaurant inside your property. The contract is expensive, but it could transform your dining profile.',
      condition:s=>s.facilities.dining.level>0,
      choices:[
        {label:'Sign the chef',desc:'Fund the build-out and announce the partnership.',hint:'Costs $180,000 • permanent dining boost',cost:180000,effects:{reputation:6,satisfaction:5},custom:s=>{s.perks.celebrityChef=true;addLog('The new signature restaurant becomes an instant reservation magnet.','good');}},
        {label:'Negotiate a pop-up residency',desc:'Run a short seasonal concept with lower commitment.',hint:'Costs $65,000 • 8-week boost',cost:65000,custom:s=>addModifier(s,'Chef Residency',8,{dining:1.22,traffic:.05,reputation:1})},
        {label:'Pass on the deal',desc:'Keep your current restaurant mix.',hint:'No cost',log:'The chef signs with a rival property instead.'}
      ]
    },
    {
      id:'jackpot', tag:'Gaming Floor', title:'The Jackpot Heard Across Vegas',
      text:'A guest hits a massive progressive jackpot. Cameras are already out, and the winner is celebrating on your slot floor.',
      condition:s=>s.facilities.slots.level>0,
      choices:[
        {label:'Turn it into a media event',desc:'Stage the payout, invite press, and build a campaign around the winner.',hint:'Costs $32,000 • traffic and reputation',cost:32000,effects:{reputation:5,satisfaction:3},custom:s=>addModifier(s,'Jackpot Buzz',5,{traffic:.16,slots:1.07})},
        {label:'Pay quietly and professionally',desc:'Handle the win without creating extra attention.',hint:'Small reputation gain',effects:{reputation:1,satisfaction:1,cash:-70000},log:'The jackpot was paid without drama.'},
        {label:'Challenge the machine result',desc:'Investigate aggressively before authorizing the payout.',hint:'Risky • could save money or cause scandal',random:[{chance:.20,effects:{cash:-10000,heat:-1},log:'Technicians confirmed a machine fault before the payout.'},{chance:1,effects:{cash:-115000,reputation:-10,satisfaction:-8,heat:8},log:'The jackpot was valid. Video of the delay went viral.'}]}
      ]
    },
    {
      id:'union', tag:'Staff', title:'Employees Discuss Organizing',
      text:'Housekeepers, food-service workers, and dealers are meeting after shifts. Their concerns center on scheduling, wages, and management respect.',
      choices:[
        {label:'Improve wages and scheduling',desc:'Make immediate changes before the dispute grows.',hint:'Costs $95,000 • morale boost • higher weekly payroll',cost:95000,effects:{staffMorale:12,reputation:2},custom:s=>{s.perks.laborAgreement=true;s.strategy.wages=Math.max(s.strategy.wages,62);addLog('A labor agreement stabilizes the workforce.','good');}},
        {label:'Meet and listen',desc:'Create a committee and address the worst complaints.',hint:'Costs $28,000 • moderate morale boost',cost:28000,effects:{staffMorale:6},log:'Management begins monthly workforce meetings.'},
        {label:'Fight the effort',desc:'Hire consultants and pressure supervisors to contain it.',hint:'Adds heat • reputation risk',cost:45000,effects:{staffMorale:-13,heat:7},random:[{chance:.55,effects:{reputation:-3},log:'The organizing push loses momentum, but resentment remains.'},{chance:1,effects:{reputation:-9,cash:-130000},log:'The conflict becomes public and ends in a costly settlement.'}]}
      ]
    },
    {
      id:'fight', tag:'Security', title:'Brawl Spills Out of the Nightclub',
      text:'A fight involving several guests has spilled into the casino. Security is trying to contain the scene while phones record everything.',
      condition:s=>s.facilities.entertainment.level>0,
      choices:[
        {label:'Lock down and respond hard',desc:'Deploy the full security team and remove everyone involved.',hint:'Depends on security level',custom:s=>securityOutcome(s,1.2)},
        {label:'De-escalate and comp bystanders',desc:'Use managers, medical support, and guest recovery offers.',hint:'Costs $38,000 • protects reputation',cost:38000,effects:{satisfaction:3},custom:s=>securityOutcome(s,1.0)},
        {label:'Minimize the incident',desc:'Keep the floor open and avoid creating a larger scene.',hint:'Risk of viral footage',random:[{chance:.38,effects:{cash:10000},log:'The incident faded without wider attention.'},{chance:1,effects:{reputation:-8,satisfaction:-6,heat:5,cash:-55000},log:'Viral footage made the casino appear unsafe.'}]}
      ]
    },
    {
      id:'convention', tag:'Sales', title:'A Major Convention Needs Rooms',
      text:'A national trade association needs a last-minute hotel block, meeting space, and food packages after another property canceled.',
      condition:s=>s.facilities.hotel.level>=2 && s.facilities.dining.level>0,
      choices:[
        {label:'Take the entire convention',desc:'Commit staff and inventory to the group.',hint:'High revenue • service strain',effects:{cash:175000,staffMorale:-4,satisfaction:-2,reputation:4},custom:s=>addModifier(s,'Convention Crowd',2,{traffic:.24,hotel:1.25,dining:1.18})},
        {label:'Take a smaller room block',desc:'Capture some business while protecting service levels.',hint:'Moderate guaranteed revenue',effects:{cash:76000,reputation:1},custom:s=>addModifier(s,'Convention Room Block',2,{traffic:.09,hotel:1.12})},
        {label:'Decline',desc:'Keep the property focused on leisure guests.',hint:'No effect',log:'The convention finds space at a competing resort.'}
      ]
    },
    {
      id:'cheat', tag:'Surveillance', title:'Suspected Advantage-Play Team',
      text:'Surveillance has identified a coordinated group moving between blackjack tables. They may be skilled players—or they may be cheating.',
      condition:s=>s.facilities.tables.level>0,
      choices:[
        {label:'Observe and build the case',desc:'Use surveillance and quietly track their play.',hint:'Best with strong surveillance',custom:s=>surveillanceOutcome(s)},
        {label:'Back them off immediately',desc:'End their play and trespass the group.',hint:'Protects bankroll • reputation risk',effects:{cash:42000,reputation:-1,heat:1},log:'The group left without incident, though some guests noticed.'},
        {label:'Let them keep playing',desc:'Assume they are simply skilled and welcome the action.',hint:'High variance',random:[{chance:.45,effects:{cash:130000,reputation:2},log:'The players eventually gave back their winnings.'},{chance:1,effects:{cash:-185000},log:'The team extracted a painful win before leaving town.'}]}
      ]
    },
    {
      id:'power', tag:'Operations', title:'Partial Power Failure',
      text:'A transformer problem knocks out lighting and systems in part of the property during a busy evening.',
      choices:[
        {label:'Activate emergency plan',desc:'Close affected areas, deploy staff, and compensate guests.',hint:'Costs $55,000 • safest response',cost:55000,effects:{satisfaction:2,security:2},log:'The emergency plan worked and guests praised the response.'},
        {label:'Keep operating around it',desc:'Move guests and keep as much action open as possible.',hint:'Revenue protected • incident risk',random:[{chance:.58,effects:{cash:35000,satisfaction:-2},log:'The property limped through the outage.'},{chance:1,effects:{cash:-85000,satisfaction:-8,reputation:-5,heat:3},log:'A guest injury turned the outage into a serious incident.'}]},
        {label:'Rent backup generators',desc:'Bring in temporary power equipment for several weeks.',hint:'Costs $95,000 • adds resilience',cost:95000,custom:s=>{s.perks.backupPower=true;addLog('Backup generators now protect the property from future outages.','good');}}
      ]
    },
    {
      id:'influencer', tag:'Publicity', title:'Influencer Wants a Comped Weekend',
      text:'A major travel creator promises extensive coverage in exchange for suites, meals, show tickets, and gambling credit.',
      choices:[
        {label:'Approve the full package',desc:'Give the creator complete access and premium treatment.',hint:'Costs $48,000 • uncertain publicity',cost:48000,random:[{chance:.66,effects:{reputation:6,satisfaction:2},custom:s=>addModifier(s,'Viral Travel Feature',5,{traffic:.17}),log:'The glowing property tour reaches millions.'},{chance:1,effects:{reputation:-4},log:'The creator posts a mocking review after losing at the tables.'}]},
        {label:'Offer a standard media rate',desc:'Provide access but no gambling credit.',hint:'Costs $12,000 • smaller effect',cost:12000,random:[{chance:.70,effects:{reputation:2},log:'The creator posts a fair, positive review.'},{chance:1,effects:{reputation:-1},log:'The creator barely mentions the property.'}]},
        {label:'Decline',desc:'Avoid setting a precedent for free stays.',hint:'No cost',log:'The request is declined.'}
      ]
    },
    {
      id:'fire', tag:'Emergency', title:'Kitchen Fire During Dinner Rush',
      text:'A grease fire shuts down one restaurant and triggers an evacuation of the surrounding dining area.',
      condition:s=>s.facilities.dining.level>0,
      choices:[
        {label:'Close and rebuild properly',desc:'Replace damaged equipment and retrain the kitchen team.',hint:'Costs $120,000 • permanent safety benefit',cost:120000,effects:{satisfaction:2},custom:s=>{s.perks.fireSuppression=true;addLog('The rebuilt kitchen has modern fire-suppression systems.','good');}},
        {label:'Make quick repairs',desc:'Reopen as soon as inspectors allow.',hint:'Costs $48,000 • condition damage',cost:48000,custom:s=>{s.facilities.dining.condition-=14;addLog('The restaurant reopened, but the rushed repair left wear behind.','bad');}},
        {label:'Blame the vendor',desc:'Fight over responsibility and delay the work.',hint:'May reduce cost • reputation risk',random:[{chance:.38,effects:{cash:-26000},custom:s=>{s.facilities.dining.condition-=10;},log:'The vendor accepted part of the repair bill.'},{chance:1,effects:{cash:-95000,reputation:-5,satisfaction:-4},custom:s=>{s.facilities.dining.condition-=18;},log:'The public dispute delayed reopening and angered guests.'}]}
      ]
    },
    {
      id:'heist', tag:'Security', title:'Cage Discrepancy After Midnight',
      text:'The morning count reveals a serious cash discrepancy. Only a small group of employees had access to the affected cage.',
      choices:[
        {label:'Launch a full internal investigation',desc:'Bring in forensic accountants and suspend access.',hint:'Costs $45,000 • depends on surveillance',cost:45000,custom:s=>surveillanceOutcome(s,1.15)},
        {label:'Handle it quietly',desc:'Absorb the loss and tighten procedures without publicity.',hint:'Costs $110,000 • avoids heat',cost:110000,effects:{heat:-2,security:1},log:'The loss is written off and new cage procedures are installed.'},
        {label:'Call law enforcement immediately',desc:'Make the case public and turn it over to detectives.',hint:'Adds heat • may recover funds',effects:{heat:5},random:[{chance:.55,effects:{cash:50000,reputation:1},log:'Investigators recovered much of the missing money.'},{chance:1,effects:{cash:-130000,reputation:-3},log:'The investigation stalled while headlines damaged the property.'}]}
      ]
    },
    {
      id:'headliner', tag:'Entertainment', title:'A Headliner Becomes Available',
      text:'A nationally known performer has an unexpected opening. Booking the act could sell out the property, but the guarantee is steep.',
      condition:s=>s.facilities.entertainment.level>0,
      choices:[
        {label:'Book the headliner',desc:'Pay the guarantee and launch a major ticket campaign.',hint:'Costs $210,000 • high upside',cost:210000,random:[{chance:.72,effects:{cash:350000,reputation:7},custom:s=>addModifier(s,'Sold-Out Headliner',3,{traffic:.30,dining:1.12,hotel:1.18}),log:'The run sells out and dominates local entertainment news.'},{chance:1,effects:{cash:70000,reputation:-2},log:'Ticket sales disappoint and the guarantee eats the margin.'}]},
        {label:'Offer a revenue-share deal',desc:'Reduce your guarantee in exchange for more upside to the artist.',hint:'Costs $80,000 • moderate result',cost:80000,effects:{cash:95000,reputation:3},custom:s=>addModifier(s,'Headliner Residency',2,{traffic:.14})},
        {label:'Pass',desc:'Protect cash and keep the current entertainment calendar.',hint:'No cost',log:'Another resort books the performer.'}
      ]
    },
    {
      id:'data', tag:'Technology', title:'Player Database Breach Attempt',
      text:'Your technology team detects suspicious access to loyalty-account data. The intrusion appears contained, but the scope is unclear.',
      condition:s=>s.facilities.loyalty.level>0,
      choices:[
        {label:'Disclose and investigate',desc:'Notify affected guests, regulators, and outside experts.',hint:'Costs $105,000 • protects long-term trust',cost:105000,effects:{heat:-3,reputation:1},custom:s=>{s.perks.cybersecurity=true;addLog('The investigation leads to a hardened security program.','good');}},
        {label:'Patch quietly',desc:'Fix the vulnerability without public disclosure.',hint:'Costs $30,000 • future scandal risk',cost:30000,random:[{chance:.64,effects:{heat:-1},log:'The intrusion appears to remain contained.'},{chance:1,effects:{cash:-260000,reputation:-12,heat:12},log:'Stolen guest data surfaces online weeks later.'}]},
        {label:'Deny there was an incident',desc:'Treat the alert as a false positive.',hint:'Extremely risky',random:[{chance:.30,effects:{cash:0},log:'No further evidence appears.'},{chance:1,effects:{cash:-380000,reputation:-17,satisfaction:-10,heat:18},log:'The breach becomes a full-scale regulatory crisis.'}]}
      ]
    },
    {
      id:'tourBus', tag:'Guest Traffic', title:'Tour Operator Proposes Daily Bus Service',
      text:'A regional tour company will bring several buses of guests each day in exchange for meal vouchers and gaming incentives.',
      choices:[
        {label:'Sign an exclusive contract',desc:'Commit to daily incentives and dedicated arrival space.',hint:'Costs $75,000 • 12-week traffic boost',cost:75000,custom:s=>addModifier(s,'Tour Bus Contract',12,{traffic:.12,slots:1.08,dining:1.06,satisfaction:-1})},
        {label:'Run a four-week test',desc:'Try a limited pilot before committing.',hint:'Costs $24,000 • short boost',cost:24000,custom:s=>addModifier(s,'Tour Bus Pilot',4,{traffic:.07,slots:1.04})},
        {label:'Decline',desc:'Avoid low-margin group traffic.',hint:'No effect',log:'The operator signs with a downtown rival.'}
      ]
    },
    {
      id:'review', tag:'Guest Experience', title:'A Brutal Review Goes Viral',
      text:'A detailed guest video shows a dirty room, a long check-in line, and a dismissive supervisor. It is spreading quickly.',
      condition:s=>s.facilities.hotel.level>0,
      choices:[
        {label:'Own it and fix it publicly',desc:'Refund the stay, retrain the team, and post the changes.',hint:'Costs $70,000 • restores trust',cost:70000,effects:{reputation:2,satisfaction:5,staffMorale:2},log:'The transparent response wins praise.'},
        {label:'Quietly reach a settlement',desc:'Compensate the guest and request an update.',hint:'Costs $34,000 • uncertain',cost:34000,random:[{chance:.58,effects:{reputation:1},log:'The guest updates the review after speaking with management.'},{chance:1,effects:{reputation:-4},log:'The settlement attempt leaks and fuels more criticism.'}]},
        {label:'Attack the reviewer',desc:'Claim the video is misleading and threaten legal action.',hint:'High reputation risk',random:[{chance:.18,effects:{reputation:1},log:'Some viewers question the creator’s motives.'},{chance:1,effects:{reputation:-11,satisfaction:-5,heat:3},log:'The aggressive response becomes a second viral story.'}]}
      ]
    },
    {
      id:'water', tag:'Operations', title:'Water Main Break',
      text:'A water main failure affects guest rooms, restaurants, and back-of-house operations on a high-occupancy weekend.',
      condition:s=>s.facilities.hotel.level>0,
      choices:[
        {label:'Relocate guests and repair immediately',desc:'Pay for other hotels, refunds, and emergency work.',hint:'Costs $160,000 • protects reputation',cost:160000,effects:{satisfaction:2,reputation:1},log:'Guests remember the strong recovery more than the outage.'},
        {label:'Repair while occupied',desc:'Keep most rooms open and compensate complaints individually.',hint:'Costs $72,000 • satisfaction hit',cost:72000,effects:{satisfaction:-5,reputation:-2},log:'The property stays open, but complaints pile up.'},
        {label:'Claim force majeure',desc:'Limit refunds and wait for normal contractors.',hint:'Cheapest • severe reputation risk',cost:22000,effects:{satisfaction:-11,reputation:-8},log:'Angry guests flood review sites with photos and stories.'}
      ]
    },
    {
      id:'film', tag:'Publicity', title:'Film Production Requests the Casino',
      text:'A streaming crime drama wants to shoot several scenes on your gaming floor overnight.',
      choices:[
        {label:'Host the production',desc:'Close selected areas and accommodate the crew.',hint:'Guaranteed revenue • publicity boost',effects:{cash:88000,reputation:4,satisfaction:-1},custom:s=>addModifier(s,'On-Screen Casino',6,{traffic:.06})},
        {label:'Demand a premium fee',desc:'Push for more money and stricter terms.',hint:'May lose the deal',random:[{chance:.46,effects:{cash:165000,reputation:3},custom:s=>addModifier(s,'On-Screen Casino',5,{traffic:.05}),log:'The production accepts the premium location fee.'},{chance:1,effects:{cash:0},log:'The production moves to another casino.'}]},
        {label:'Decline',desc:'Avoid disruption to operations.',hint:'No effect',log:'The production uses a soundstage instead.'}
      ]
    },
    {
      id:'storm', tag:'Market', title:'Dust Storm Disrupts Travel',
      text:'High winds and dust close roads and delay flights. Guest arrivals are falling, while stranded visitors are extending stays.',
      choices:[
        {label:'Offer stranded-guest packages',desc:'Discount rooms and meals to fill the property.',hint:'Costs $25,000 • offsets traffic loss',cost:25000,custom:s=>addModifier(s,'Storm Stay Packages',2,{traffic:-.02,hotel:1.15,dining:1.10,satisfaction:2})},
        {label:'Hold prices',desc:'Take advantage of limited room supply.',hint:'Higher room revenue • satisfaction risk',custom:s=>addModifier(s,'Storm Pricing',2,{traffic:-.10,hotel:1.32,satisfaction:-5})},
        {label:'Operate normally',desc:'Accept the disruption and avoid special programs.',hint:'Temporary traffic decline',custom:s=>addModifier(s,'Travel Disruption',2,{traffic:-.15})}
      ]
    },
    {
      id:'host', tag:'Talent', title:'A Rival’s Top Casino Host Calls',
      text:'A star executive host wants to bring a book of high-value guests to your property. The rival will not let them leave quietly.',
      condition:s=>s.facilities.loyalty.level>0,
      choices:[
        {label:'Hire the host',desc:'Pay a signing package and accept the competitive fallout.',hint:'Costs $130,000 • gains VIPs • rival pressure',cost:130000,effects:{vipGuests:10,reputation:2,heat:3},custom:s=>{s.perks.starHost=true;addLog('The new host arrives with a valuable guest network.','good');}},
        {label:'Offer a consulting deal',desc:'Use the host to improve your program without poaching accounts.',hint:'Costs $52,000 • loyalty benefit',cost:52000,effects:{loyalty:6},custom:s=>addModifier(s,'Host Consulting',8,{loyalty:1.15,vip:2})},
        {label:'Decline',desc:'Avoid a talent war with the larger rival.',hint:'No effect',log:'The host remains with the rival.'}
      ]
    },
    {
      id:'charity', tag:'Community', title:'Local Charity Requests a Gala',
      text:'A respected local nonprofit asks you to donate the ballroom, catering, and a cash contribution for its annual gala.',
      choices:[
        {label:'Become presenting sponsor',desc:'Make the property the center of the event.',hint:'Costs $95,000 • strong reputation boost',cost:95000,effects:{reputation:8,satisfaction:2,heat:-2},log:'The gala becomes one of the city’s most visible charity events.'},
        {label:'Donate space only',desc:'Support the event without a large cash contribution.',hint:'Costs $32,000 • reputation boost',cost:32000,effects:{reputation:3},log:'The charity thanks the casino publicly.'},
        {label:'Decline',desc:'Keep charitable giving within the existing budget.',hint:'Small reputation risk',effects:{reputation:-1},log:'The gala moves to another property.'}
      ]
    },
    {
      id:'machineVendor', tag:'Capital', title:'Slot Vendor Offers a New Cabinet',
      text:'A manufacturer offers early access to a new slot cabinet with strong test results. The revenue share is expensive.',
      condition:s=>s.facilities.slots.level>0,
      choices:[
        {label:'Install a full bank',desc:'Fund a prominent installation and promotional launch.',hint:'Costs $145,000 • permanent slot boost',cost:145000,custom:s=>{s.perks.newSlots=(s.perks.newSlots||0)+1;addLog('The new cabinet becomes one of the floor’s strongest performers.','good');}},
        {label:'Install a small test bank',desc:'Measure performance before making a larger commitment.',hint:'Costs $52,000 • 10-week boost',cost:52000,custom:s=>addModifier(s,'New Slot Test Bank',10,{slots:1.12})},
        {label:'Pass',desc:'Keep the current machine mix.',hint:'No effect',log:'A rival takes the early-access cabinet.'}
      ]
    },
    {
      id:'foodPoison', tag:'Crisis', title:'Possible Foodborne Illness Cluster',
      text:'Several guests report becoming ill after eating at the same buffet. Health officials are asking questions.',
      condition:s=>s.facilities.dining.level>0,
      choices:[
        {label:'Close the buffet voluntarily',desc:'Bring in inspectors and replace questionable inventory.',hint:'Costs $125,000 • protects long-term trust',cost:125000,effects:{reputation:1,heat:-2},custom:s=>{s.facilities.dining.condition=Math.min(100,s.facilities.dining.condition+8);addLog('The voluntary closure prevents a wider outbreak.','good');}},
        {label:'Deep clean overnight',desc:'Keep the issue quiet and reopen the next day.',hint:'Costs $45,000 • risky',cost:45000,random:[{chance:.58,effects:{reputation:-1},log:'No additional cases are reported.'},{chance:1,effects:{cash:-240000,reputation:-13,satisfaction:-9,heat:13},log:'More guests become ill and the health district orders a closure.'}]},
        {label:'Deny responsibility',desc:'Point to other restaurants the guests visited.',hint:'Extremely risky',random:[{chance:.24,effects:{reputation:-2},log:'The story fades without a confirmed source.'},{chance:1,effects:{cash:-325000,reputation:-18,satisfaction:-11,heat:16},log:'Lab results trace the outbreak to your buffet.'}]}
      ]
    },
    {
      id:'loanShark', tag:'Finance', title:'Private Capital Offers Fast Money',
      text:'An aggressive private lender offers immediate expansion funding with almost no underwriting. The interest and covenants are severe.',
      condition:s=>s.cash<500000,
      choices:[
        {label:'Take the $750,000 loan',desc:'Inject capital now and accept expensive terms.',hint:'Adds $750,000 cash • 18% interest',custom:s=>takeLoan(s,750000,.18,'Private Capital Note')},
        {label:'Negotiate a smaller facility',desc:'Borrow less at somewhat better terms.',hint:'Adds $350,000 cash • 14% interest',custom:s=>takeLoan(s,350000,.14,'Bridge Note')},
        {label:'Walk away',desc:'Preserve flexibility and solve the cash problem internally.',hint:'No effect',log:'You decline the expensive money.'}
      ]
    },
    {
      id:'roomRenovation', tag:'Property', title:'Rooms Are Showing Their Age',
      text:'Guest surveys increasingly mention worn carpet, dated bathrooms, and old furniture in the hotel tower.',
      condition:s=>s.facilities.hotel.level>0 && s.facilities.hotel.condition<82,
      choices:[
        {label:'Renovate an entire room block',desc:'Make a visible capital investment in the hotel product.',hint:'Costs $190,000 • restores condition and pricing power',cost:190000,effects:{satisfaction:5,reputation:3},custom:s=>{s.facilities.hotel.condition=Math.min(100,s.facilities.hotel.condition+28);addLog('The renovated rooms command better rates.','good');}},
        {label:'Refresh soft goods',desc:'Replace linens, carpet, and worn furniture selectively.',hint:'Costs $78,000 • moderate condition gain',cost:78000,effects:{satisfaction:2},custom:s=>{s.facilities.hotel.condition=Math.min(100,s.facilities.hotel.condition+14);}},
        {label:'Delay the work',desc:'Keep rooms open and conserve cash.',hint:'Condition and satisfaction decline',effects:{satisfaction:-4},custom:s=>{s.facilities.hotel.condition-=5;addLog('More room complaints arrive as the renovation is delayed.','bad');}}
      ]
    },
    {
      id:'parking', tag:'Property', title:'Parking Capacity Is Becoming a Problem',
      text:'Guests are circling for spaces on busy nights, and rideshare congestion is backing up the main entrance.',
      condition:s=>s.week>10,
      choices:[
        {label:'Build a structured parking expansion',desc:'Create long-term capacity and improve arrivals.',hint:'Costs $260,000 • permanent traffic benefit',cost:260000,effects:{satisfaction:4},custom:s=>{s.perks.parking=true;addLog('The new parking structure improves peak-night access.','good');}},
        {label:'Lease nearby overflow lots',desc:'Add shuttle service and temporary capacity.',hint:'Costs $55,000 • 16-week benefit',cost:55000,custom:s=>addModifier(s,'Overflow Parking',16,{traffic:.05,satisfaction:1})},
        {label:'Raise valet prices',desc:'Use pricing to reduce congestion and add revenue.',hint:'Immediate cash • satisfaction decline',effects:{cash:45000,satisfaction:-4},custom:s=>addModifier(s,'Premium Valet Pricing',6,{traffic:-.03})}
      ]
    },
    {
      id:'tournament', tag:'Poker', title:'Regional Poker Tour Seeks a Venue',
      text:'A respected tournament operator wants to stage a week-long series at your casino.',
      condition:s=>s.facilities.poker.level>0,
      choices:[
        {label:'Guarantee the tournament',desc:'Fund prize guarantees and dedicate ballroom space.',hint:'Costs $150,000 • strong traffic and poker boost',cost:150000,random:[{chance:.70,effects:{cash:260000,reputation:6},custom:s=>addModifier(s,'Poker Tour Stop',4,{traffic:.18,poker:1.35,hotel:1.12}),log:'The series exceeds its guarantee and draws a deep field.'},{chance:1,effects:{cash:40000,reputation:1},custom:s=>addModifier(s,'Poker Tour Stop',3,{traffic:.09,poker:1.14}),log:'The field is smaller than expected, but the event remains respectable.'}]},
        {label:'Host without a guarantee',desc:'Provide the venue while limiting financial risk.',hint:'Costs $45,000 • moderate boost',cost:45000,effects:{reputation:2},custom:s=>addModifier(s,'Poker Weekend',3,{traffic:.08,poker:1.18})},
        {label:'Decline',desc:'Avoid tying up space and staff.',hint:'No effect',log:'The tour chooses a competing poker room.'}
      ]
    },
    {
      id:'celebrity', tag:'VIP Opportunity', title:'Celebrity Birthday Party',
      text:'A celebrity team wants to host a private birthday event with strict privacy requirements and a long guest list.',
      condition:s=>s.facilities.entertainment.level>0,
      choices:[
        {label:'Close the club for the party',desc:'Accept the buyout and provide top-level security.',hint:'Costs $60,000 • strong publicity upside',cost:60000,random:[{chance:.73,effects:{cash:180000,reputation:5,vipGuests:3},log:'The party becomes the weekend’s hottest invitation.'},{chance:1,effects:{cash:65000,reputation:-3},log:'Guests complain about closures while the celebrity avoids publicity.'}]},
        {label:'Host a smaller VIP section',desc:'Keep most of the venue operating normally.',hint:'Moderate guaranteed return',effects:{cash:72000,reputation:2,vipGuests:1},log:'The party runs smoothly without taking over the property.'},
        {label:'Decline',desc:'Avoid disruption and privacy risk.',hint:'No effect',log:'Another nightclub hosts the party.'}
      ]
    },
    {
      id:'dealerError', tag:'Gaming Floor', title:'Dealer Error at a High-Limit Table',
      text:'A dealer mistakenly pays a large losing wager. The guest insists the payout should stand, and surveillance confirms the mistake.',
      condition:s=>s.facilities.tables.level>0,
      choices:[
        {label:'Honor the payout',desc:'Treat the mistake as the casino’s responsibility.',hint:'Costs $78,000 • reputation and morale gain',cost:78000,effects:{reputation:3,staffMorale:2,satisfaction:2},log:'The guest praises the casino’s integrity.'},
        {label:'Ask for the chips back',desc:'Politely explain the error and reverse the payout.',hint:'May recover funds • guest reaction uncertain',random:[{chance:.52,effects:{cash:-8000},log:'The guest returns the chips after reviewing the footage.'},{chance:1,effects:{cash:-78000,reputation:-5,satisfaction:-4},log:'The guest refuses and publicly criticizes management.'}]},
        {label:'Discipline the dealer publicly',desc:'Use the incident to send a message to staff.',hint:'Morale hit • small control gain',effects:{staffMorale:-8,security:1,reputation:-2},log:'The public discipline creates fear across the gaming floor.'}
      ]
    },
    {
      id:'construction', tag:'Capital', title:'Contractor Finds Hidden Structural Work',
      text:'During an upgrade, the contractor uncovers old wiring and structural issues that were not in the original estimate.',
      condition:s=>s.records.upgrades>2,
      choices:[
        {label:'Fix everything now',desc:'Approve the change order and bring the area fully up to standard.',hint:'Costs $175,000 • permanent maintenance benefit',cost:175000,custom:s=>{s.perks.infrastructure=true;addLog('The hidden infrastructure issues are fully corrected.','good');}},
        {label:'Fix only the immediate problem',desc:'Contain cost and keep the project moving.',hint:'Costs $72,000 • moderate risk',cost:72000,random:[{chance:.78,effects:{},log:'The limited repair holds.'},{chance:1,effects:{cash:-120000},log:'A second failure forces emergency work.'}]},
        {label:'Dispute the change order',desc:'Stop work and challenge the contractor.',hint:'Delay and reputation risk',effects:{cash:-25000,reputation:-1},custom:s=>addModifier(s,'Construction Dispute',3,{traffic:-.03,satisfaction:-2})}
      ]
    },
    {
      id:'freeDrinks', tag:'Strategy', title:'Competitor Launches Aggressive Free-Drink Policy',
      text:'A nearby rival is heavily promoting free drinks and low table minimums to steal value-conscious guests.',
      choices:[
        {label:'Match the offer',desc:'Increase beverage comps and lower minimums temporarily.',hint:'Costs $42,000 • protects traffic',cost:42000,custom:s=>addModifier(s,'Matched Rival Offer',4,{traffic:.07,slots:1.05,tables:.96,satisfaction:2})},
        {label:'Differentiate on service',desc:'Fund floor hosts and faster drink service without cutting minimums.',hint:'Costs $65,000 • satisfaction and reputation',cost:65000,effects:{satisfaction:5,reputation:2},custom:s=>addModifier(s,'Service Push',5,{traffic:.04})},
        {label:'Ignore the promotion',desc:'Trust your existing positioning.',hint:'Temporary traffic loss',custom:s=>addModifier(s,'Rival Promotion',4,{traffic:-.08})}
      ]
    },
    {
      id:'award', tag:'Industry', title:'Nominated for a Major Resort Award',
      text:'Your property is a finalist for a respected hospitality award. Judges will visit anonymously over the next several weeks.',
      condition:s=>s.reputation>=45 && s.satisfaction>=55,
      choices:[
        {label:'Launch an all-property service push',desc:'Add staff, training, inspections, and guest-recovery authority.',hint:'Costs $110,000 • strong chance to win',cost:110000,effects:{staffMorale:3,satisfaction:5},random:[{chance:.74,effects:{reputation:12},custom:s=>{s.records.awards++;addModifier(s,'Award-Winning Resort',12,{traffic:.10,hotel:1.08});},log:'The casino wins the award and enjoys months of positive attention.'},{chance:1,effects:{reputation:2},log:'The property finishes as a finalist but does not win.'}]},
        {label:'Focus only on visible areas',desc:'Polish arrival, lobby, high-limit, and premium rooms.',hint:'Costs $45,000 • moderate chance',cost:45000,random:[{chance:.42,effects:{reputation:9},custom:s=>{s.records.awards++;},log:'The targeted polish is enough to win the award.'},{chance:1,effects:{reputation:1},log:'Judges notice inconsistent service beyond the lobby.'}]},
        {label:'Operate normally',desc:'Let the property speak for itself.',hint:'Low-cost, low-probability outcome',random:[{chance:.22,effects:{reputation:8},custom:s=>{s.records.awards++;},log:'The casino wins on the strength of its normal operation.'},{chance:1,effects:{},log:'Another resort wins the award.'}]}
      ]
    },
    {
      id:'recession', tag:'Market', title:'Travel Demand Suddenly Softens',
      text:'Economic anxiety is reducing discretionary travel. Bookings are down, convention planners are cautious, and guests are spending less.',
      choices:[
        {label:'Pivot to value packages',desc:'Bundle rooms, meals, and gaming offers to protect occupancy.',hint:'Costs $58,000 • traffic support • lower margins',cost:58000,custom:s=>addModifier(s,'Value Packages',8,{traffic:.08,hotel:.94,dining:.96,slots:1.04})},
        {label:'Protect the premium brand',desc:'Hold pricing and accept lower volume.',hint:'Traffic loss • protects rate',custom:s=>addModifier(s,'Premium Positioning',8,{traffic:-.11,hotel:1.08,reputation:1})},
        {label:'Cut costs immediately',desc:'Reduce schedules, maintenance, and marketing.',hint:'Saves cash • morale and condition decline',effects:{cash:120000,staffMorale:-9,satisfaction:-6},custom:s=>{Object.values(s.facilities).forEach(f=>{if(f.level>0)f.condition-=4;});}}
      ]
    },
    {
      id:'wedding', tag:'Sales', title:'Luxury Wedding Buyout',
      text:'A wealthy family wants a lavish wedding weekend across hotel suites, restaurants, entertainment space, and the casino floor.',
      condition:s=>s.facilities.hotel.level>1 && s.facilities.dining.level>1,
      choices:[
        {label:'Accept every demand',desc:'Coordinate a property-wide luxury weekend.',hint:'Costs $120,000 • large guaranteed revenue',cost:120000,effects:{cash:310000,reputation:5,satisfaction:-2,staffMorale:-3},custom:s=>addModifier(s,'Wedding Weekend',2,{traffic:.10,hotel:1.20,dining:1.24})},
        {label:'Offer a controlled package',desc:'Limit closures and keep normal guests in mind.',hint:'Moderate guaranteed revenue',effects:{cash:118000,reputation:2,satisfaction:1},log:'The wedding is profitable and minimally disruptive.'},
        {label:'Decline the buyout',desc:'Protect normal weekend operations.',hint:'No effect',log:'The family books a luxury rival.'}
      ]
    },
    {
      id:'selfExclude', tag:'Responsible Gaming', title:'Self-Excluded Guest Found Playing',
      text:'A guest enrolled in the self-exclusion program was allowed to gamble for several hours before staff recognized them.',
      choices:[
        {label:'Self-report and reimburse losses',desc:'Notify regulators and strengthen controls immediately.',hint:'Costs $90,000 • reduces heat long term',cost:90000,effects:{heat:-4,reputation:2},custom:s=>{s.perks.responsibleGaming=true;addLog('New responsible-gaming controls are implemented.','good');}},
        {label:'Resolve it privately',desc:'Refund the guest and avoid a formal report.',hint:'Costs $38,000 • risky',cost:38000,random:[{chance:.57,effects:{heat:1},log:'The guest accepts the private resolution.'},{chance:1,effects:{cash:-185000,reputation:-9,heat:13},log:'The private settlement reaches regulators and the press.'}]},
        {label:'Deny the claim',desc:'Argue that the guest concealed their identity.',hint:'Severe regulatory risk',random:[{chance:.20,effects:{heat:3},log:'The claim does not advance.'},{chance:1,effects:{cash:-330000,reputation:-14,heat:20},log:'Regulators impose a major penalty for weak controls.'}]}
      ]
    }
  ];

  const MARKET_TRENDS = [
    { name:'Convention Boom', description:'A packed convention calendar lifts rooms, dining, and weekday traffic.', weeks:6, effects:{traffic:.12,hotel:1.16,dining:1.08} },
    { name:'Sports Calendar Surge', description:'Major sporting events create heavy sportsbook and bar demand.', weeks:5, effects:{sportsbook:1.28,dining:1.06,traffic:.05} },
    { name:'Luxury Travel Wave', description:'Premium leisure demand supports room rates, spas, and table play.', weeks:7, effects:{hotel:1.14,spa:1.20,tables:1.08,vip:2} },
    { name:'Value Traveler Season', description:'Visitors are shopping for deals and favoring slots and affordable packages.', weeks:6, effects:{slots:1.13,traffic:.05,hotel:.94} },
    { name:'Entertainment Drought', description:'A weak citywide show calendar makes strong properties stand out.', weeks:5, effects:{entertainment:1.25,traffic:.04} },
    { name:'Soft Travel Market', description:'Airfare and economic concerns reduce visitor volume.', weeks:6, effects:{traffic:-.11,hotel:.93} },
    { name:'High-Roller Week', description:'Major private gaming groups are active across Las Vegas.', weeks:3, effects:{tables:1.22,vip:4,heat:2} },
    { name:'Local Competition', description:'Aggressive offers across the market pressure loyalty and margins.', weeks:5, effects:{traffic:-.05,slots:.96,loyalty:.94} }
  ];

  let state = null;
  let setup = { location:'downtown', archetype:'oldschool', difficulty:'standard' };
  let activePage = 'dashboard';
  let modal = null;
  let toasts = [];

  const app = document.getElementById('app');

  function esc(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  }
  function clamp(value,min=0,max=100){ return Math.max(min,Math.min(max,value)); }
  function money(value){ return moneyFmt.format(Math.round(value || 0)); }
  function number(value){ return numFmt.format(Math.round(value || 0)); }
  function pct(value){ return `${Math.round(value)}%`; }
  function weekLabel(s=state){ return `Year ${s.year} • Week ${s.week}`; }
  function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }

  function rng(s=state){
    let x = s.rngSeed || 123456789;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    s.rngSeed = x >>> 0;
    return (s.rngSeed % 1000000) / 1000000;
  }
  function pick(arr,s=state){ return arr[Math.floor(rng(s)*arr.length)]; }
  function chance(prob,s=state){ return rng(s)<prob; }

  function baseFacilities(archetype){
    const all={};
    Object.keys(FACILITY_DEFS).forEach(k=>all[k]={level:0,condition:100,manager:null});
    all.slots.level=1; all.tables.level=1; all.hotel.level=1; all.dining.level=1;
    all.security.level=1; all.surveillance.level=1; all.marketing.level=1; all.loyalty.level=1;
    if(archetype==='luxury'){ all.hotel.level=2; all.spa.level=1; }
    if(archetype==='entertainment'){ all.entertainment.level=2; }
    if(archetype==='value'){ all.slots.level=2; all.loyalty.level=2; }
    if(archetype==='oldschool'){ all.tables.level=2; all.poker.level=1; }
    if(archetype==='modern'){ all.surveillance.level=2; all.marketing.level=2; }
    return all;
  }

  function generateRivals(s){
    const used = new Set();
    const rivals=[];
    for(let i=0;i<8;i++){
      let name;
      do { name=`${pick(RIVAL_PREFIX,s)} ${pick(RIVAL_SUFFIX,s)}`; } while(used.has(name));
      used.add(name);
      const archetype=pick(Object.keys(ARCHETYPES),s);
      const tier=i<2?'Icon':i<5?'Major':'Challenger';
      const base=tier==='Icon'?84:tier==='Major'?67:52;
      rivals.push({
        id:`rival-${i}`,
        name,
        archetype,
        tier,
        power:clamp(base+(rng(s)*12-6),35,96),
        reputation:clamp(base+(rng(s)*16-8),30,97),
        satisfaction:clamp(58+rng(s)*28,40,94),
        cash:(tier==='Icon'?15000000:tier==='Major'?7000000:2800000)*(0.8+rng(s)*.5),
        momentum:Math.round(rng(s)*6-3),
        strategy:pick(['Luxury push','Mass-market offers','Entertainment focus','VIP acquisition','Renovation cycle','Local loyalty'],s),
        lastMove:'Holding position'
      });
    }
    return rivals.sort((a,b)=>b.power-a.power);
  }

  function newGame(){
    const casinoName=(document.getElementById('casinoName')?.value || 'The Velvet Crown').trim().slice(0,32) || 'The Velvet Crown';
    const ownerName=(document.getElementById('ownerName')?.value || 'Owner').trim().slice(0,28) || 'Owner';
    const loc=LOCATIONS[setup.location];
    const arch=ARCHETYPES[setup.archetype];
    const diff=DIFFICULTIES[setup.difficulty];
    const seed=(Date.now() ^ Math.floor(Math.random()*0xffffffff))>>>0;
    const blank={rngSeed:seed};
    state={
      version:VERSION,
      casinoName, ownerName,
      location:setup.location, archetype:setup.archetype, difficulty:setup.difficulty,
      year:1, week:1, actions:3,
      cash:loc.cash+arch.cash+diff.startCash,
      debt:0, loans:[],
      reputation:clamp(24+arch.reputation), satisfaction:clamp(59+arch.satisfaction), staffMorale:64,
      security:58, compliance:66, heat:8, loyalty:43, vipGuests:Math.max(0,4+arch.vip),
      guests:0, marketShare:1.8, lastProfit:0, lastRevenue:0, lastExpenses:0,
      facilities:baseFacilities(setup.archetype),
      strategy:{ hold:52, roomPrice:50, comps:46, marketingSpend:42, wages:50, maintenance:54, securityIntensity:52 },
      activeCampaigns:[], modifiers:[], perks:{},
      managers:[], applicants:deepClone(MANAGERS).sort(()=>Math.random()-.5).slice(0,5),
      rivals:[],
      feed:[], inbox:[], unread:0,
      marketTrend:null,
      annualHistory:[], financeHistory:[],
      achievements:[],
      records:{ bestProfit:0, bestRevenue:0, maxGuests:0, maxDebt:0, upgrades:0, awards:0, perfectInspections:0, recovery:false, lowCashSeen:false, weeksPlayed:0 },
      goals:generateGoals(blank),
      pendingEvent:null,
      gameOver:false,
      createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()
    };
    state.rngSeed=seed;
    state.rivals=generateRivals(state);
    addLog(`You opened ${casinoName} in ${loc.name}. The established casinos are already watching.`, 'gold');
    addLog('Your first objective is simple: survive, build cash flow, and create a reason for guests to choose you.', 'info');
    recalcDerived();
    autosave();
    activePage='dashboard';
    render();
  }

  function generateGoals(s=state){
    const pool=[
      {id:'cash',label:'Build a $2.25M cash reserve',target:2250000,metric:'cash',reward:110000},
      {id:'rep',label:'Reach 55 reputation',target:55,metric:'reputation',reward:70000},
      {id:'sat',label:'Reach 75 guest satisfaction',target:75,metric:'satisfaction',reward:70000},
      {id:'vip',label:'Develop 20 VIP guests',target:20,metric:'vipGuests',reward:90000},
      {id:'rank',label:'Reach the market top five',target:5,metric:'rank',reward:120000},
      {id:'valuation',label:'Reach an $8M valuation',target:8000000,metric:'valuation',reward:150000},
      {id:'profit',label:'Post a $150K weekly profit',target:150000,metric:'bestProfit',reward:100000}
    ];
    const shuffled=[...pool].sort(()=>Math.random()-.5);
    return shuffled.slice(0,3).map(g=>({...g,completed:false}));
  }

  function goalValue(g){
    if(g.metric==='rank') return getPlayerRank(state);
    if(g.metric==='valuation') return valuation(state);
    if(g.metric==='bestProfit') return state.records.bestProfit;
    return state[g.metric]||0;
  }
  function goalProgress(g){
    const v=goalValue(g);
    if(g.metric==='rank') return clamp((9-v)/(9-g.target)*100);
    return clamp(v/g.target*100);
  }

  function addLog(text,type='info'){
    if(!state) return;
    state.feed.unshift({id:Date.now()+Math.random(),week:weekLabel(),text,type});
    state.feed=state.feed.slice(0,80);
  }
  function addInbox(subject,body,type='Management'){
    state.inbox.unshift({id:Date.now()+Math.random(),week:weekLabel(),subject,body,type,read:false});
    state.unread++;
  }
  function toast(text,type=''){
    const id=Date.now()+Math.random();
    toasts.push({id,text,type});
    renderToasts();
    setTimeout(()=>{toasts=toasts.filter(t=>t.id!==id);renderToasts();},3300);
  }
  function renderToasts(){
    let root=document.querySelector('.toast-stack');
    if(!root){ root=document.createElement('div');root.className='toast-stack';document.body.appendChild(root); }
    root.innerHTML=toasts.map(t=>`<div class="toast ${t.type}">${esc(t.text)}</div>`).join('');
  }

  function spendAction(){
    if(state.actions<=0){ toast('No management actions remain this week.','bad'); return false; }
    state.actions--; return true;
  }
  function canAfford(cost){
    if(state.cash<cost){ toast(`You need ${money(cost)} in available cash.`, 'bad'); return false; }
    return true;
  }

  function facilityCost(key){
    const f=state.facilities[key], d=FACILITY_DEFS[key];
    const build=f.level===0;
    const level=Math.max(1,f.level);
    const archetypeMod=ARCHETYPES[state.archetype].modifiers.construction||1;
    return Math.round(d.baseCost*(build?1:Math.pow(1.58,level))*archetypeMod*DIFFICULTIES[state.difficulty].costs);
  }
  function facilityRevenue(key){
    const f=state.facilities[key], d=FACILITY_DEFS[key];
    if(f.level<=0 || d.baseRevenue<=0) return 0;
    const arch=ARCHETYPES[state.archetype].modifiers[key]||1;
    const condition=.55+.45*(f.condition/100);
    const manager=managerMultiplier(key);
    return d.baseRevenue*f.level*Math.pow(1.10,f.level-1)*arch*condition*manager;
  }
  function facilityCapacity(key){
    const f=state.facilities[key], d=FACILITY_DEFS[key];
    return d.capacity*f.level*Math.pow(1.07,Math.max(0,f.level-1));
  }
  function requiredStaff(){
    return Math.round(Object.entries(state.facilities).reduce((sum,[k,f])=>sum+FACILITY_DEFS[k].staff*f.level*Math.pow(1.04,Math.max(0,f.level-1)),0));
  }
  function actualStaff(){
    const base=requiredStaff();
    const wageFactor=.76+state.strategy.wages/205;
    return Math.round(base*clamp(wageFactor,.72,1.18));
  }
  function managerMultiplier(key){
    const m=state.managers.find(m=>m.facility===key || (m.facility==='finance'&&key==='finance'));
    return m?1+m.skill*.018:1;
  }

  function getEffects(){
    const out={traffic:0,slots:1,tables:1,poker:1,sportsbook:1,hotel:1,dining:1,entertainment:1,spa:1,retail:1,loyalty:1,reputation:0,vip:0};
    const items=[...state.modifiers,...state.activeCampaigns];
    items.forEach(m=>{
      const e=m.effects||m;
      Object.keys(out).forEach(k=>{
        if(e[k]===undefined) return;
        if(k==='traffic'||k==='reputation'||k==='vip') out[k]+=e[k];
        else out[k]*=e[k];
      });
    });
    if(state.marketTrend){
      const e=state.marketTrend.effects;
      Object.keys(out).forEach(k=>{
        if(e[k]===undefined) return;
        if(k==='traffic'||k==='reputation'||k==='vip') out[k]+=e[k]; else out[k]*=e[k];
      });
    }
    return out;
  }

  function valuation(s=state){
    const facilityValue=Object.entries(s.facilities).reduce((sum,[k,f])=>sum+FACILITY_DEFS[k].baseCost*f.level*Math.pow(1.35,Math.max(0,f.level-1))*(.6+.4*f.condition/100),0);
    const brand=(s.reputation*22000)+(s.satisfaction*9000)+(s.loyalty*6500)+(s.vipGuests*13000);
    return Math.max(0,s.cash-s.debt+facilityValue+brand);
  }
  function playerPower(s=state){
    const levels=Object.values(s.facilities).reduce((a,f)=>a+f.level,0);
    return clamp(4+Math.log10(Math.max(100000,valuation(s)))*4.8+levels*.75+s.reputation*.10+s.satisfaction*.04,20,99);
  }
  function getPlayerRank(s=state){
    const p=playerPower(s);
    return 1+s.rivals.filter(r=>r.power>p).length;
  }

  function recalcDerived(){
    state.reputation=clamp(state.reputation);
    state.satisfaction=clamp(state.satisfaction);
    state.staffMorale=clamp(state.staffMorale);
    state.security=clamp(state.security);
    state.compliance=clamp(state.compliance);
    state.heat=clamp(state.heat);
    state.loyalty=clamp(state.loyalty);
    Object.values(state.facilities).forEach(f=>f.condition=clamp(f.condition,15,100));
    state.records.maxDebt=Math.max(state.records.maxDebt,state.debt);
    if(state.cash<25000) state.records.lowCashSeen=true;
    if(state.records.lowCashSeen && state.cash>=750000) state.records.recovery=true;
    state.marketShare=clamp((playerPower(state)/(state.rivals.reduce((a,r)=>a+r.power,0)+playerPower(state)))*100,0,100);
    checkGoals();
    checkAchievements();
  }

  function checkGoals(){
    state.goals.forEach(g=>{
      if(g.completed) return;
      const hit=g.metric==='rank'?goalValue(g)<=g.target:goalValue(g)>=g.target;
      if(hit){ g.completed=true;state.cash+=g.reward;addLog(`Milestone completed: ${g.label}. Investor confidence adds ${money(g.reward)}.`, 'good');toast(`Milestone complete: +${money(g.reward)}`,'good'); }
    });
  }
  function checkAchievements(){
    ACHIEVEMENTS.forEach(a=>{
      if(!state.achievements.includes(a.id) && a.test(state)){
        state.achievements.push(a.id);
        addLog(`Achievement unlocked: ${a.name}.`,'gold');
        toast(`Achievement unlocked — ${a.name}`,'good');
      }
    });
  }

  function addModifier(s,name,weeks,effects){
    s.modifiers.push({id:Date.now()+Math.random(),name,weeks,effects});
    addLog(`${name} is active for ${weeks} weeks.`,'info');
  }
  function applyEffects(effects={}){
    Object.entries(effects).forEach(([k,v])=>{
      if(k==='cash') state.cash+=v;
      else if(k==='debt') state.debt+=v;
      else if(k==='loyalty') state.loyalty+=v;
      else if(k in state && typeof state[k]==='number') state[k]+=v;
    });
    recalcDerived();
  }

  function inspectionOutcome(s,mult=1){
    const score=(s.compliance*.45+s.security*.18+s.facilities.surveillance.level*5+s.facilities.security.level*3-s.heat*.3)*mult;
    const roll=rng(s)*35;
    if(score+roll>86){
      s.reputation+=3;s.heat=Math.max(0,s.heat-6);s.records.perfectInspections++;
      addLog('Inspectors close the review with no material findings.','good');
    } else if(score+roll>63){
      s.cash-=65000;s.heat+=2;s.compliance-=2;
      addLog('The property receives minor findings and a $65,000 penalty.','bad');
    } else {
      s.cash-=240000;s.reputation-=8;s.heat+=13;s.compliance-=8;
      addLog('The inspection uncovers serious control failures and triggers a major penalty.','bad');
    }
  }
  function securityOutcome(s,mult=1){
    const score=(s.security+s.facilities.security.level*6+s.staffMorale*.12)*mult+rng(s)*35;
    if(score>92){s.reputation+=2;s.satisfaction+=2;addLog('Security ends the incident quickly and professionally.','good');}
    else if(score>70){s.cash-=35000;s.satisfaction-=2;addLog('The brawl is contained, but several guests require compensation.','bad');}
    else{s.cash-=125000;s.reputation-=7;s.satisfaction-=7;s.heat+=5;addLog('The response breaks down and the incident becomes a public embarrassment.','bad');}
  }
  function surveillanceOutcome(s,mult=1){
    const score=(s.compliance*.3+s.security*.2+s.facilities.surveillance.level*12)*mult+rng(s)*32;
    if(score>92){s.cash+=115000;s.reputation+=1;addLog('Surveillance documents the scheme and recovers the property’s losses.','good');}
    else if(score>67){s.cash-=25000;addLog('The investigation is inconclusive, but procedures improve.','info');}
    else{s.cash-=145000;s.reputation-=4;addLog('The investigation misses key evidence and the loss grows.','bad');}
  }
  function takeLoan(s,amount,rate,name='Term Loan'){
    s.cash+=amount;s.debt+=amount;s.loans.push({id:Date.now()+Math.random(),name,balance:amount,rate});
    addLog(`${name} funded: ${money(amount)} at ${Math.round(rate*100)}% annual interest.`,'gold');
  }

  function upgradeFacility(key){
    const f=state.facilities[key];
    if(f.level>=8){toast('This facility is already at the current maximum level.','bad');return;}
    const cost=facilityCost(key);
    if(!canAfford(cost)||!spendAction())return;
    state.cash-=cost;f.level++;f.condition=100;state.records.upgrades++;
    addLog(`${FACILITY_DEFS[key].name} ${f.level===1?'opened':`upgraded to level ${f.level}`} for ${money(cost)}.`,'good');
    recalcDerived();autosave();render();
  }
  function renovateFacility(key){
    const f=state.facilities[key];
    if(f.level<=0 || f.condition>=96){toast('This facility does not need meaningful renovation.');return;}
    const cost=Math.round(FACILITY_DEFS[key].baseCost*.22*f.level*DIFFICULTIES[state.difficulty].costs);
    if(!canAfford(cost)||!spendAction())return;
    state.cash-=cost;f.condition=Math.min(100,f.condition+32);state.satisfaction+=1;
    addLog(`${FACILITY_DEFS[key].name} received a ${money(cost)} renovation.`, 'good');
    recalcDerived();autosave();render();
  }

  function launchCampaign(id){
    const c=CAMPAIGNS.find(x=>x.id===id);
    if(!c)return;
    const marketingManager=state.managers.find(m=>m.facility==='marketing');
    let cost=c.cost*(marketingManager?.skill?1-marketingManager.skill*.012:1);
    cost=Math.round(cost*DIFFICULTIES[state.difficulty].costs);
    if(!canAfford(cost)||!spendAction())return;
    state.cash-=cost;
    state.activeCampaigns.push({id:c.id+'-'+Date.now(),name:c.name,weeks:c.duration,effects:{traffic:c.traffic,loyalty:1+(c.loyalty||0)/100,reputation:c.reputation||0,vip:c.vip||0}});
    state.loyalty+=c.loyalty||0;state.reputation+=c.reputation||0;state.vipGuests+=c.vip||0;
    addLog(`${c.name} launched for ${money(cost)}.`,'info');
    recalcDerived();autosave();render();
  }

  function hireManager(index){
    const m=state.applicants[index];
    if(!m)return;
    const signing=m.salary*4;
    if(!canAfford(signing)||!spendAction())return;
    const existing=state.managers.findIndex(x=>x.facility===m.facility);
    if(existing>=0){ state.applicants.push(state.managers[existing]);state.managers.splice(existing,1); }
    state.cash-=signing;state.managers.push(m);state.applicants.splice(index,1);
    addLog(`${m.name} hired to lead ${m.specialty}.`,'good');
    autosave();render();
  }
  function refreshApplicants(){
    if(!canAfford(15000)||!spendAction())return;
    state.cash-=15000;
    const pool=MANAGERS.filter(m=>!state.managers.some(x=>x.name===m.name));
    state.applicants=[...pool].sort(()=>rng(state)-.5).slice(0,5);
    addLog('Executive search refreshed the management candidate list.','info');autosave();render();
  }
  function trainStaff(){
    const cost=Math.round(42000*DIFFICULTIES[state.difficulty].costs);
    if(!canAfford(cost)||!spendAction())return;
    state.cash-=cost;state.staffMorale+=5;state.satisfaction+=3;state.compliance+=2;
    addModifier(state,'Staff Training Program',6,{slots:1.025,tables:1.025,hotel:1.04,dining:1.04});
    recalcDerived();autosave();render();
  }
  function bonusStaff(){
    const cost=Math.round(actualStaff()*850);
    if(!canAfford(cost)||!spendAction())return;
    state.cash-=cost;state.staffMorale+=10;state.satisfaction+=1;
    addLog(`Performance bonuses totaling ${money(cost)} improved morale.`,'good');recalcDerived();autosave();render();
  }

  function updateStrategy(key,value){
    state.strategy[key]=Number(value);
    autosave();
    const out=document.getElementById(`out-${key}`);if(out)out.textContent=`${value}%`;
  }

  function takeBankLoan(amount){
    amount=Number(amount);
    if(!spendAction())return;
    const baseRate=.075+state.debt/10000000*.035+(100-state.reputation)/1000;
    takeLoan(state,amount,baseRate,'Commercial Term Loan');
    recalcDerived();autosave();render();
  }
  function repayDebt(amount){
    amount=Math.min(Number(amount),state.debt,state.cash);
    if(amount<=0){toast('There is no available debt payment to make.');return;}
    if(!spendAction())return;
    state.cash-=amount;state.debt-=amount;
    let left=amount;
    state.loans.forEach(l=>{const p=Math.min(left,l.balance);l.balance-=p;left-=p;});
    state.loans=state.loans.filter(l=>l.balance>1);
    addLog(`${money(amount)} of debt was repaid.`,'good');recalcDerived();autosave();render();
  }

  function simulateWeek(){
    if(state.gameOver)return;
    if(state.pendingEvent){modal={type:'event',eventId:state.pendingEvent};render();return;}

    const effects=getEffects();
    const loc=LOCATIONS[state.location];
    const diff=DIFFICULTIES[state.difficulty];
    const arch=ARCHETYPES[state.archetype].modifiers;
    const season=seasonFactor(state.week);
    const reputationFactor=.68+state.reputation/170;
    const satisfactionFactor=.72+state.satisfaction/210;
    const loyaltyFactor=.86+state.loyalty/410;
    const marketingFactor=.78+state.strategy.marketingSpend/170;
    const competitorPressure=.90+(getPlayerRank(state)-1)*.016;
    const trendTraffic=effects.traffic;
    const totalCapacity=Object.keys(FACILITY_DEFS).reduce((sum,k)=>sum+facilityCapacity(k),0);
    const hotelCapacity=facilityCapacity('hotel') || 130;
    const parkingBoost=state.perks.parking?1.05:1;
    const trafficBase=(720+totalCapacity*.71+hotelCapacity*.42)*loc.traffic*season*reputationFactor*satisfactionFactor*loyaltyFactor*marketingFactor*parkingBoost*(1+trendTraffic);
    const noise=.86+rng(state)*.28;
    const guests=Math.max(180,Math.round(trafficBase*noise/competitorPressure));
    state.guests=guests;

    const utilization=clamp(guests/Math.max(400,totalCapacity*.70),.55,1.35);
    const holdRisk=(state.strategy.hold-50)/100;
    const serviceFactor=clamp(actualStaff()/Math.max(1,requiredStaff()),.72,1.14);
    const moraleFactor=.82+state.staffMorale/330;
    const vipFactor=1+state.vipGuests*.0024+(effects.vip||0)*.01;

    let revenue={};
    Object.keys(FACILITY_DEFS).forEach(k=>{
      let r=facilityRevenue(k);
      if(r<=0){revenue[k]=0;return;}
      r*=utilization*diff.revenue*serviceFactor*moraleFactor;
      r*=effects[k]||1;
      if(['slots','tables','poker','sportsbook'].includes(k)){
        const holdMod=1+holdRisk*(k==='slots'?.42:.58);
        r*=holdMod*vipFactor;
        const volatility=k==='tables'?.25:k==='sportsbook'?.24:k==='poker'?.10:.12;
        r*=1+(rng(state)-.5)*volatility*2;
      }
      if(k==='hotel'){
        r*=.72+state.strategy.roomPrice/125;
        r*=arch.roomPrice||1;
      }
      if(k==='dining'||k==='entertainment'||k==='spa'||k==='retail') r*=.88+state.satisfaction/420;
      if(k==='dining'&&state.perks.celebrityChef)r*=1.13;
      if(k==='slots'&&state.perks.newSlots)r*=1+state.perks.newSlots*.055;
      revenue[k]=Math.max(0,r);
    });

    const gamingRevenue=revenue.slots+revenue.tables+revenue.poker+revenue.sportsbook;
    const nonGamingRevenue=revenue.hotel+revenue.dining+revenue.entertainment+revenue.spa+revenue.retail;
    const compCost=gamingRevenue*(state.strategy.comps/100)*.12;
    const payroll=actualStaff()*(710+state.strategy.wages*5.6)*(arch.wages||1)*diff.costs;
    const managerPayroll=state.managers.reduce((a,m)=>a+m.salary,0);
    const marketingExpense=(16000+state.strategy.marketingSpend*620)*(state.facilities.marketing.level?1:.72)*diff.costs;
    const maintenanceNeed=Object.entries(state.facilities).reduce((sum,[k,f])=>sum+f.level*FACILITY_DEFS[k].baseCost*.008,0);
    const maintenanceExpense=maintenanceNeed*(.48+state.strategy.maintenance/90)*diff.costs;
    const utilities=(32000+totalCapacity*31)*diff.costs;
    const rent=loc.rent*diff.costs;
    const insurance=(18000+state.heat*480)*diff.costs;
    const securityExpense=(12000+state.strategy.securityIntensity*310)*diff.costs;
    const avgRate=state.loans.length?state.loans.reduce((a,l)=>a+l.rate*l.balance,0)/Math.max(1,state.debt):0;
    const interest=state.debt*avgRate/52;
    const expenses=payroll+managerPayroll+marketingExpense+maintenanceExpense+utilities+rent+insurance+securityExpense+compCost+interest;
    const totalRevenue=gamingRevenue+nonGamingRevenue;
    const profit=totalRevenue-expenses;

    state.cash+=profit;
    state.lastRevenue=totalRevenue;state.lastExpenses=expenses;state.lastProfit=profit;
    state.records.bestProfit=Math.max(state.records.bestProfit,profit);
    state.records.bestRevenue=Math.max(state.records.bestRevenue,totalRevenue);
    state.records.maxGuests=Math.max(state.records.maxGuests,guests);
    state.records.weeksPlayed++;
    state.financeHistory.push({year:state.year,week:state.week,revenue:Math.round(totalRevenue),expenses:Math.round(expenses),profit:Math.round(profit),cash:Math.round(state.cash),guests});
    state.financeHistory=state.financeHistory.slice(-104);

    // Operational drift
    const understaff=Math.max(0,1-serviceFactor);
    state.staffMorale += (state.strategy.wages-50)*.025 - understaff*4 + (rng(state)-.5)*1.4;
    state.satisfaction += (serviceFactor-1)*3 + (state.strategy.comps-45)*.018 - (state.strategy.hold-55)*.025 + (rng(state)-.5)*1.6;
    state.reputation += (state.satisfaction-60)*.006 + (state.strategy.marketingSpend-40)*.012 + effects.reputation*.15 + (rng(state)-.5)*.8;
    state.loyalty += (state.strategy.comps-45)*.012 + (state.facilities.loyalty.level-1)*.12 + (state.satisfaction-60)*.009;
    state.vipGuests=Math.max(0,Math.round(state.vipGuests+(state.facilities.loyalty.level*.12)+(state.reputation>65?.18:0)+(effects.vip||0)*.08-(state.satisfaction<45?.35:0)));
    state.security += (state.facilities.security.level*1.4+state.facilities.surveillance.level*.45+state.strategy.securityIntensity/16-8.5)*.11;
    state.compliance += (state.facilities.surveillance.level*1.35+state.facilities.security.level*.25+state.strategy.securityIntensity/25-5.5)*.10 - state.heat*.012;
    state.heat += Math.max(0,state.strategy.hold-62)*.02 + Math.max(0,state.vipGuests-25)*.008 - state.facilities.surveillance.level*.05;

    // Facility condition changes according to maintenance funding and utilization.
    Object.entries(state.facilities).forEach(([k,f])=>{
      if(f.level<=0)return;
      const wear=.7+utilization*.65+f.level*.05;
      const prevention=state.strategy.maintenance/85+(state.perks.infrastructure?.18:0);
      f.condition-=Math.max(.12,wear-prevention)+(rng(state)*.25);
    });

    tickTemporaryEffects();
    simulateRivals();
    maybeMarketTrend();

    addLog(`${weekLabel()} closed with ${money(totalRevenue)} revenue and ${profit>=0?money(profit):`a ${money(Math.abs(profit))} loss`}.`,profit>=0?'good':'bad');
    if(guests>state.records.maxGuests*.97) addInbox('Traffic report',`${number(guests)} guest visits were recorded this week. Current market rank: #${getPlayerRank(state)}.`,'Analytics');
    if(state.cash<100000) addInbox('Cash warning',`Available cash has fallen to ${money(state.cash)}. Consider delaying upgrades, reducing expenses, or arranging financing.`,'Finance');
    if(state.heat>65) addInbox('Regulatory heat elevated',`Heat has reached ${Math.round(state.heat)}. Compliance failures and aggressive decisions are now more dangerous.`,'Compliance');

    // End of week calendar movement.
    state.week++;
    if(state.week>52){annualReport();state.week=1;state.year++;}
    state.actions=3;

    recalcDerived();
    if(!modal) maybeTriggerEvent();
    checkFailure();
    state.updatedAt=new Date().toISOString();
    autosave();render();
  }

  function seasonFactor(week){
    if(week<=8)return 1.08;
    if(week<=18)return .97;
    if(week<=30)return 1.05;
    if(week<=39)return .92;
    if(week<=48)return 1.09;
    return 1.18;
  }
  function tickTemporaryEffects(){
    [state.modifiers,state.activeCampaigns].forEach(arr=>arr.forEach(x=>x.weeks--));
    state.modifiers=state.modifiers.filter(x=>x.weeks>0);
    state.activeCampaigns=state.activeCampaigns.filter(x=>x.weeks>0);
    if(state.marketTrend){state.marketTrend.weeks--;if(state.marketTrend.weeks<=0){addLog(`Market trend ended: ${state.marketTrend.name}.`,'info');state.marketTrend=null;}}
  }
  function maybeMarketTrend(){
    if(!state.marketTrend && chance(.08)){
      const trend=deepClone(pick(MARKET_TRENDS));
      state.marketTrend=trend;
      addInbox(`Market trend: ${trend.name}`,trend.description,'Market Intelligence');
      addLog(`New market trend: ${trend.name}.`,'gold');
    }
  }
  function simulateRivals(){
    const diff=DIFFICULTIES[state.difficulty];
    state.rivals.forEach(r=>{
      const roll=rng(state);
      let move;
      if(roll<.18){move='Opened a major attraction';r.power+=1.4*diff.rival;r.reputation+=1.2;r.cash-=280000;}
      else if(roll<.36){move='Launched aggressive offers';r.power+=.65*diff.rival;r.momentum+=2;r.cash-=120000;}
      else if(roll<.52){move='Renovated hotel inventory';r.power+=.8*diff.rival;r.satisfaction+=1.4;r.cash-=190000;}
      else if(roll<.64){move='Signed a new headliner';r.power+=.75*diff.rival;r.reputation+=1.7;r.cash-=150000;}
      else if(roll<.73){move='Experienced a soft quarter';r.power-=.7;r.momentum-=2;}
      else {move='Maintained normal operations';r.power+=(rng(state)-.48)*.5*diff.rival;}
      r.cash+=65000+r.power*1400;
      r.power=clamp(r.power,30,99);r.reputation=clamp(r.reputation);r.satisfaction=clamp(r.satisfaction);r.momentum=clamp(r.momentum,-10,10);r.lastMove=move;
    });
    state.rivals.sort((a,b)=>b.power-a.power);
  }

  function eventEligible(e){
    if(e.condition && !e.condition(state))return false;
    const recent=state.feed.slice(0,18).some(x=>x.eventId===e.id);
    return !recent;
  }
  function maybeTriggerEvent(){
    const base=.33*DIFFICULTIES[state.difficulty].events;
    if(chance(base)){
      const eligible=EVENTS.filter(eventEligible);
      if(eligible.length){state.pendingEvent=pick(eligible).id;modal={type:'event',eventId:state.pendingEvent};}
    }
  }
  function resolveEvent(eventId,choiceIndex){
    const event=EVENTS.find(e=>e.id===eventId), choice=event?.choices[choiceIndex];
    if(!event||!choice)return;
    if(choice.cost && state.cash<choice.cost){toast(`You need ${money(choice.cost)} to choose that option.`,'bad');return;}
    if(choice.cost)state.cash-=choice.cost;
    if(choice.effects)applyEffects(choice.effects);
    if(choice.custom)choice.custom(state);
    if(choice.random){
      const roll=rng(state);let selected=choice.random[choice.random.length-1];
      for(const outcome of choice.random){if(roll<=outcome.chance){selected=outcome;break;}}
      if(selected.effects)applyEffects(selected.effects);
      if(selected.custom)selected.custom(state);
      if(selected.log)addLog(selected.log,selected.effects?.cash<0||selected.effects?.reputation<0?'bad':'good');
    }
    if(choice.log)addLog(choice.log,'info');
    if(state.feed[0]) state.feed[0].eventId=event.id;
    state.pendingEvent=null;modal=null;
    recalcDerived();checkFailure();autosave();render();
  }

  function annualReport(){
    const rows=state.financeHistory.filter(x=>x.year===state.year);
    const revenue=rows.reduce((a,x)=>a+x.revenue,0), expenses=rows.reduce((a,x)=>a+x.expenses,0);
    const report={year:state.year,revenue,expenses,profit:revenue-expenses,valuation:valuation(state),rank:getPlayerRank(state),reputation:state.reputation};
    state.annualHistory.push(report);
    const performance=report.profit>1000000?'breakout':report.profit>0?'profitable':'difficult';
    addInbox(`Year ${state.year} annual report`,`The year was ${performance}. Revenue: ${money(revenue)}. Profit: ${money(report.profit)}. Ending valuation: ${money(report.valuation)}. Market rank: #${report.rank}.`,'Board of Directors');
    modal={type:'annual',report};
  }

  function checkFailure(){
    if(state.cash < -650000 || valuation(state)<-200000){
      state.gameOver=true;
      modal={type:'gameover'};
      addLog('The casino can no longer meet its obligations. Creditors take control of the property.','bad');
    }
  }
  function emergencyFinancing(){
    if(state.cash>=100000){toast('Emergency financing is available only during a cash crisis.');return;}
    takeLoan(state,500000,.21,'Emergency Rescue Note');
    state.reputation-=4;state.actions=0;
    recalcDerived();autosave();render();
  }

  function autosave(){
    if(!state)return;
    try{localStorage.setItem(AUTOSAVE_KEY,JSON.stringify(state));}catch(err){console.warn(err);}
  }
  function saveSlot(slot){
    if(!state)return;
    localStorage.setItem(SLOT_PREFIX+slot,JSON.stringify(state));
    toast(`Saved to slot ${slot}.`,'good');render();
  }
  function loadSave(raw){
    try{
      const loaded=JSON.parse(raw);
      if(!loaded || !loaded.facilities)throw new Error('Invalid save');
      state=loaded;state.version=VERSION;state.pendingEvent=state.pendingEvent||null;
      activePage='dashboard';modal=null;recalcDerived();autosave();render();
      toast(`Loaded ${state.casinoName}.`,'good');
    }catch(err){toast('That save file could not be loaded.','bad');}
  }
  function loadSlot(slot){const raw=localStorage.getItem(SLOT_PREFIX+slot);if(raw)loadSave(raw);else toast('That save slot is empty.');}
  function deleteSlot(slot){localStorage.removeItem(SLOT_PREFIX+slot);toast(`Save slot ${slot} cleared.`);render();}
  function exportSave(){
    const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${state.casinoName.replace(/[^a-z0-9]+/gi,'-').toLowerCase()}-save.json`;a.click();URL.revokeObjectURL(url);
  }
  function importSave(input){
    const file=input.files?.[0];if(!file)return;
    const reader=new FileReader();reader.onload=()=>loadSave(reader.result);reader.readAsText(file);
  }
  function resetGame(){
    if(confirm('Start a new casino? Your autosave will be replaced. Manual save slots will remain.')){state=null;modal=null;renderSetup();}
  }

  function page(name){activePage=name;if(name==='inbox'){state.inbox.forEach(x=>x.read=true);state.unread=0;autosave();}render();}
  function closeModal(){modal=null;render();}

  function render(){
    if(!state){renderSetup();return;}
    recalcDerived();
    app.innerHTML=`
      <div class="shell">
        ${renderTopbar()}
        <div class="layout">
          ${renderSidebar()}
          <main class="main">${renderPage()}</main>
          <aside class="rightbar">${renderRightbar()}</aside>
        </div>
      </div>
      ${renderModal()}
    `;
    renderToasts();
  }

  function renderSetup(){
    const hasAuto=!!localStorage.getItem(AUTOSAVE_KEY);
    app.innerHTML=`
      <section class="setup">
        <div class="setup-panel">
          <div class="setup-intro">
            <div class="suit">♠</div>
            <div class="eyebrow">Casino management simulation</div>
            <h1>Build your name in Las Vegas.</h1>
            <p>Start with one ambitious property. Manage every week, survive bad beats, outmaneuver famous rivals, and turn a struggling casino into a destination.</p>
            <div class="feature-list">
              <span>Deep weekly financial simulation</span>
              <span>Branching management crises</span>
              <span>Dynamic rival casino market</span>
              <span>Facilities, staff, VIPs and strategy</span>
              <span>Local saves, exports and endless careers</span>
            </div>
          </div>
          <div class="setup-form">
            <div class="eyebrow">New career</div>
            <h2>Choose your opening hand</h2>
            <p>Your concept and location shape the entire career.</p>
            <div class="form-grid">
              <div class="form-group"><label>Casino name</label><input id="casinoName" type="text" value="The Velvet Crown" maxlength="32"></div>
              <div class="form-group"><label>Owner name</label><input id="ownerName" type="text" value="Tanner Marr" maxlength="28"></div>
            </div>
            <div class="form-group" style="margin-top:18px"><label>Location</label><div class="option-cards">${Object.entries(LOCATIONS).map(([k,v])=>`<div class="option-card ${setup.location===k?'active':''}" onclick="Game.setupPick('location','${k}')"><strong>${esc(v.name)}</strong><small>${esc(v.description)}</small></div>`).join('')}</div></div>
            <div class="form-group" style="margin-top:18px"><label>Property concept</label><div class="option-cards">${Object.entries(ARCHETYPES).map(([k,v])=>`<div class="option-card ${setup.archetype===k?'active':''}" onclick="Game.setupPick('archetype','${k}')"><strong>${v.icon} ${esc(v.name)}</strong><small>${esc(v.description)}</small></div>`).join('')}</div></div>
            <div class="form-group" style="margin-top:18px"><label>Difficulty</label><div class="option-cards">${Object.entries(DIFFICULTIES).map(([k,v])=>`<div class="option-card ${setup.difficulty===k?'active':''}" onclick="Game.setupPick('difficulty','${k}')"><strong>${esc(v.name)}</strong><small>${esc(v.description)}</small></div>`).join('')}</div></div>
            <div class="setup-footer">
              ${hasAuto?`<button class="btn" onclick="Game.continueAuto()">Continue autosave</button>`:''}
              <button class="btn primary" onclick="Game.newGame()">Open the casino →</button>
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderTopbar(){
    return `<header class="topbar">
      <div class="brand"><div class="brand-mark">♠</div><div><h1>${esc(state.casinoName)}</h1><small>${weekLabel()} • ${esc(LOCATIONS[state.location].name)}</small></div></div>
      <div class="top-metrics">
        ${topMetric('Cash',money(state.cash),state.cash<100000?'negative':'')}
        ${topMetric('Weekly Profit',`${state.lastProfit>=0?'+':''}${money(state.lastProfit)}`,state.lastProfit>=0?'positive':'negative')}
        ${topMetric('Valuation',money(valuation(state)),'gold')}
        ${topMetric('Market Rank',`#${getPlayerRank(state)} of ${state.rivals.length+1}`,'blue')}
        ${topMetric('Guests',number(state.guests))}
        ${topMetric('Actions',`${state.actions} remaining`,state.actions?'gold':'negative')}
      </div>
      <div class="top-actions"><button class="btn small" onclick="Game.page('saves')">Save</button><button class="btn primary" onclick="Game.advance()">Advance Week →</button></div>
    </header>`;
  }
  function topMetric(label,value,cls=''){return `<div class="top-metric"><span>${label}</span><strong class="${cls}">${value}</strong></div>`;}

  function renderSidebar(){
    const nav=[
      ['dashboard','▦','Overview',''],['property','▥','Property',''],['staff','♙','Staff & Managers',''],['strategy','⌁','Strategy',''],['rivals','♛','Vegas Market',''],['finance','$','Finance',''],['inbox','✉','Inbox',state.unread?String(state.unread):''],['legacy','★','Legacy',''],['saves','◫','Saves','']
    ];
    return `<nav class="sidebar"><div class="side-section-title">Management</div>${nav.map(([id,icon,label,badge])=>`<button class="nav-btn ${activePage===id?'active':''}" onclick="Game.page('${id}')"><span>${icon} &nbsp;${label}</span>${badge?`<em>${badge}</em>`:''}</button>`).join('')}<div class="side-section-title">Career</div><button class="nav-btn" onclick="Game.resetGame()"><span>↺ &nbsp;New Career</span></button></nav>`;
  }

  function renderPage(){
    const pages={dashboard:renderDashboard,property:renderProperty,staff:renderStaff,strategy:renderStrategy,rivals:renderRivals,finance:renderFinance,inbox:renderInbox,legacy:renderLegacy,saves:renderSaves};
    return (pages[activePage]||renderDashboard)();
  }

  function pageHead(eyebrow,title,description,action=''){
    return `<div class="page-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h2>${esc(title)}</h2><p>${esc(description)}</p></div>${action}</div>`;
  }

  function renderDashboard(){
    const rank=getPlayerRank(state), margin=state.lastRevenue?state.lastProfit/state.lastRevenue*100:0;
    const goals=state.goals.map(g=>`<div class="stat-row"><div class="line"><span>${esc(g.label)} ${g.completed?'✓':''}</span><strong>${Math.round(goalProgress(g))}%</strong></div><div class="progress"><i style="--value:${goalProgress(g)}%"></i></div></div>`).join('');
    const topFacilities=Object.keys(FACILITY_DEFS).filter(k=>state.facilities[k].level>0).sort((a,b)=>facilityRevenue(b)-facilityRevenue(a)).slice(0,5);
    return `
      <div class="summary-banner"><div class="eyebrow">${esc(ARCHETYPES[state.archetype].name)} • ${esc(DIFFICULTIES[state.difficulty].name)}</div><h2>${esc(state.casinoName)}</h2><p>${rank===1?'You are the current market leader. Every major property is trying to take your crown.':`You are ranked #${rank} in the Las Vegas market. Build a stronger destination, protect cash flow, and climb past the established giants.`}</p></div>
      <div class="grid four">
        ${kpi('Weekly Revenue',money(state.lastRevenue),state.lastRevenue?`${state.lastRevenue>=state.records.bestRevenue*.99?'Career high pace':'Gaming and resort total'}`:'Advance a week to begin')}
        ${kpi('Profit Margin',pct(margin),margin>=10?'Healthy operating margin':margin>=0?'Thin but positive':'Immediate attention needed',margin>=0?'positive':'negative')}
        ${kpi('Guest Satisfaction',pct(state.satisfaction),statusText(state.satisfaction),'')}
        ${kpi('Market Share',`${state.marketShare.toFixed(1)}%`,`Power rating ${Math.round(playerPower(state))}`,'gold')}
      </div>
      <div class="grid two" style="margin-top:14px">
        <section class="card"><div class="card-head"><div><h3>Property pulse</h3><p>The operating conditions that shape this week.</p></div><span class="pill ${state.heat>60?'bad':state.heat>35?'warn':'good'}">Heat ${Math.round(state.heat)}</span></div><div class="card-body">
          ${bar('Reputation',state.reputation)}${bar('Guest satisfaction',state.satisfaction)}${bar('Staff morale',state.staffMorale)}${bar('Security',state.security)}${bar('Compliance',state.compliance)}${bar('Loyalty',state.loyalty)}
        </div></section>
        <section class="card"><div class="card-head"><div><h3>Board milestones</h3><p>Complete goals to unlock investor capital.</p></div></div><div class="card-body">${goals}</div></section>
      </div>
      <div class="grid two" style="margin-top:14px">
        <section class="card"><div class="card-head"><div><h3>Revenue leaders</h3><p>Your strongest departments at current levels.</p></div><button class="btn small" onclick="Game.page('property')">Manage</button></div><div class="card-body">${topFacilities.map(k=>`<div class="stat-row"><div class="line"><span>${FACILITY_DEFS[k].icon} ${esc(FACILITY_DEFS[k].name)} • L${state.facilities[k].level}</span><strong>${money(facilityRevenue(k))}</strong></div><div class="progress"><i style="--value:${clamp(facilityRevenue(k)/(facilityRevenue(topFacilities[0])||1)*100)}%"></i></div></div>`).join('')}</div></section>
        <section class="card"><div class="card-head"><div><h3>Management feed</h3><p>The latest results, decisions, and property news.</p></div><button class="btn small" onclick="Game.page('inbox')">Inbox</button></div><div class="card-body"><div class="feed">${renderFeed(state.feed.slice(0,6))}</div></div></section>
      </div>`;
  }

  function kpi(label,value,sub,cls=''){return `<div class="card kpi"><label>${esc(label)}</label><strong class="${cls}">${value}</strong><small>${esc(sub)}</small></div>`;}
  function bar(label,value){return `<div class="stat-row"><div class="line"><span>${esc(label)}</span><strong>${Math.round(value)}</strong></div><div class="progress"><i style="--value:${clamp(value)}%"></i></div></div>`;}
  function statusText(v){return v>=85?'Elite':v>=70?'Strong':v>=55?'Competitive':v>=40?'Weak':'Critical';}
  function renderFeed(items){return items.length?items.map(x=>`<div class="feed-item ${x.type}"><div class="meta"><span>${esc(x.week)}</span><span>${esc(x.type)}</span></div><p>${esc(x.text)}</p></div>`).join(''):`<div class="feed-item"><p>No reports yet.</p></div>`;}

  function renderProperty(){
    const groups=['Gaming','Resort','Operations'];
    return `${pageHead('Capital projects','Build the property','Construct new attractions, upgrade profitable departments, and prevent aging facilities from damaging the guest experience.',`<div class="actions-left"><strong>${state.actions}</strong> actions available</div>`)}
      ${groups.map(group=>`<div class="eyebrow" style="margin-top:22px">${group}</div><div class="grid three">${Object.entries(FACILITY_DEFS).filter(([,d])=>d.category===group).map(([k,d])=>facilityCard(k,d)).join('')}</div>`).join('')}`;
  }
  function facilityCard(k,d){
    const f=state.facilities[k],cost=facilityCost(k),rev=facilityRevenue(k),manager=state.managers.find(m=>m.facility===k);
    return `<article class="card pad facility-card"><div class="facility-top"><div class="facility-icon">${d.icon}</div><div class="facility-title"><h3>${esc(d.name)}</h3><p>${esc(d.description)}</p></div><div class="facility-level"><strong>${f.level}</strong><small>Level</small></div></div>
      <div class="facility-stats"><div class="mini-stat"><span>Est. weekly revenue</span><strong>${d.baseRevenue?money(rev):esc(d.effects)}</strong></div><div class="mini-stat"><span>Condition</span><strong class="${f.condition<50?'negative':f.condition<75?'gold':'positive'}">${Math.round(f.condition)}%</strong></div><div class="mini-stat"><span>Capacity</span><strong>${d.capacity?number(facilityCapacity(k)):'Operational'}</strong></div><div class="mini-stat"><span>Manager</span><strong>${manager?esc(manager.name):'Vacant'}</strong></div></div>
      <div class="facility-actions"><button class="btn primary wide" ${f.level>=8?'disabled':''} onclick="Game.upgrade('${k}')">${f.level===0?'Build':'Upgrade'} • ${money(cost)}</button>${f.level>0?`<button class="btn" ${f.condition>=96?'disabled':''} onclick="Game.renovate('${k}')">Renovate</button>`:''}</div></article>`;
  }

  function renderStaff(){
    const req=requiredStaff(), actual=actualStaff(), coverage=actual/Math.max(1,req)*100;
    return `${pageHead('People operations','Staff & management','Labor is one of your largest expenses—and one of the biggest drivers of guest satisfaction, compliance, and revenue.',`<button class="btn" onclick="Game.refreshApplicants()">Refresh candidates • $15,000</button>`)}
      <div class="grid four">${kpi('Required Staff',number(req),'At current facility levels')}${kpi('Scheduled Staff',number(actual),`${Math.round(coverage)}% coverage`,coverage>=95?'positive':coverage>=85?'gold':'negative')}${kpi('Weekly Payroll',money(actual*(710+state.strategy.wages*5.6)+state.managers.reduce((a,m)=>a+m.salary,0)),'Estimated labor cost')}${kpi('Morale',pct(state.staffMorale),statusText(state.staffMorale))}</div>
      <div class="grid two" style="margin-top:14px"><section class="card"><div class="card-head"><div><h3>Workforce actions</h3><p>Spend one management action to improve the team.</p></div></div><div class="card-body"><div class="grid two"><button class="choice" onclick="Game.trainStaff()"><strong>Property-wide training</strong><span>Improves service, morale, compliance, and six weeks of department performance.</span><em>$42,000 • 1 action</em></button><button class="choice" onclick="Game.bonusStaff()"><strong>Performance bonuses</strong><span>Immediate morale improvement based on current staff size.</span><em>${money(actualStaff()*850)} • 1 action</em></button></div>${bar('Staff coverage',coverage)}${bar('Morale',state.staffMorale)}</div></section>
      <section class="card"><div class="card-head"><div><h3>Current executives</h3><p>Managers provide permanent department multipliers.</p></div></div><div class="card-body">${state.managers.length?state.managers.map(m=>`<div class="achievement"><div class="medal">${m.skill}</div><div><strong>${esc(m.name)} • ${esc(m.specialty)}</strong><p>${esc(m.trait)} Weekly salary: ${money(m.salary)}.</p></div></div>`).join('<div style="height:8px"></div>'):'<div class="feed-item"><p>No specialist executives have been hired.</p></div>'}</div></section></div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><h3>Executive candidates</h3><p>Hiring requires four weeks of salary as a signing package and one action.</p></div></div><div class="table-wrap"><table><thead><tr><th>Candidate</th><th>Specialty</th><th>Skill</th><th>Weekly Salary</th><th>Impact</th><th></th></tr></thead><tbody>${state.applicants.map((m,i)=>`<tr><td><div class="row-title"><div class="avatar">${esc(m.name[0])}</div><div><strong>${esc(m.name)}</strong><small>Executive candidate</small></div></div></td><td>${esc(m.specialty)}</td><td>${m.skill}/10</td><td>${money(m.salary)}</td><td>${esc(m.trait)}</td><td><button class="btn small primary" onclick="Game.hireManager(${i})">Hire • ${money(m.salary*4)}</button></td></tr>`).join('')}</tbody></table></div></div>`;
  }

  function renderStrategy(){
    const controls=[
      ['hold','Gaming hold target','Higher hold improves expected gaming revenue but can reduce satisfaction and add heat.'],
      ['roomPrice','Hotel pricing','Higher pricing lifts room revenue but can weaken demand when the market is soft.'],
      ['comps','Comps & rewards','Generous comps support satisfaction and loyalty but reduce gaming margin.'],
      ['marketingSpend','Base marketing','Ongoing weekly acquisition spend. This is separate from special campaigns.'],
      ['wages','Wage competitiveness','Higher wages increase payroll, staffing coverage, morale, and service.'],
      ['maintenance','Maintenance funding','Prevents facility wear and expensive condition problems.'],
      ['securityIntensity','Security intensity','Raises weekly cost while improving security, compliance, and incident response.']
    ];
    return `${pageHead('Operating model','Strategy & campaigns','Tune the property’s weekly operating philosophy. Strategy changes are free and take effect next week.')}
      <div class="grid two"><section class="card"><div class="card-head"><div><h3>Operating controls</h3><p>Balance growth, margin, service, and risk.</p></div></div><div class="card-body">${controls.map(([k,label,desc])=>`<div class="control"><label><div><strong>${esc(label)}</strong><div style="color:var(--muted);font-size:11px;margin-top:3px">${esc(desc)}</div></div><span id="out-${k}">${state.strategy[k]}%</span></label><input type="range" min="10" max="90" value="${state.strategy[k]}" oninput="Game.strategy('${k}',this.value)"></div>`).join('')}</div></section>
      <section class="card"><div class="card-head"><div><h3>Active effects</h3><p>Campaigns, market trends, and temporary property conditions.</p></div></div><div class="card-body"><div class="feed">${state.marketTrend?`<div class="feed-item gold"><div class="meta"><span>Market trend</span><span>${state.marketTrend.weeks} weeks</span></div><p><strong>${esc(state.marketTrend.name)}</strong><br>${esc(state.marketTrend.description)}</p></div>`:''}${[...state.activeCampaigns,...state.modifiers].map(x=>`<div class="feed-item info"><div class="meta"><span>${state.activeCampaigns.includes(x)?'Campaign':'Property effect'}</span><span>${x.weeks} weeks</span></div><p>${esc(x.name)}</p></div>`).join('')||'<div class="feed-item"><p>No temporary effects are currently active.</p></div>'}</div></div></section></div>
      <div class="eyebrow" style="margin-top:22px">Special campaigns</div><div class="grid three">${CAMPAIGNS.map(c=>`<div class="card pad"><div class="facility-top"><div class="facility-icon">↗</div><div class="facility-title"><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p></div></div><div class="facility-stats"><div class="mini-stat"><span>Cost</span><strong>${money(c.cost)}</strong></div><div class="mini-stat"><span>Duration</span><strong>${c.duration} weeks</strong></div><div class="mini-stat"><span>Traffic</span><strong>+${Math.round(c.traffic*100)}%</strong></div><div class="mini-stat"><span>Brand effect</span><strong>+${c.reputation||0} rep</strong></div></div><button class="btn primary wide" style="margin-top:13px" onclick="Game.campaign('${c.id}')">Launch • 1 action</button></div>`).join('')}</div>`;
  }

  function renderRivals(){
    const all=[{name:state.casinoName,archetype:state.archetype,tier:'Your Property',power:playerPower(state),reputation:state.reputation,satisfaction:state.satisfaction,cash:state.cash,momentum:state.lastProfit>=0?2:-2,lastMove:'Managed by you',player:true},...state.rivals].sort((a,b)=>b.power-a.power);
    return `${pageHead('Competitive intelligence','The Las Vegas market','You are not playing head-to-head matches. Every week, your property competes for traffic, talent, press coverage, VIPs, and capital against the city’s established casinos.')}
      <div class="grid four">${kpi('Your Rank',`#${getPlayerRank(state)}`,`of ${all.length} tracked properties`,'gold')}${kpi('Power Rating',Math.round(playerPower(state)),'Valuation, brand and scale')}${kpi('Market Share',`${state.marketShare.toFixed(1)}%`,'Estimated competitive share')}${kpi('Leader',all[0].name,`Power ${Math.round(all[0].power)}`,'purple')}</div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><h3>Market power rankings</h3><p>Rivals invest, advertise, renovate, stumble, and change strategy every week.</p></div></div><div class="table-wrap"><table><thead><tr><th>#</th><th>Property</th><th>Tier</th><th>Power</th><th>Reputation</th><th>Satisfaction</th><th>Momentum</th><th>Latest move</th></tr></thead><tbody>${all.map((r,i)=>`<tr style="${r.player?'background:rgba(215,173,75,.06)':''}"><td class="rank">${i+1}</td><td><div class="row-title"><div class="avatar">${r.player?'♠':esc(r.name[0])}</div><div><strong>${esc(r.name)}</strong><small>${esc(ARCHETYPES[r.archetype]?.name||r.archetype)}</small></div></div></td><td><span class="pill ${r.player?'good':''}">${esc(r.tier)}</span></td><td><strong>${Math.round(r.power)}</strong></td><td>${Math.round(r.reputation)}</td><td>${Math.round(r.satisfaction)}</td><td class="${r.momentum>0?'positive':r.momentum<0?'negative':''}">${r.momentum>0?'+':''}${Math.round(r.momentum)}</td><td>${esc(r.lastMove)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  function renderFinance(){
    const rows=state.financeHistory.slice(-12).reverse();
    const avg=rows.length?rows.reduce((a,x)=>a+x.profit,0)/rows.length:0;
    const weightedRate=state.debt&&state.loans.length?state.loans.reduce((a,l)=>a+l.balance*l.rate,0)/state.debt:0;
    return `${pageHead('Capital & cash flow','Finance','Manage liquidity, debt, and operating performance. A profitable casino can still fail when expansion outruns cash flow.')}
      <div class="grid four">${kpi('Cash',money(state.cash),state.cash>500000?'Healthy liquidity':'Watch your runway',state.cash<100000?'negative':'positive')}${kpi('Total Debt',money(state.debt),state.debt?`${(weightedRate*100).toFixed(1)}% weighted rate`:'Debt free')}${kpi('12-Week Avg Profit',money(avg),avg>=0?'Positive trend':'Negative trend',avg>=0?'positive':'negative')}${kpi('Property Valuation',money(valuation(state)),`Debt-to-value ${valuation(state)>0?pct(state.debt/valuation(state)*100):'N/A'}`,'gold')}</div>
      <div class="grid two" style="margin-top:14px"><section class="card"><div class="card-head"><div><h3>Financing</h3><p>Borrowing costs rise as leverage grows and reputation falls.</p></div></div><div class="card-body"><div class="grid two"><button class="choice" onclick="Game.loan(250000)"><strong>Borrow $250,000</strong><span>Commercial term loan priced from current credit conditions.</span><em>1 management action</em></button><button class="choice" onclick="Game.loan(750000)"><strong>Borrow $750,000</strong><span>Fund a major expansion while increasing leverage.</span><em>1 management action</em></button><button class="choice" onclick="Game.repay(100000)"><strong>Repay $100,000</strong><span>Reduce debt and future weekly interest expense.</span><em>1 management action</em></button><button class="choice" onclick="Game.repay(500000)"><strong>Repay $500,000</strong><span>Make a large principal payment from available cash.</span><em>1 management action</em></button></div>${state.cash<100000?`<button class="btn danger wide" onclick="Game.emergency()">Emergency rescue financing • $500,000 at 21%</button>`:''}</div></section>
      <section class="card"><div class="card-head"><div><h3>Debt schedule</h3><p>Outstanding notes and annual interest rates.</p></div></div><div class="card-body">${state.loans.length?state.loans.map(l=>`<div class="stat-row"><div class="line"><span>${esc(l.name)} • ${(l.rate*100).toFixed(1)}%</span><strong>${money(l.balance)}</strong></div><div class="progress"><i style="--value:${clamp(l.balance/state.debt*100)}%"></i></div></div>`).join(''):'<div class="feed-item good"><p>The property has no outstanding debt.</p></div>'}</div></section></div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><h3>Recent operating statements</h3><p>Weekly revenue, expenses, profit, and cash position.</p></div></div><div class="table-wrap"><table><thead><tr><th>Period</th><th>Guests</th><th>Revenue</th><th>Expenses</th><th>Profit</th><th>Ending Cash</th></tr></thead><tbody>${rows.length?rows.map(x=>`<tr><td>Y${x.year} W${x.week}</td><td>${number(x.guests)}</td><td>${money(x.revenue)}</td><td>${money(x.expenses)}</td><td class="${x.profit>=0?'positive':'negative'}">${money(x.profit)}</td><td>${money(x.cash)}</td></tr>`).join(''):'<tr><td colspan="6">Advance a week to generate financial statements.</td></tr>'}</tbody></table></div></div>`;
  }

  function renderInbox(){
    return `${pageHead('Communications','Management inbox','Board reports, market intelligence, warnings, and major property updates are collected here.')}
      <div class="grid two"><section class="card"><div class="card-head"><div><h3>Messages</h3><p>${state.inbox.length} reports in this career.</p></div></div><div class="card-body"><div class="feed">${state.inbox.length?state.inbox.map(x=>`<div class="feed-item ${x.type==='Finance'||x.type==='Compliance'?'bad':'info'}"><div class="meta"><span>${esc(x.type)}</span><span>${esc(x.week)}</span></div><p><strong>${esc(x.subject)}</strong><br>${esc(x.body)}</p></div>`).join(''):'<div class="feed-item"><p>No messages yet.</p></div>'}</div></div></section><section class="card"><div class="card-head"><div><h3>Property timeline</h3><p>All major decisions and weekly outcomes.</p></div></div><div class="card-body"><div class="feed">${renderFeed(state.feed)}</div></div></section></div>`;
  }

  function renderLegacy(){
    const unlocked=state.achievements.length;
    const score=Math.round(valuation(state)/1000+state.reputation*120+state.satisfaction*75+state.records.bestProfit/100+state.year*4000-state.debt/2500);
    return `${pageHead('Career record','Legacy','Build an endless casino dynasty, chase achievements, and compare careers by legacy score.')}
      <div class="grid four">${kpi('Legacy Score',number(score),'Value, performance and longevity','gold')}${kpi('Achievements',`${unlocked}/${ACHIEVEMENTS.length}`,'Career accomplishments')}${kpi('Years Active',state.year,'Long-term survival')}${kpi('Best Weekly Profit',money(state.records.bestProfit),'Career record','positive')}</div>
      <div class="grid three" style="margin-top:14px">${ACHIEVEMENTS.map(a=>`<div class="achievement ${state.achievements.includes(a.id)?'':'locked'}"><div class="medal">${a.icon}</div><div><strong>${esc(a.name)} ${state.achievements.includes(a.id)?'✓':''}</strong><p>${esc(a.description)}</p></div></div>`).join('')}</div>
      <div class="card" style="margin-top:14px"><div class="card-head"><div><h3>Annual history</h3><p>Every completed year of the casino’s story.</p></div></div><div class="table-wrap"><table><thead><tr><th>Year</th><th>Revenue</th><th>Expenses</th><th>Profit</th><th>Valuation</th><th>Rank</th><th>Reputation</th></tr></thead><tbody>${state.annualHistory.length?state.annualHistory.map(x=>`<tr><td>${x.year}</td><td>${money(x.revenue)}</td><td>${money(x.expenses)}</td><td class="${x.profit>=0?'positive':'negative'}">${money(x.profit)}</td><td>${money(x.valuation)}</td><td>#${x.rank}</td><td>${Math.round(x.reputation)}</td></tr>`).join(''):'<tr><td colspan="7">Complete Year 1 to establish the annual record.</td></tr>'}</tbody></table></div></div>`;
  }

  function renderSaves(){
    const slots=[1,2,3].map(i=>{const raw=localStorage.getItem(SLOT_PREFIX+i);let data=null;try{data=raw?JSON.parse(raw):null;}catch{}return {i,data};});
    return `${pageHead('Career management','Save & export','The game autosaves after every major action. Use manual slots for alternate timelines or export a portable JSON save file.')}
      <div class="grid three">${slots.map(({i,data})=>`<div class="card pad"><div class="eyebrow">Manual slot ${i}</div><h3 style="margin:0 0 7px">${data?esc(data.casinoName):'Empty slot'}</h3><p style="color:var(--muted);font-size:12px;min-height:38px">${data?`${esc(data.location?LOCATIONS[data.location]?.name||'Las Vegas':'Las Vegas')} • Year ${data.year}, Week ${data.week}`:'Create a permanent checkpoint for this career.'}</p><div class="facility-actions"><button class="btn primary wide" onclick="Game.save(${i})">Save</button>${data?`<button class="btn" onclick="Game.load(${i})">Load</button><button class="btn danger" onclick="Game.deleteSave(${i})">×</button>`:''}</div></div>`).join('')}</div>
      <div class="grid two" style="margin-top:14px"><section class="card pad"><div class="eyebrow">Portable backup</div><h3>Export career</h3><p style="color:var(--muted);line-height:1.5">Download a human-readable JSON file that can be stored, shared, or imported on another browser.</p><button class="btn primary" onclick="Game.exportSave()">Export JSON save</button></section><section class="card pad"><div class="eyebrow">Restore backup</div><h3>Import career</h3><p style="color:var(--muted);line-height:1.5">Select a Casino Empire Tycoon JSON save file. The imported career becomes the current autosave.</p><input type="file" accept="application/json" onchange="Game.importSave(this)"></section></div>
      <div class="card pad" style="margin-top:14px"><div class="eyebrow">Version</div><h3>Casino Empire Tycoon v${VERSION}</h3><p style="color:var(--muted)">Dependency-free static build. No account, server, or database is required.</p></div>`;
  }

  function renderRightbar(){
    const risks=[];
    if(state.cash<150000)risks.push(['Cash runway','Available cash is dangerously low.','bad']);
    if(state.lastProfit<0)risks.push(['Negative margin','The last operating week lost money.','bad']);
    if(state.heat>45)risks.push(['Regulatory heat',`Heat is ${Math.round(state.heat)} and increasing event risk.`,'warn']);
    if(state.staffMorale<45)risks.push(['Staff morale','Service and retention are under pressure.','warn']);
    const badCondition=Object.entries(state.facilities).filter(([,f])=>f.level>0&&f.condition<55).sort((a,b)=>a[1].condition-b[1].condition)[0];
    if(badCondition)risks.push(['Facility condition',`${FACILITY_DEFS[badCondition[0]].name} is at ${Math.round(badCondition[1].condition)}%.`,'warn']);
    if(!risks.length)risks.push(['Property stable','No immediate critical warnings.','good']);
    const upcoming=state.pendingEvent?EVENTS.find(e=>e.id===state.pendingEvent):null;
    return `<div class="next-week"><div class="eyebrow">Next decision cycle</div><h3>${upcoming?'Management decision pending':`Advance to ${state.week===52?`Year ${state.year+1}, Week 1`:`Year ${state.year}, Week ${state.week+1}`}`}</h3><p>${upcoming?esc(upcoming.title):'The city, your rivals, guests, and property departments will all simulate another week.'}</p><button class="btn primary wide" onclick="Game.advance()">${upcoming?'Resolve decision':'Advance Week →'}</button></div>
      <div class="right-title">Priority risks</div><div class="risk-list">${risks.map(([a,b,c])=>`<div class="risk-item"><div class="line"><strong>${esc(a)}</strong><span class="pill ${c}">${c==='bad'?'Critical':c==='warn'?'Watch':'Good'}</span></div><p>${esc(b)}</p></div>`).join('')}</div>
      <div class="right-title" style="margin-top:18px">Current market</div>${state.marketTrend?`<div class="risk-item"><div class="line"><strong>${esc(state.marketTrend.name)}</strong><span>${state.marketTrend.weeks}w</span></div><p>${esc(state.marketTrend.description)}</p></div>`:`<div class="risk-item"><div class="line"><strong>Normal demand</strong><span>Stable</span></div><p>No major citywide trend is active.</p></div>`}
      <div class="right-title" style="margin-top:18px">Career snapshot</div><div class="risk-list"><div class="risk-item"><div class="line"><span>Owner</span><strong>${esc(state.ownerName)}</strong></div></div><div class="risk-item"><div class="line"><span>Concept</span><strong>${esc(ARCHETYPES[state.archetype].name)}</strong></div></div><div class="risk-item"><div class="line"><span>VIP roster</span><strong>${number(state.vipGuests)}</strong></div></div></div>`;
  }

  function renderModal(){
    if(!modal)return '';
    if(modal.type==='event'){
      const e=EVENTS.find(x=>x.id===modal.eventId);if(!e)return '';
      return `<div class="modal-backdrop"><div class="modal"><div class="hero"><div class="tag">${esc(e.tag)} • ${weekLabel()}</div><h2>${esc(e.title)}</h2><p>${esc(e.text)}</p></div><div class="modal-content">${e.choices.map((c,i)=>`<button class="choice" onclick="Game.resolveEvent('${e.id}',${i})" ${(c.cost&&state.cash<c.cost)?'disabled':''}><strong>${esc(c.label)}</strong><span>${esc(c.desc)}</span><em>${esc(c.hint||'')}</em></button>`).join('')}</div></div></div>`;
    }
    if(modal.type==='annual'){
      const r=modal.report;
      return `<div class="modal-backdrop"><div class="modal"><div class="hero"><div class="tag">Board of Directors</div><h2>Year ${r.year} Annual Report</h2><p>Your casino completed another year in the Las Vegas market.</p></div><div class="modal-content"><div class="grid two">${kpi('Annual Revenue',money(r.revenue),'Total property revenue')}${kpi('Annual Profit',money(r.profit),r.profit>=0?'Profitable year':'Loss-making year',r.profit>=0?'positive':'negative')}${kpi('Ending Valuation',money(r.valuation),'Estimated enterprise value','gold')}${kpi('Market Rank',`#${r.rank}`,`Reputation ${Math.round(r.reputation)}`)}</div><button class="btn primary wide" style="margin-top:16px" onclick="Game.closeModal()">Begin the next year →</button></div></div></div>`;
    }
    if(modal.type==='gameover'){
      return `<div class="modal-backdrop"><div class="modal"><div class="hero"><div class="tag">Career ended</div><h2>The House Lost</h2><p>${esc(state.casinoName)} could no longer meet its obligations. Your final legacy score was ${number(Math.round(valuation(state)/1000+state.reputation*120+state.records.weeksPlayed*18))}.</p></div><div class="modal-content"><div class="grid two">${kpi('Years Survived',state.year,'Career length')}${kpi('Best Profit',money(state.records.bestProfit),'Weekly record')}${kpi('Peak Guests',number(state.records.maxGuests),'Weekly record')}${kpi('Final Rank',`#${getPlayerRank(state)}`,'Vegas market')}</div><button class="btn primary wide" style="margin-top:16px" onclick="Game.resetGame()">Start a new casino</button></div></div></div>`;
    }
    return '';
  }

  window.Game={
    setupPick(type,value){setup[type]=value;renderSetup();},
    newGame,
    continueAuto(){const raw=localStorage.getItem(AUTOSAVE_KEY);if(raw)loadSave(raw);},
    page,
    advance:simulateWeek,
    upgrade:upgradeFacility,
    renovate:renovateFacility,
    strategy:updateStrategy,
    campaign:launchCampaign,
    hireManager,
    refreshApplicants,
    trainStaff,
    bonusStaff,
    loan:takeBankLoan,
    repay:repayDebt,
    emergency:emergencyFinancing,
    resolveEvent,
    closeModal,
    save:saveSlot,
    load:loadSlot,
    deleteSave:deleteSlot,
    exportSave,
    importSave,
    resetGame
  };

  render();
})();
