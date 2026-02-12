-- ParkX Database Schema

-- Table for parking lots
CREATE TABLE IF NOT EXISTS parking_lots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

-- Table for users
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login_code TEXT NOT NULL, -- 6 digit login code
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    user_role TEXT NOT NULL, -- e.g., 'resident', 'visitor', 'admin'
    lot_id INTEGER, -- User is tied to a specific parking lot
    FOREIGN KEY (lot_id) REFERENCES parking_lots(id)
);

-- Table for vehicles
CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    license_plate TEXT UNIQUE NOT NULL,
    car_make TEXT NOT NULL,
    car_model TEXT NOT NULL,
    car_color TEXT NOT NULL,
    user_id INTEGER UNIQUE NOT NULL, -- One car per user (1:1 relationship)
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Table for parking spots
CREATE TABLE IF NOT EXISTS parking_spots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lot_id INTEGER NOT NULL,
    label TEXT NOT NULL, -- e.g., 'A1', '101'
    target_role TEXT DEFAULT 'any', -- 'resident', 'guest', 'any'
    allocation_type TEXT DEFAULT 'flexible', -- 'short_term', 'long_term', 'flexible'
    ev_spot BOOLEAN DEFAULT 0,
    handicap_spot BOOLEAN DEFAULT 0,
    x REAL, -- SVG coordinate
    y REAL, -- SVG coordinate
    width REAL, -- SVG dimension
    height REAL, -- SVG dimension
    FOREIGN KEY (lot_id) REFERENCES parking_lots(id) ON DELETE CASCADE,
    UNIQUE(lot_id, label) -- Spot labels should be unique within a lot
);

-- Table for parking passes
CREATE TABLE IF NOT EXISTS parking_passes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pass_id TEXT UNIQUE NOT NULL,
    spot_number TEXT NOT NULL,
    license_plate TEXT NOT NULL,
    car_make TEXT,
    car_model TEXT,
    car_color TEXT,
    start_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_date TEXT NOT NULL,
    end_time TEXT NOT NULL,
    duration_type TEXT NOT NULL,
    cost REAL NOT NULL,
    user_role TEXT,
    login_code TEXT, -- Link pass to user
    issued_at TEXT NOT NULL
);

-- Table for violations/tickets
CREATE TABLE IF NOT EXISTS violations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    specific_issue TEXT NOT NULL,
    location TEXT,
    vehicle_info TEXT,
    description TEXT,
    files_count INTEGER DEFAULT 0,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Table for alerts/notifications
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login_code TEXT NOT NULL,
    severity TEXT NOT NULL, -- 'red', 'yellow', 'green'
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (login_code) REFERENCES users(login_code)
);
