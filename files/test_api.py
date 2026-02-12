import json
import requests
from datetime import datetime

API_URL = "http://localhost:5000/api"

def test_pricing():
    print("Testing Pricing API...")
    
    test_cases = [
        {"durationType": "hourly", "expectedRate": 5},
        {"durationType": "daily", "expectedRate": 20},
        {"durationType": "weekly", "expectedRate": 100},
        {"durationType": "monthly", "expectedRate": 350},
        {"durationType": "yearly", "expectedRate": 3000},
    ]
    
    start_date = datetime.now().strftime("%Y-%m-%d")
    start_time = "12:00"
    
    for case in test_cases:
        payload = {
            "startDate": start_date,
            "startTime": start_time,
            "durationType": case["durationType"]
        }
        
        try:
            response = requests.post(f"{API_URL}/calculate-cost", json=payload)
            if response.status_code == 200:
                data = response.json()
                cost = data.get("cost")
                status = "PASS" if cost == case["expectedRate"] else "FAIL"
                print(f"[{status}] Duration: {case['durationType']:7} | Expected: ${case['expectedRate']:4} | Got: ${cost:4}")
            else:
                print(f"[FAIL] Duration: {case['durationType']:7} | Status Code: {response.status_code} | Error: {response.text}")
        except Exception as e:
            print(f"[ERROR] Connection failed: {e}")

if __name__ == "__main__":
    # Note: API server must be running for this to work
    print("Pre-verification: Ensure api_server.py is running on localhost:5000")
    test_pricing()
