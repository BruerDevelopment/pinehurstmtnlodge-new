// Points converted from public/lodge-map.kmz. Coordinates are [lat, lng].
// Details (summary, drive times, links) are drafts written from general knowledge. Drive times are approximate and
// should be confirmed by the owner. Article slugs are the "path" field of the files in content/articles.

import { slugify } from "@/lib/article-types";
import { lowerRoute, upperRoute } from "@/configs/old-stagecoach-route";
import { peakToPeakRoute } from "@/configs/peak-to-peak-route";

// A road or route drawn on the map when its pin is selected. Its label sits at the first point of the path.
export type MapRoute = {
  name: string;
  color: string;
  path: [number, number][];
  label: string;
  // Show the label only while the mouse is over the route, instead of as a permanent label at its start.
  hoverOnly?: boolean;
};

export type MapPhoto = { src: string; alt: string }; // src is an unprefixed public path

export type MapDetails = {
  subtitle?: string; // shown under the name, e.g. "28 miles / 48 minutes away"
  summary?: string;
  driveTime?: string; // approximate drive from the lodge
  website?: string; // official site, opened in a new tab
  photos?: MapPhoto[]; // shown as a gallery at the bottom of the info panel
  articles?: string[]; // article "path" values shown as links in the panel
};

export type MapPoint = {
  name: string;
  position: [number, number];
  icon: "lodge" | "resort" | "hiking" | "food" | "shopping" | "town" | "driving" | "airport" | "park" | "springs" | "gondola" | "landmark";
  details?: MapDetails;
  // A group (town) pin lists its member pins by name. Members show in place of the group at expandZoom and above.
  members?: string[];
  expandZoom?: number;
  // Zoom used when this pin is selected. Defaults to 15.
  zoom?: number;
  // Routes drawn when this pin is selected.
  routes?: MapRoute[];
  // Draw the routes all the time, not only when the pin is selected.
  routesAlwaysVisible?: boolean;
};

export const mapCenter: [number, number] = [39.9180885, -105.4998984];
export const mapZoom = 10;

// The Peak to Peak Highway route. Both of its end pins share this object, and the map draws it once.
const peakHighway: MapRoute = {
  name: "Peak to Peak Highway",
  color: "#6b4a2b",
  path: peakToPeakRoute,
  label: "Peak to Peak Hwy (CO 72)",
  hoverOnly: true,
};

