import sqlite3
import os

DATABASE_PATH = os.path.join(os.path.dirname(__file__), 'parkx.db')
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), 'schema.sql')

def get_db_connection():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(force=False):
    if force and os.path.exists(DATABASE_PATH):
        os.remove(DATABASE_PATH)
        print("Existing database deleted.")

    if not os.path.exists(DATABASE_PATH):
        print("Initializing database...")
        with open(SCHEMA_PATH, 'r') as f:
            schema = f.read()
        
        conn = get_db_connection()
        conn.executescript(schema)
        conn.commit()
        conn.close()
        print("Database initialized successfully.")
    else:
        print("Database already exists.")

# User functions
def create_user(user_data):
    """
    user_data = {
        'login_code': '123456',
        'first_name': 'John',
        'last_name': 'Doe',
        'phone': '555-0199',
        'email': 'john@example.com',
        'user_role': 'resident',
        'lot_id': 1 (optional)
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO users (login_code, first_name, last_name, phone, email, user_role, lot_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            user_data['login_code'],
            user_data['first_name'],
            user_data['last_name'],
            user_data['phone'],
            user_data['email'],
            user_data['user_role'],
            user_data.get('lot_id')
        ))
        user_id = cursor.lastrowid
        conn.commit()
        return user_id
    except sqlite3.IntegrityError as e:
        print(f"Error creating user: {e}")
        return None
    finally:
        conn.close()

def get_user_by_id(user_id):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_user_by_email(email):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM users WHERE email = ?', (email,)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_user_by_login_code(login_code):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM users WHERE login_code = ?', (login_code,)).fetchone()
    conn.close()
    return dict(row) if row else None

# Parking Lot functions
def create_parking_lot(name):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO parking_lots (name) VALUES (?)", (name,))
        lot_id = cursor.lastrowid
        conn.commit()
        return lot_id
    except sqlite3.IntegrityError as e:
        print(f"Error creating parking lot: {e}")
        return None
    finally:
        conn.close()

def get_all_parking_lots():
    conn = get_db_connection()
    rows = conn.execute('SELECT * FROM parking_lots').fetchall()
    conn.close()
    return [dict(row) for row in rows]

# Parking Spot functions
def add_parking_spot(spot_data):
    """
    spot_data = {
        'lot_id': 1,
        'label': 'A1',
        'target_role': 'resident',
        'allocation_type': 'long_term',
        'ev_spot': False,
        'handicap_spot': False,
        'x': 10.5,
        'y': 20.0,
        'width': 50,
        'height': 100
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO parking_spots (
                lot_id, label, target_role, allocation_type, ev_spot, handicap_spot, x, y, width, height
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            spot_data['lot_id'],
            spot_data['label'],
            spot_data.get('target_role', 'any'),
            spot_data.get('allocation_type', 'flexible'),
            spot_data.get('ev_spot', 0),
            spot_data.get('handicap_spot', 0),
            spot_data.get('x'),
            spot_data.get('y'),
            spot_data.get('width'),
            spot_data.get('height')
        ))
        spot_id = cursor.lastrowid
        conn.commit()
        return spot_id
    except sqlite3.IntegrityError as e:
        print(f"Error adding parking spot: {e}")
        return None
    finally:
        conn.close()

def get_spots_by_lot(lot_id):
    conn = get_db_connection()
    rows = conn.execute('SELECT * FROM parking_spots WHERE lot_id = ?', (lot_id,)).fetchall()
    conn.close()
    return [dict(row) for row in rows]

def find_available_spot(lot_id, user_role, duration_type):
    """
    Find an available spot based on role and duration type.
    Mapping duration_type to allocation_type:
    'hourly', 'daily' -> 'short_term'
    'weekly', 'monthly', 'yearly' -> 'long_term'
    """
    allocation_map = {
        'hourly': 'short_term',
        'daily': 'short_term',
        'weekly': 'long_term',
        'monthly': 'long_term',
        'yearly': 'long_term'
    }
    target_alloc = allocation_map.get(duration_type, 'flexible')
    
    conn = get_db_connection()
    # If user is a resident, don't filter by allocation_type
    if user_role == 'resident':
        query = """
            SELECT label FROM parking_spots 
            WHERE lot_id = ? 
            AND (target_role = 'resident' OR target_role = 'any')
            LIMIT 1
        """
        row = conn.execute(query, (lot_id,)).fetchone()
    else:
        # For guests/others, maintain the allocation type distinction
        query = """
            SELECT label FROM parking_spots 
            WHERE lot_id = ? 
            AND (target_role = ? OR target_role = 'any')
            AND (allocation_type = ? OR allocation_type = 'flexible')
            LIMIT 1
        """
        row = conn.execute(query, (lot_id, user_role, target_alloc)).fetchone()
    
    conn.close()
    return row['label'] if row else None

