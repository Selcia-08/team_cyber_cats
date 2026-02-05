import fs from 'fs';
import path from 'path';

// --- CONFIGURATION ---
const OUTPUT_FILE = path.join(__dirname, '../db/seed/fairness_seed_tn_large.sql');

const CITIES = [
    { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
    { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
    { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
    { name: 'Trichy', lat: 10.7905, lng: 78.7047 },
    { name: 'Salem', lat: 11.6643, lng: 78.1460 },
    { name: 'Tirunelveli', lat: 8.7139, lng: 77.7567 },
    { name: 'Erode', lat: 11.3410, lng: 77.7172 },
    { name: 'Vellore', lat: 12.9165, lng: 79.1325 },
    { name: 'Thanjavur', lat: 10.7870, lng: 79.1378 },
    { name: 'Hosur', lat: 12.7409, lng: 77.8253 }
];

const FIRST_NAMES = ['Aarav', 'Vihaan', 'Aditya', 'Sai', 'Arjun', 'Reyansh', 'Muhammad', 'Rohan', 'Krishna', 'Ishaan', 'Karthik', 'Senthil', 'Murugan', 'Kumar', 'Raja', 'Anand', 'Vijay', 'Surya', 'Ajith', 'Vikram', 'Priya', 'Lakshmi', 'Anjali', 'Divya', 'Deepa', 'Meena', 'Kavitha'];
const LAST_NAMES = ['Kumar', 'Reddy', 'Rao', 'Iyer', 'Pillai', 'Gounder', 'Nadar', 'Chettiar', 'Naidu', 'Sultan', 'Fernandes', 'Sundaram', 'Manickam', 'Perumal', 'Swamy'];

// Deterministic Pseudo-Random Number Generator (Linear Congruential Generator)
class Random {
    private seed: number;
    constructor(seed: number) { this.seed = seed; }
    next() {
        this.seed = (this.seed * 9301 + 49297) % 233280;
        return this.seed / 233280;
    }
    // Range [min, max)
    range(min: number, max: number) { return min + this.next() * (max - min); }
    // Range Int [min, max]
    int(min: number, max: number) { return Math.floor(this.range(min, max + 1)); }
    pick<T>(arr: T[]): T { return arr[this.int(0, arr.length - 1)]; }
}

const rng = new Random(12345); // Fixed Seed for Determinism

// --- GENERATION LOGIC ---

function generateSQL() {
    let sql = `-- =================================================================================================
-- FAIRNESS DISPATCH SYSTEM - LARGE SCALE TN DATASET (Pro Edition + Auth)
-- Generated deterministically. Includes Age, Gender, Home Locations, and AUTH Credentials.
-- Schema Reset Included.
-- =================================================================================================

-- 1. DROP EXISTING TABLES
DROP TABLE IF EXISTS route_assignments CASCADE;
DROP TABLE IF EXISTS driver_workload_history CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS delivery_partners CASCADE;
DROP TABLE IF EXISTS admin_users CASCADE;
DROP TABLE IF EXISTS system_config CASCADE;

-- 2. CREATE SCHEMA (Matching schema.sql)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE delivery_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE,
  password TEXT,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  status TEXT CHECK (status IN ('active', 'inactive')) DEFAULT 'active',
  
  -- Demographics & Location
  age INT,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  home_lat FLOAT,
  home_lng FLOAT,
  home_address TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  total_packages INT NOT NULL,
  estimated_time_min INT NOT NULL,
  distance_km FLOAT NOT NULL,
  traffic_index FLOAT DEFAULT 0,    -- 0.0 (clear) to 1.0 (heavy)
  weather_severity FLOAT DEFAULT 0, -- 0.0 (clear) to 1.0 (severe)
  status TEXT DEFAULT 'unassigned', -- unassigned, assigned, completed
  -- Navigation Data
  pickup_lat FLOAT,
  pickup_lng FLOAT,
  drop_lat FLOAT,
  drop_lng FLOAT,
  pickup_address TEXT,
  drop_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE driver_workload_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES delivery_partners(id),
  workload_score FLOAT NOT NULL,
  route_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE route_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES routes(id),
  driver_id UUID REFERENCES delivery_partners(id),
  assignment_reason TEXT,
  fairness_cost_at_time FLOAT,
  navigation_url TEXT,
  assigned_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value_num FLOAT,
  value_str TEXT,
  description TEXT
);

-- 3. SEED CONFIG & ADMIN
INSERT INTO system_config (key, value_num, description) VALUES
('weight_packages', 0.5, 'Impact of package count'),
('weight_time', 0.3, 'Impact of time'),
('weight_traffic', 50.0, 'Impact of traffic'),
('weight_weather', 50.0, 'Impact of weather'),
('history_days', 7, 'Rolling window days'),
('traffic_congestion_threshold', 0.7, 'Traffic threshold'),
('recent_heavy_route_penalty', 15.0, 'Penalty for heavy previous day'),
('senior_age_threshold', 50, 'Age above which easing applies'),
('senior_route_ease_factor', 0.85, 'Multiplier for route score (0-1) for seniors'),
('night_start_hour', 19, 'Hour (0-23) when night safety mode starts'),
('night_end_hour', 6, 'Hour (0-23) when night safety mode ends'),
('safety_distance_weight', 2.0, 'Penalty weight per km distance from home for night/female');

INSERT INTO admin_users (username, password) VALUES ('admin', 'admin@123');

`;

    // 1. DRIVERS (80)
    const drivers = [];
    sql += `-- DRIVERS (80)\nINSERT INTO delivery_partners (id, username, password, name, city, status, age, gender, home_lat, home_lng, home_address) VALUES\n`;
    for (let i = 0; i < 80; i++) {
        const id = `d0000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;
        const fname = rng.pick(FIRST_NAMES);
        const lname = rng.pick(LAST_NAMES);
        const name = `${fname} ${lname}`;

        // Credentials
        const username = fname.toLowerCase() + (i > 20 ? i : ''); // Ensure minimal uniqueness if repeats, simplified
        const password = `${username}@123`;

        const cityObj = rng.pick(CITIES);
        const city = cityObj.name;

        const age = rng.int(22, 60);
        const gender = rng.next() > 0.3 ? 'male' : 'female'; // ~30% Female

        // Home Location: Within 3km of city center
        const hLat = cityObj.lat + rng.range(-0.03, 0.03);
        const hLng = cityObj.lng + rng.range(-0.03, 0.03);

        drivers.push({ id, name, city });
        sql += `('${id}', '${username}', '${password}', '${name}', '${city}', 'active', ${age}, '${gender}', ${hLat.toFixed(6)}, ${hLng.toFixed(6)}, 'Home: ${city} Area')${i === 79 ? ';' : ','}\n`;
    }
    sql += '\n';

    // 2. HISTORY
    sql += `-- HISTORY (~500 records)\nINSERT INTO driver_workload_history (driver_id, workload_score, route_date) VALUES\n`;
    const historylines = [];
    for (const driver of drivers) {
        // Decide if driver is Overworked (Heavy), Regular, or Light
        const type = rng.next();
        let daysWorked = 0;
        let baseLoad = 0;

        if (type < 0.2) { // Underworked
            daysWorked = rng.int(1, 3);
            baseLoad = 40;
        } else if (type < 0.8) { // Regular
            daysWorked = rng.int(4, 6);
            baseLoad = 100;
        } else { // Overworked
            daysWorked = rng.int(5, 7);
            baseLoad = 180;
        }

        for (let d = 0; d < daysWorked; d++) {
            const dateOffset = rng.int(1, 7);
            const score = baseLoad + rng.range(-20, 20);
            historylines.push(`('${driver.id}', ${score.toFixed(1)}, CURRENT_DATE - INTERVAL '${dateOffset} days')`);
        }
    }
    sql += historylines.join(',\n') + ';\n\n';

    // 3. ROUTES (200)
    sql += `-- ROUTES (200 Unassigned)\nINSERT INTO routes (
    total_packages, estimated_time_min, distance_km, traffic_index, weather_severity, 
    pickup_lat, pickup_lng, drop_lat, drop_lng, pickup_address, drop_address, status
) VALUES\n`;

    const routelines = [];
    for (let i = 0; i < 200; i++) {
        const city = rng.pick(CITIES);
        // Random offset ~5-10km
        const pickLat = city.lat + rng.range(-0.05, 0.05);
        const pickLng = city.lng + rng.range(-0.05, 0.05);
        const dropLat = city.lat + rng.range(-0.05, 0.05);
        const dropLng = city.lng + rng.range(-0.05, 0.05);

        const packages = rng.int(5, 120);
        // Time correlates with distance + random
        const dist = rng.range(2, 40);
        const time = Math.floor(dist * 3 + packages * 1.5 + rng.range(10, 30));

        const traffic = rng.next().toFixed(2);
        const weather = (rng.next() > 0.8 ? rng.range(0.5, 1.0) : 0.0).toFixed(2); // Mostly clear, sometimes bad

        routelines.push(`(${packages}, ${time}, ${dist.toFixed(1)}, ${traffic}, ${weather}, ${pickLat.toFixed(6)}, ${pickLng.toFixed(6)}, ${dropLat.toFixed(6)}, ${dropLng.toFixed(6)}, 'Pickup near ${city.name}', 'Drop near ${city.name}', 'unassigned')`);
    }

    sql += routelines.join(',\n') + ';\n';

    return sql;
}

const sqlContent = generateSQL();
fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, sqlContent);
console.log(`Generated ${OUTPUT_FILE}`);
