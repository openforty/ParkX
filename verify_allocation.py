import sys
import os

# Add files directory to path
sys.path.append(os.path.join(os.getcwd(), 'files'))

import database

def test_allocation():
    print("Testing Advanced Parking Allocation...")
    
    # 1. Initialize DB and add test data
    database.init_db(force=True)
    lot_id = database.create_parking_lot("Downtown Lot")
    
    # Add various spot types
    database.add_parking_spot({
        'lot_id': lot_id,
        'label': 'R1-LONG',
        'target_role': 'resident',
        'allocation_type': 'long_term'
    })
    database.add_parking_spot({
        'lot_id': lot_id,
        'label': 'G1-SHORT',
        'target_role': 'guest',
        'allocation_type': 'short_term'
    })
    database.add_parking_spot({
        'lot_id': lot_id,
        'label': 'A1-FLEX',
        'target_role': 'any',
        'allocation_type': 'flexible'
    })
    
    print("\nSpots created:")
    for spot in database.get_spots_by_lot(lot_id):
        print(f"  Spot {spot['label']}: Role={spot['target_role']}, Alloc={spot['allocation_type']}")
        
    # 2. Test Spot Finder
    print("\nTesting Spot Finder Logic:")
    
    # Case A: Resident looking for Long-term (should get a long-term spot)
    spot_a = database.find_available_spot(lot_id, 'resident', 'yearly')
    print(f"  Resident + Yearly -> Result: {spot_a}")
    
    # New Case B: Resident looking for Short-term (SHOULD STILL get a long-term spot if that's all there is)
    # This verifies the "no distinction" requirement
    spot_b = database.find_available_spot(lot_id, 'resident', 'hourly')
    print(f"  Resident + Hourly -> Result: {spot_b} (Should be R1-LONG or A1-FLEX)")
    
    # Case C: Guest looking for Short-term (Should get G1-SHORT)
    spot_c = database.find_available_spot(lot_id, 'guest', 'hourly')
    print(f"  Guest + Hourly -> Result: {spot_c}")
    
    # Case D: Guest looking for Long-term (Should NOT get G1-SHORT)
    spot_d = database.find_available_spot(lot_id, 'guest', 'weekly')
    print(f"  Guest + Weekly -> Result: {spot_d} (Should be A1-FLEX or None if only G1-SHORT exists)")
    
    if spot_a and spot_b and spot_c:
        print("\n✅ Verification Successful!")
    else:
        print("\n❌ Verification Failed!")

if __name__ == "__main__":
    test_allocation()