# Vehicle functions
def add_vehicle(vehicle_data):
    """
    vehicle_data = {
        'license_plate': 'ABC-123',
        'car_make': 'Toyota',
        'car_model': 'Camry',
        'car_color': 'Silver',
        'user_id': 1
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO vehicles (license_plate, car_make, car_model, car_color, user_id)
            VALUES (?, ?, ?, ?, ?)
        """, (
            vehicle_data['license_plate'],
            vehicle_data['car_make'],
            vehicle_data['car_model'],
            vehicle_data['car_color'],
            vehicle_data['user_id']
        ))
        vehicle_id = cursor.lastrowid
        conn.commit()
        return vehicle_id
    except sqlite3.IntegrityError as e:
        print(f"Error adding vehicle: {e}")
        return None
    finally:
        conn.close()

def get_vehicle_by_user(user_id):
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM vehicles WHERE user_id = ?', (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

# Parking Pass functions
def create_pass(pass_data):
    """
    pass_data = {
        'passId': 'PASS-XYZ',
        'spotNumber': 'A-10',
        'licensePlate': 'ABC-123',
        'carMake': 'Toyota',
        'carModel': 'Camry',
        'carColor': 'Silver',
        'startDate': '2026-02-04',
        'startTime': '12:00',
        'endDate': '2026-02-05',
        'endTime': '12:00',
        'durationType': 'daily',
        'cost': 20.0,
        'userRole': 'resident',
        'loginCode': '123456',
        'issuedAt': '2026-02-04 11:00:00'
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO parking_passes (
                pass_id, spot_number, license_plate, car_make, car_model, car_color,
                start_date, start_time, end_date, end_time, duration_type, cost, user_role, login_code, issued_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            pass_data['passId'],
            pass_data['spotNumber'],
            pass_data['licensePlate'],
            pass_data.get('carMake'),
            pass_data.get('carModel'),
            pass_data.get('carColor'),
            pass_data['startDate'],
            pass_data['startTime'],
            pass_data['endDate'],
            pass_data['endTime'],
            pass_data['durationType'],
            pass_data['cost'],
            pass_data.get('userRole'),
            pass_data.get('loginCode'),
            pass_data['issuedAt']
        ))
        pass_internal_id = cursor.lastrowid
        conn.commit()
        return pass_internal_id
    except sqlite3.IntegrityError as e:
        print(f"Error creating pass: {e}")
        return None
    finally:
        conn.close()

def get_active_passes():
    conn = get_db_connection()
    # Simple logic: get all passes (could filter by current date/time)
    rows = conn.execute('SELECT * FROM parking_passes ORDER BY id DESC').fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_active_pass_by_login(login_code):
    """Find the most recent pass for a login code."""
    conn = get_db_connection()
    # In a production app, we'd check if end_date/time is still in the future
    row = conn.execute(
        'SELECT * FROM parking_passes WHERE login_code = ? ORDER BY id DESC LIMIT 1', 
        (login_code,)
    ) .fetchone()
    conn.close()
    return dict(row) if row else None

def update_pass_extension(pass_id, new_end_date, new_end_time, additional_cost):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            UPDATE parking_passes 
            SET end_date = ?, end_time = ?, cost = cost + ?
            WHERE pass_id = ?
        """, (new_end_date, new_end_time, additional_cost, pass_id))
        success = cursor.rowcount > 0
        conn.commit()
        return success
    except Exception as e:
        print(f"Error updating pass: {e}")
        return False
    finally:
        conn.close()

# Violation/Ticket functions
def create_violation(violation_data):
    """
    violation_data = {
        'category': 'PARKING VIOLATION',
        'specificIssue': 'Vehicle parked in my space',
        'location': 'Lot B, Space 42',
        'vehicleInfo': 'ABC-123, Toyota Camry, Silver',
        'description': 'Someone is in my spot.',
        'files': []
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO violations (
                category, specific_issue, location, vehicle_info, description, files_count
            ) VALUES (?, ?, ?, ?, ?, ?)
        """, (
            violation_data['category'],
            violation_data['specificIssue'],
            violation_data.get('location'),
            violation_data.get('vehicleInfo'),
            violation_data.get('description'),
            len(violation_data.get('files', []))
        ))
        violation_id = cursor.lastrowid
        conn.commit()
        return violation_id
    except sqlite3.IntegrityError as e:
        print(f"Error creating violation: {e}")
        return None
    finally:
        conn.close()

# Alert functions
def create_alert(alert_data):
    """
    alert_data = {
        'loginCode': '123456',
        'severity': 'red',
        'subject': 'URGENT: Parking Violation',
        'message': 'Your vehicle is blocking the fire exit. Move it immediately.'
    }
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO alerts (login_code, severity, subject, message)
            VALUES (?, ?, ?, ?)
        """, (
            alert_data['loginCode'],
            alert_data['severity'],
            alert_data['subject'],
            alert_data['message']
        ))
        conn.commit()
        return cursor.lastrowid
    except Exception as e:
        print(f"Error creating alert: {e}")
        return None
    finally:
        conn.close()

def get_alerts_by_user(login_code):
    """Get all alerts for a specific user."""
    conn = get_db_connection()
    try:
        rows = conn.execute(
            'SELECT * FROM alerts WHERE login_code = ? ORDER BY created_at DESC',
            (login_code,)
        ).fetchall()
        return [dict(row) for row in rows]
    except Exception as e:
        print(f"Error fetching alerts: {e}")
        return []
    finally:
        conn.close()



if __name__ == "__main__":
    # For recreation, we can set force=True
    init_db(force=True)
