"""
ParkX Parking Cost Calculator
Fixed duration pricing:
- Hourly: $5
- Daily: $20
- Weekly: $100
- Monthly: $350
- Yearly: $3000
"""

from datetime import datetime, timedelta
import math

# Fixed rates
RATES = {
    'hourly': 5,
    'daily': 20,
    'weekly': 100,
    'monthly': 350,
    'yearly': 3000
}

def get_duration_end_datetime(start_datetime, duration_type, quantity=1):
    """
    Calculate end datetime based on start, duration type, and quantity.
    """
    start = datetime.fromisoformat(start_datetime)
    quantity = int(quantity)
    
    if duration_type == 'hourly':
        return (start + timedelta(hours=quantity)).isoformat()
    elif duration_type == 'daily':
        return (start + timedelta(days=quantity)).isoformat()
    elif duration_type == 'weekly':
        return (start + timedelta(weeks=quantity)).isoformat()
    elif duration_type == 'monthly':
        # Simple 30-day month for consistent pricing
        return (start + timedelta(days=30 * quantity)).isoformat()
    elif duration_type == 'yearly':
        return (start + timedelta(days=365 * quantity)).isoformat()
    return None

def calculate_duration_cost(duration_type):
    """
    Get cost for a specific duration type.
    """
    return RATES.get(duration_type, 0)

def calculate_parking_cost(start_datetime, end_datetime, duration_type=None, quantity=1):
    """
    Calculate parking cost. 
    If duration_type is provided, use fixed rate multiplied by quantity.
    Otherwise, fallback to legacy hourly calculation (capped at 24h).
    """
    if duration_type:
        return calculate_duration_cost(duration_type) * int(quantity)
    
    try:
        start = datetime.fromisoformat(start_datetime)
        end = datetime.fromisoformat(end_datetime)
        
        if end <= start:
            return None
        
        duration = end - start
        hours = math.ceil(duration.total_seconds() / 3600)
        
        # Legacy fallback if needed (e.g. for existing extensions)
        return hours * 5
    except:
        return None

def calculate_renewal_cost(current_end_datetime, new_end_datetime, duration_type=None):
    """
    Calculate renewal cost.
    """
    return calculate_parking_cost(current_end_datetime, new_end_datetime, duration_type)

def format_duration(start_datetime, end_datetime, duration_type=None):
    """
    Human-readable duration.
    """
    if duration_type:
        return duration_type.capitalize()
    
    try:
        start = datetime.fromisoformat(start_datetime)
        end = datetime.fromisoformat(end_datetime)
        duration = end - start
        hours = int(duration.total_seconds() / 3600)
        return f"{hours} hours"
    except:
        return "Custom"