export const mapPoints: MapPoint[] = [
  {
    name: "Pinehurst Lodge",
    position: [39.9180885, -105.4998984],
    icon: "lodge",
    // Closer view when selected, so the routes and their labels are easier to read.
    zoom: 16,
    routes: [
      { name: "Upper route", color: "#1f7fc4", path: upperRoute, label: "Top Enterance - Avoid that main hill" },
      { name: "Lower route", color: "#c2570c", path: lowerRoute, label: "Main Rollinsville Enterance" },
    ],
    details: {
      summary: "Your home base in Rollinsville, with views of the Continental Divide, a hot tub, and a wood-burning stove.",
      photos: [{ src: "/photos/mtn-views/cont-divide-blue-sky.webp", alt: "The Continental Divide under a blue sky" }],
      articles: ["guides/rollinsville", "5_best_rollinsville", "guides/scrapbooking_supplies_rollinsville"],
    },
  },

  // Towns
  {
    name: "Rollinsville",
    // Near the midpoint of Toss and Gold Dirt. Confirm on a map.
    position: [39.91703, -105.50137],
    icon: "town",
    members: [
      "Toss Woodfire Eatery",
      "Gold Dirt Distillery",
      "Howlin’ Wind Brewery",
      "Salto Coffee",
      "Yerba Cha",
      "MycoMindful Mushrooms",
    ],
    expandZoom: 16,
    details: {
      subtitle: "Main Street is just two blocks away.",
      summary: `Rollinsville is a small, unincorporated mountain community in Gilpin County, Colorado, sitting along the Peak to Peak Scenic Byway between Nederland and Black Hawk near South Boulder Creek. With a population of about 250 and an elevation around 8,600 feet, it serves as a quiet mountain stop and the starting point for routes toward Rollins Pass and the Moffat Tunnel's East Portal.`,
      articles: ["guides/rollinsville", "5_best_rollinsville"],
    },
  },
  {
    name: "Nederland",
    position: [39.9614, -105.5108],
    icon: "town",
    // Its places are added once their coordinates are confirmed.
    members: [],
    expandZoom: 15,
    details: {
      subtitle: "Just 5 miles / 9 minutes away.",
      summary: `Nederland is a small mountain town in Boulder County, Colorado, sitting at an elevation of roughly 8,235 feet along the Peak to Peak Scenic Byway. With a population of around 1,600 residents, it combines historic mining roots with an artsy, laid-back mountain culture and immediate access to alpine recreation.`,
      driveTime: "about 15 min",
    },
  },
  {
    name: "Idaho Springs",
    position: [39.74280292318282, -105.49732157114597],
    icon: "town",
    members: ["Indian Hot Springs", "Mighty Argo Cable Car"],
    expandZoom: 14,
    details: {
      subtitle: "28 miles / 45 minutes away.",
      summary: `Idaho Springs is a historic mountain town in Clear Creek County, Colorado, sitting at an elevation of 7,526 feet along Clear Creek and Interstate 70. Known as "Where The Gold Rush Began," it has a population of around 1,800 and blends 19th-century mining heritage with year-round Rocky Mountain recreation.`,
    },
  },
  {
    name: "Estes Park",
    position: [40.37757846151853, -105.52227895970645],
    icon: "town",
    details: {
      subtitle: "47 miles / 1 hr 6 minutes away.",
      summary: `Estes Park is a mountain town in Larimer County, Colorado, sitting at around 7600 feet along the Big Thompson River as the primary eastern gateway to Rocky Mountain National Park. Settled in 1859 and incorporated in 1917, the town has a population of roughly 5,900 and blends alpine outdoor recreation with resort-town shops, dining, and frequent wildlife encounters.`,
    },
  },
  {
    name: "Black Hawk",
    position: [39.801991084666724, -105.49379635694704],
    icon: "shopping",
    details: {
      subtitle: "15 miles / 23 minutes away.",
      summary: `Black Hawk, Colorado is a historic gold-rush mining town in Gilpin County—about 37–40 miles west of Denver at roughly 8,000 feet in elevation—that serves as Colorado's largest casino gaming destination. Despite having a tiny full-time population of around 120–130 residents, it draws tens of thousands of visitors to its casinos, restaurants and attractions.`,
    },
  },
  {
    name: "Central City",
    position: [39.805366120020715, -105.5253351970191],
    icon: "shopping",
    details: {
      subtitle: "16 miles / 26 minutes away.",
      summary: `Central City, Colorado, is a small, high-elevation mountain municipality around 8,600 feet in the Front Range of the Rocky Mountains, roughly 26 to 39 miles west of Denver. Founded in 1859 during the Pike's Peak Gold Rush, it is the county seat of Gilpin County with a population of about 800.`,
    },
  },
  {
    name: "Golden",
    position: [39.75555598960898, -105.22158154593195],
    icon: "town",
    details: {
      subtitle: "28 miles / 48 minutes away.",
      summary: `Golden, Colorado is a historic foothill city and the county seat of Jefferson County, situated along Clear Creek at the base of the Rocky Mountains roughly 12 to 15 miles west of Denver. Known by its motto "Where the West Lives," it blends Gold Rush heritage, outdoor recreation, and major brewing, research, and engineering institutions within a small-city setting of about 20,000 residents.`,
    },
  },
  {
    name: "Denver downtown",
    position: [39.75136075117023, -104.99838405909037],
    icon: "town",
    details: {
      subtitle: "46 miles / 1 hour away.",
      summary: `Downtown Denver is a walkable urban center that blends high-rise business hubs, historic brick districts, major sports and arts venues, and easy access to outdoor recreation. The Central Business District is anchored by high-rise office towers, the federal district, and the 16th Street pedestrian mall, which features shops, restaurants, and free electric shuttle buses. Lower Downtown (LoDo) & Union Station are known for historic Victorian and brick buildings, revitalized Denver Union Station (which functions as a transit hub, hotel, and dining/shopping spot), and Larimer Square, a historic block lined with boutiques, patios, and string lights.`,
    },
  },
  {
    name: "Pearl Street Mall",
    // Estimated from memory, not a verified source. Confirm on a map before publishing.
    position: [40.0178, -105.2797],
    icon: "shopping",
    details: {
      summary: "A pedestrian mall in downtown Boulder, lined with shops, restaurants, and street performers.",
      driveTime: "about 45 min",
    },
  },

  // Airport
  {
    name: "Denver Airport",
    position: [39.85704027142448, -104.67669549183077],
    icon: "airport",
    details: {
      subtitle: "62 miles / 1 hr 20 minutes away",
      summary: `Denver International Airport opened in February 1995 northeast of Denver and is the largest airport by land area in North America at more than 52 square miles. It serves over 200 nonstop destinations.`,
    },
  },

  // Skiing
  {
    name: "Eldora Mountain Resort",
    position: [39.9372203, -105.5826786],
    icon: "resort",
    details: {
      subtitle: "8.5 miles / 16 minutes away",
      summary: `Eldora Mountain Resort is a Colorado Front Range ski area located near Nederland and Boulder as is only 15 minutes from Pinehurst Lodge. Founded in 1962, it offers 680 skiable acres, a 1,240-to-1,400-foot vertical drop, and a relaxed local atmosphere. Eldora's terrain offers 53–63 trails (with the longest run stretching up to 3 miles) and 10 total lifts, featuring a mix of beginner runs, intermediate cruisers, tree glades, and steeper expert terrain like Corona Bowl. Base elevation sits around 9,200 feet, with a summit near 10,800 feet.`,
      driveTime: "about 15 min",
      website: "https://www.eldora.com",
      articles: ["5_best_rollinsville"],
    },
  },
  {
    name: "Eldora Nordic Skiing",
    position: [39.93611983305127, -105.57951013243017],
    icon: "resort",
    details: {
      subtitle: "8.5 miles / 16 minutes away",
      summary: `Eldora Nordic Center is a cross-country skiing and snowshoeing facility located just east of the downhill ski slopes at Eldora Mountain Resort in Nederland, Colorado—roughly 21 miles west of Boulder—that offers an Extensive Trail Network, Multi-Discipline Terrain, Full-Service Gear Rentals, Lessons & Clinics, and Base Lodge Amenities.`,
      website: "https://www.eldora.com/nordic-center/overview/",
    },
  },
  {
    name: "Loveland Ski Area",
    position: [39.68026382848454, -105.89746990360767],
    icon: "resort",
    details: {
      summary: `Loveland Ski Area is a family-owned, high-altitude ski area along the Continental Divide in Colorado, located about 53 miles west of Denver on I-70 (Exit 216) just east of the Eisenhower Tunnel. Known for early openings, a long season (typically mid/late October through early May), free close-in parking, and lower ticket and pass prices than nearby mega-resorts, it offers a laid-back, local-focused mountain experience with no on-mountain resort village.`,
      website: "https://skiloveland.com/",
    },
  },
  {
    name: "Arapahoe Basin",
    position: [39.634108, -105.8714672],
    icon: "resort",
    details: {
      summary: "A ski area on the Continental Divide, known for its steep terrain and spring skiing.",
      driveTime: "about 1 hr 30 min",
      website: "https://www.arapahoebasin.com",
    },
  },
  {
    name: "Winter Park Resort",
    position: [39.8627761, -105.7787396],
    icon: "resort",
    details: {
      summary: "A large ski resort in the Fraser Valley, with runs for every level.",
      driveTime: "about 1 hr 15 min",
      website: "https://www.winterparkresort.com",
    },
  },
  {
    name: "Keystone Resort",
    position: [39.5816989, -105.9436688],
    icon: "resort",
    details: {
      summary: "A ski resort near Dillon with night skiing and a variety of terrain.",
      driveTime: "about 1 hr 30 min",
      website: "https://www.keystoneresort.com",
    },
  },
  {
    name: "Copper Mountain",
    position: [39.47556092243265, -106.16140124688921],
    icon: "resort",
    details: {
      summary: `Copper Mountain is a premier year-round alpine destination located in Summit County, Colorado—roughly 75 miles west of Denver right off Interstate 70—that is famous for its naturally divided terrain`,
      website: "https://www.coppermountain.com",
    },
  },
  {
    name: "Breckenridge Ski Resort",
    position: [39.4782643, -106.0723156],
    icon: "resort",
    details: {
      summary: "A historic mountain town with a ski resort and plenty of shops and restaurants.",
      driveTime: "about 1 hr 40 min",
      website: "https://www.breckenridge.com",
    },
  },
  {
    name: "Vail Ski Resort",
    position: [39.6061444, -106.3549717],
    icon: "resort",
    details: {
      summary: "One of the largest ski resorts in North America, with a village at the base.",
      driveTime: "about 2 hrs",
      website: "https://www.vail.com",
    },
  },
  {
    name: "Beaver Creek Resort",
    position: [39.6016505, -106.5316112],
    icon: "resort",
    details: {
      summary: "A ski resort next to Vail, known for its family-friendly runs and village.",
      driveTime: "about 2 hrs 10 min",
      website: "https://www.beavercreek.com",
    },
  },
  {
    name: "Steamboat Ski Resort",
    position: [40.4537983, -106.7708804],
    icon: "resort",
    details: {
      summary: "A ski resort in Steamboat Springs, known for its powder and hot springs in town.",
      driveTime: "about 3 hrs 15 min",
      website: "https://www.steamboat.com",
    },
  },
  {
    name: "Aspen Snowmass Ski Resort",
    position: [39.1895221, -106.9497086],
    icon: "resort",
    details: {
      summary: "Four ski mountains around Aspen and Snowmass, with a range of terrain.",
      driveTime: "about 4 hrs",
      website: "https://www.aspensnowmass.com",
    },
  },
  {
    name: "Crested Butte Mountain Resort",
    position: [38.8991036, -106.9657648],
    icon: "resort",
    details: {
      summary: "A ski resort known for its extreme terrain and a small historic town.",
      driveTime: "about 4 hrs 30 min",
      website: "https://www.crestedbuttemountain.com",
    },
  },

  // Hiking
  {
    name: "James Peak Wilderness",
    position: [39.8717673, -105.6963974],
    icon: "hiking",
    details: {
      summary: `The James Peak Wilderness is a roughly 17,000-acre designated wilderness area in Colorado's Arapaho and Roosevelt National Forests, located west of Rollinsville and bordering the Indian Peaks Wilderness to the north. Established in 2002 and named for botanist Dr. Edwin James, it features rugged 13,000-foot peaks, alpine lakes, and sections of the Continental Divide Trail.`,
      driveTime: "about 20 min",
      website: "https://www.fs.usda.gov/arp",
      articles: ["5_best_hikes_rollinsville"],
    },
  },
  {
    name: "East Portal Trail Head",
    position: [39.9031556582124, -105.64427173243197],
    icon: "hiking",
    details: {
      subtitle: "8.4 miles / 22 minutes away",
      summary: `East Portal serves as a major trailhead at roughly 9,200 feet elevation next to the historic Moffat Tunnel, providing access to the James Peak Wilderness, the Continental Divide Trail (CDT), and several alpine lakes and creek routes.`,
    },
  },
  {
    name: "Mud Lake (Kinnikinnick Trailhead)",
    position: [39.97961380658818, -105.50793778342053],
    icon: "hiking",
    details: {
      subtitle: "7.3 miles / 15 minutes away",
      summary: `Mud Lake is a high-altitude reflective pool set within the 231-acre Mud Lake Open Space managed by Boulder County. The Kinnickinnick Loop (often hiked alongside the Tungsten Loop) is an easy, family-friendly trail that winds through pine forests, aspen groves, and wildflower meadows with views toward the Indian Peaks Wilderness.`,
    },
  },
  {
    name: "Caribou Ranch",
    position: [39.98249182648101, -105.51926033242808],
    icon: "hiking",
    details: {
      subtitle: "7.7 miles / 16 minutes away",
      summary: `The Caribou Ranch Trail—most commonly hiked as a ~4.8-mile lollipop loop combining the DeLonde Trail and Blue Bird Loop—is an easy-to-moderate route through Caribou Ranch Open Space near Nederland and Rollinsville, Colorado. Winding through montane pine and aspen forests, open meadows, and beaver wetlands beneath the Continental Divide, the gentle path blends quiet mountain scenery with 19th-century mining and ranching history. Access is seasonal, so check before you go.`,
      articles: ["5_best_hikes_rollinsville"],
    },
  },
  {
    name: "West Magnolia Loop",
    position: [39.94702014996451, -105.5177555901011],
    icon: "hiking",
    details: {
      subtitle: "4 miles / 9 minutes away",
      summary: `West Magnolia is a trail network and off-road route in the Arapaho and Roosevelt National Forests featuring roughly 8 miles of singletrack and 8 miles of seasonal forest roads. It sits around 8,500 to 9,300+ feet in elevation and is popular for hiking, mountain biking, horseback riding, camping, and 4x4 driving.`,
    },
  },
  {
    name: "Raccoon Trail Access",
    position: [39.87606904498326, -105.44920004777659],
    icon: "hiking",
    details: {
      subtitle: "7 miles / 14 minutes away",
      summary: `Raccoon Trail is a moderate 2.6- to 2.7-mile loop (up to ~3.4 miles depending on connector paths) in the northern section of Golden Gate Canyon State Park, near Rollinsville, Colorado. It features roughly 470 to 515 feet of elevation gain, takes about 1 to 1.5 hours, and winds through conifer forests, aspen groves, and open meadows with views toward Panorama Point and the Front Range.`,
    },
  },

  // Parks
  {
    name: "Golden Gate State Park",
    position: [39.83104047031939, -105.41051157476386],
    icon: "park",
    details: {
      summary: `Golden Gate Canyon State Park is a 12,000-acre mountain park northwest of Golden, Colorado (about 30 miles west of Denver), spanning elevations from 7,600 to over 10,000 feet. Known for its dense forests, open mountain meadows, autumn aspen groves, and sweeping views from Panorama Point, it is also Colorado's first designated DarkSky International Urban Night Sky Place.`,
      website: "https://cpw.state.co.us/state-parks/golden-gate-canyon-state-park",
    },
  },
  {
    name: "Rocky Mountain National Park",
    position: [40.353754658515726, -105.68473301941128],
    icon: "park",
    details: {
      summary: `Rocky Mountain National Park is a 415-square-mile (265,807-acre) park in north-central Colorado, established in 1915, spanning montane valleys, subalpine forests, and high alpine tundra. Located roughly 55 to 75 miles northwest of Denver between the gateway towns of Estes Park and Grand Lake, it is bisected by the Continental Divide and reaches 14,259 feet at Longs Peak.`,
      website: "https://www.nps.gov/romo/index.htm",
    },
  },

  // Places of interest
  {
    name: "Moffat Tunnel East Portal",
    position: [39.903185440706245, -105.64323659010381],
    icon: "landmark",
    details: {
      summary: `The Moffat Tunnel is a 6.2-mile-long active railroad tunnel bored beneath Colorado's Continental Divide and James Peak, carrying freight, passenger rail, and water between the Front Range and the Western Slope. It is named after railroad pioneer David H. Moffat, who sought a lower, more reliable crossing than the steep, snow-plagued Rollins Pass route over the Continental Divide. Built between 1923 and 1928 by roughly 800 workers who excavated about three billion pounds of rock, 28 workers died during its construction, and the project is recognized as a National Historic Civil Engineering Landmark. The Moffat Tunnel cut mountain crossing time from 2 ½ - 5 hours down to roughly 12 minutes, helping to substantially shorten rail distances between Denver and western destinations.`,
    },
  },
  {
    name: "Moffat Tunnel West Portal",
    position: [39.89112233750293, -105.76131105080627],
    icon: "landmark",
    details: {},
  },
  {
    name: "Shoshoni Yoga Retreat",
    position: [39.925987489316064, -105.48132336021563],
    icon: "landmark",
    details: {
      subtitle: "1.9 miles / 6 minutes",
      summary: `Shoshoni Yoga Retreat is a secluded residential ashram and spiritual retreat center tucked into the Rocky Mountains near Rollinsville, Colorado—just off the Peak to Peak Scenic Byway—offering structured weekend stays focused on yoga, meditation, and nature immersion.`,
      website: "https://www.shoshoni.org/",
    },
  },

  // Hot springs and gondola (members of the Idaho Springs group)
  {
    name: "Indian Hot Springs",
    position: [39.739471673575316, -105.51287644963443],
    icon: "springs",
    details: {
      subtitle: "27 miles / 45 minutes",
      summary: `Indian Hot Springs is a historic geothermal resort in Idaho Springs, Colorado—just 30 miles west of Denver off I-70—best known for its tropical greenhouse swimming pool and subterranean rock-carved soaking caves.`,
      website: "https://indianhotsprings.com/",
    },
  },
  {
    name: "Mighty Argo Cable Car",
    position: [39.74273287155565, -105.5067721189476],
    icon: "gondola",
    details: {
      summary: `The Mighty Argo Cable Car is a scenic gondola ride in Idaho Springs, Colorado, that climbs about 1,300 vertical feet over 1.2 miles in roughly 10 minutes from the historic Argo Mill (at 2350 Riverside Dr.) to Miners Point at 8,800 feet elevation. The ride offers spectacular views, access to mountain biking & hiking trails, and a saloon.`,
      website: "https://mightyargo.com/",
    },
  },

  // Rollinsville Main Street (members of the Rollinsville group)
  {
    name: "Toss Woodfire Eatery",
    position: [39.91694, -105.50122],
    icon: "food",
    zoom: 18,
    details: {
      summary: "Wood-fired pizza in Rollinsville, one of the restaurants guests mention most.",
      articles: ["guides/rollinsville"],
    },
  },
  {
    name: "Gold Dirt Distillery",
    position: [39.91711, -105.50151],
    icon: "food",
    zoom: 18,
    details: {
      summary: "A distillery in Rollinsville with cocktails, a short walk from the lodge.",
      articles: ["guides/rollinsville"],
    },
  },
  {
    name: "Howlin’ Wind Brewery",
    position: [39.91746850199142, -105.50223107475951],
    icon: "food",
    zoom: 18,
    details: {},
  },
  {
    name: "Salto Coffee",
    position: [39.917484959370235, -105.50224180359535],
    icon: "food",
    zoom: 18,
    details: {
      website: "https://saltocoffee.com/",
    },
  },
  {
    name: "Yerba Cha",
    position: [39.9172303121876, -105.50153543189516],
    icon: "food",
    zoom: 18,
    details: {
      subtitle: "141 Main Street, Rollinsville",
    },
  },
  {
    name: "MycoMindful Mushrooms",
    position: [39.917444445587705, -105.50201196126707],
    icon: "shopping",
    zoom: 18,
    details: {
      summary: `MycoMindful Mushrooms is a Rocky Mountain mushroom farm and wellness brand based in Rollinsville, Colorado (ZIP 80474), founded by Bryan Greenan, a neuroscience graduate, certified clinical herbalist, and nutritionist. The business combines regenerative farming, foraging, and herbalism to produce gourmet and medicinal mushroom products for the local community.`,
      website: "https://www.mycomindfulmushrooms.com/",
    },
  },

  // Peak to Peak Scenic Byway: one pin at each end, both drawing the same route
  {
    name: "Peak to Peak Scenic Byway, Estes Park (north end)",
    position: [40.3755255786664, -105.50956767743621],
    icon: "driving",
    routes: [peakHighway],
    routesAlwaysVisible: true,
    details: {
      summary: `The Peak to Peak Scenic Byway is Colorado’s oldest scenic highway (established in 1918), spanning 55 miles along the Front Range from Black Hawk in the south to Estes Park in the north.`,
    },
  },
  {
    name: "Peak to Peak Scenic Byway, Black Hawk (south end)",
    position: [39.80253519391408, -105.49376650360107],
    icon: "driving",
    routes: [peakHighway],
    routesAlwaysVisible: true,
    details: {
      summary: `The Peak to Peak Scenic Byway is Colorado’s oldest scenic highway (established in 1918), spanning 55 miles along the Front Range from Black Hawk in the south to Estes Park in the north.`,
    },
  },
];

// URL slug for a pin, e.g. "Eldora Mountain" -> "eldora-mountain". Used by /area-guide/map/<slug>.
export function mapPointSlug(point: MapPoint): string {
  return slugify(point.name);
}

// Two pins with the same slug would share one page, so fail the build instead.
const slugs = mapPoints.map(mapPointSlug);
if (new Set(slugs).size !== slugs.length) {
  throw new Error(`Duplicate map point slugs: ${slugs.join(", ")}`);
}

export function findMapPoint(slug: string): MapPoint | undefined {
  return mapPoints.find((point) => mapPointSlug(point) === slug);
}

// The group a pin belongs to, if any.
export function parentOf(point: MapPoint): MapPoint | undefined {
  return mapPoints.find((group) => group.members?.includes(point.name));
}

// The pins in a group, in the order listed.
export function memberPoints(group: MapPoint): MapPoint[] {
  return (group.members ?? [])
    .map((name) => mapPoints.find((p) => p.name === name))
    .filter((p): p is MapPoint => Boolean(p));
}

// Zoom used when a pin is selected: its own zoom, but never below what its group needs to show it.
export function selectZoom(point: MapPoint): number {
  return Math.max(point.zoom ?? 15, parentOf(point)?.expandZoom ?? 0);
}

// Group rules are checked when this module loads, so a bad edit fails the build instead of the map.
for (const point of mapPoints) {
  for (const name of point.members ?? []) {
    const member = mapPoints.find((p) => p.name === name);
    if (!member) throw new Error(`Map group "${point.name}" lists an unknown pin "${name}"`);
    if (member.members) throw new Error(`Map group "${point.name}" cannot contain the group "${name}"`);
  }
  if (point.members && point.expandZoom === undefined) {
    throw new Error(`Map group "${point.name}" needs an expandZoom`);
  }
}
const grouped = mapPoints.flatMap((point) => point.members ?? []);
if (new Set(grouped).size !== grouped.length) {
  throw new Error("A map pin belongs to more than one group");
}

export function mapPointHref(point: MapPoint): string {
  return `/area-guide/map/${mapPointSlug(point)}`;
}
