import React, { useState } from 'react';
import { Calendar, Car, FileText, Bell, Upload } from 'lucide-react';

export default function ParkingApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginCode, setLoginCode] = useState(['', '', '', '', '', '']);
  const [currentPage, setCurrentPage] = useState('menu');
  const [userRole, setUserRole] = useState('resident');
  const [generatedPass, setGeneratedPass] = useState(null);

  const [alerts, setAlerts] = useState([
    { id: 1, severity: 'yellow', message: 'Your parking reservation expires in 1 hour', time: '10 minutes ago' },
    { id: 2, severity: 'green', message: 'Violation report #2847 has been received', time: '1 hour ago' },
    { id: 3, severity: 'red', message: 'Parking pass has expired - please renew immediately', time: '2 hours ago' }
  ]);

  const [reservation, setReservation] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    licensePlate: '',
    carMake: '',
    carModel: '',
    carColor: '',
    durationType: 'hourly'
  });

  const [violation, setViolation] = useState({
    location: '',
    vehicleInfo: '',
    description: '',
    files: []
  });

  const carMakes = ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Lexus', 'Tesla', 'Jeep', 'Ram', 'GMC', 'Dodge', 'Other'];
  const carColors = ['White', 'Black', 'Silver', 'Gray', 'Red', 'Blue', 'Brown', 'Green', 'Beige', 'Orange', 'Yellow', 'Other'];

  // Recalculate cost when dates or duration changes
  React.useEffect(() => {
    if (reservation.startDate && (reservation.durationType || (reservation.startTime && reservation.endDate && reservation.endTime))) {
      calculateParkingCost();
    }
  }, [reservation.startDate, reservation.startTime, reservation.endDate, reservation.endTime, reservation.durationType]);

  const handleCodeInput = (index, value) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newCode = [...loginCode];
      newCode[index] = value;
      setLoginCode(newCode);

      if (value && index < 5) {
        document.getElementById(`code-${index + 1}`)?.focus();
      }

      if (newCode.every(digit => digit !== '')) {
        const codeString = newCode.join('');
        if (codeString === '123456') {
          setUserRole('resident');
          setTimeout(() => setIsLoggedIn(true), 300);
        } else if (codeString === '111111') {
          setUserRole('guest');
          setTimeout(() => setIsLoggedIn(true), 300);
        }
      }
    }
  };

  const [costLoading, setCostLoading] = useState(false);
  const [calculatedCost, setCalculatedCost] = useState(null);

  const calculateParkingCost = async () => {
    if (!reservation.startDate || !reservation.startTime || !reservation.endDate || !reservation.endTime) {
      return null;
    }

    try {
      setCostLoading(true);

      const response = await fetch('http://localhost:5000/api/calculate-cost', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate: reservation.startDate,
          startTime: reservation.startTime,
          endDate: reservation.endDate,
          endTime: reservation.endTime,
          durationType: reservation.durationType
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        return null;
      }

      const data = await response.json();
      setCalculatedCost(data.cost);
      return data.cost;
    } catch (error) {
      console.error('Failed to calculate cost:', error);
      // Fallback to local calculation if API is unavailable
      return calculateParkingCostLocal();
    } finally {
      setCostLoading(false);
    }
  };

  // Fallback local calculation if API is down
  const calculateParkingCostLocal = () => {
    if (!reservation.startDate || !reservation.startTime || !reservation.endDate || !reservation.endTime) {
      return null;
    }

    const start = new Date(`${reservation.startDate}T${reservation.startTime}`);
    const end = new Date(`${reservation.endDate}T${reservation.endTime}`);

    if (end <= start) return null;

    const diffMs = end - start;
    const diffHours = diffMs / (1000 * 60 * 60);
    const diffDays = diffHours / 24;

    if (diffHours <= 1) return 5;
    if (diffHours <= 24) return Math.ceil(diffHours) * 5;
    if (diffDays <= 7) return diffDays >= 6 ? 60 : Math.ceil(diffDays) * 10;

    const weeks = Math.floor(diffDays / 7);
    const remainingDays = Math.ceil(diffDays % 7);
    return (weeks * 60) + (remainingDays * 10);
  };

  const handleReservationSubmit = async () => {
    // Manual validation
    if (!reservation.licensePlate) {
      alert('Please enter a license plate');
      return;
    }
    if (!reservation.carMake) {
      alert('Please select a car make');
      return;
    }
    if (!reservation.carModel) {
      alert('Please enter a car model');
      return;
    }
    if (!reservation.carColor) {
      alert('Please select a car color');
      return;
    }
    if (!reservation.startDate) {
      alert('Please select a start date');
      return;
    }
    if (!reservation.startTime) {
      alert('Please select a start time');
      return;
    }
    if (!reservation.endDate) {
      alert('Please select an end date');
      return;
    }
    if (!reservation.endTime) {
      alert('Please select an end time');
      return;
    }

    const cost = await calculateParkingCost();

    if (cost === null) {
      alert('Please ensure end date/time is after start date/time');
      return;
    }

    const pass = {
      passId: 'PASS-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      spotNumber: 'A-' + Math.floor(Math.random() * 50 + 1),
      ...reservation,
      cost,
      userRole,
      issuedAt: new Date().toLocaleString()
    };

    setGeneratedPass(pass);

    const newAlert = {
      id: alerts.length + 1,
      severity: 'green',
      message: `Parking pass ${pass.passId} confirmed for spot ${pass.spotNumber}`,
      time: 'Just now'
    };
    setAlerts([newAlert, ...alerts]);

    setCurrentPage('pass-view');
  };

  const handleViolationSubmit = () => {
    if (!violation.location) {
      alert('Please enter the location');
      return;
    }
    if (!violation.vehicleInfo) {
      alert('Please enter vehicle information');
      return;
    }
    if (!violation.description) {
      alert('Please describe the violation');
      return;
    }

    const newAlert = {
      id: alerts.length + 1,
      severity: 'green',
      message: 'Violation report submitted successfully',
      time: 'Just now'
    };
    setAlerts([newAlert, ...alerts]);
    setCurrentPage('menu');
    setViolation({
      location: '',
      vehicleInfo: '',
      description: '',
      files: []
    });
  };

  const handleFileChange = (e) => {
    setViolation({
      ...violation,
      files: Array.from(e.target.files)
    });
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
              <Car className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">ParkX Management</h1>
            <p className="text-gray-600 mt-2">Enter your 6-digit access code</p>
          </div>

          <div className="flex gap-2 justify-center mb-6">
            {loginCode.map((digit, index) => (
              <input
                key={index}
                id={`code-${index}`}
                type="text"
                maxLength="1"
                value={digit}
                onChange={(e) => handleCodeInput(index, e.target.value)}
                className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-blue-600 focus:outline-none"
              />
            ))}
          </div>

          <p className="text-sm text-gray-500 text-center">
            Demo: 1-2-3-4-5-6 (Resident) | 1-1-1-1-1-1 (Guest)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-600 text-white p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Car className="w-6 h-6" />
            <h1 className="text-xl font-bold">ParkX Management</h1>
          </div>
          <button
            onClick={() => setCurrentPage('menu')}
            className="text-sm bg-blue-700 px-4 py-2 rounded-lg hover:bg-blue-800"
          >
            Menu
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4">
        {currentPage === 'menu' && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-8">
            <button
              onClick={() => setCurrentPage('reserve')}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-600"
            >
              <Calendar className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-800">Reserve Parking</h2>
              <p className="text-gray-600 mt-2">Book your parking spot</p>
            </button>

            <button
              onClick={() => setCurrentPage('renew')}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-600"
            >
              <Calendar className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-800">Renew Parking</h2>
              <p className="text-gray-600 mt-2">Extend your current pass</p>
            </button>

            <button
              onClick={() => setCurrentPage('violation')}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-600"
            >
              <FileText className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-800">Submit Ticket</h2>
              <p className="text-gray-600 mt-2">Send ticket to admin</p>
            </button>

            <button
              onClick={() => setCurrentPage('alerts')}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-600"
            >
              <Bell className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-800">Alerts</h2>
              <p className="text-gray-600 mt-2">View notifications</p>
            </button>
          </div>
        )}

        {currentPage === 'reserve' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Reserve Parking</h2>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="mb-6 pb-6 border-b">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Vehicle Information</h3>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">License Plate *</label>
                    <input
                      type="text"
                      placeholder="ABC-1234"
                      value={reservation.licensePlate}
                      onChange={(e) => setReservation({ ...reservation, licensePlate: e.target.value.toUpperCase() })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Car Make *</label>
                    <select
                      value={reservation.carMake}
                      onChange={(e) => setReservation({ ...reservation, carMake: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    >
                      <option value="">Select make...</option>
                      {carMakes.map((make) => <option key={make} value={make}>{make}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Car Model *</label>
                    <input
                      type="text"
                      placeholder="Camry, Civic, Model 3"
                      value={reservation.carModel}
                      onChange={(e) => setReservation({ ...reservation, carModel: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Car Color *</label>
                    <select
                      value={reservation.carColor}
                      onChange={(e) => setReservation({ ...reservation, carColor: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    >
                      <option value="">Select color...</option>
                      {carColors.map((color) => <option key={color} value={color}>{color}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mb-6 pb-6 border-b">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Reservation Period</h3>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={reservation.startDate}
                      onChange={(e) => setReservation({ ...reservation, startDate: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Duration Type *</label>
                    <select
                      value={reservation.durationType}
                      onChange={(e) => setReservation({ ...reservation, durationType: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    >
                      <optgroup label="Short-term Allocation">
                        <option value="hourly">Hourly ($5/hr)</option>
                        <option value="daily">Daily ($20/day)</option>
                      </optgroup>
                      <optgroup label="Long-term Allocation">
                        <option value="weekly">Weekly ($100/wk)</option>
                        <option value="monthly">Monthly ($350/mo)</option>
                        <option value="yearly">Yearly ($3000/yr)</option>
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Time</label>
                    <select
                      value={reservation.startTime}
                      onChange={(e) => setReservation({ ...reservation, startTime: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    >
                      <option value="">Select hour...</option>
                      <option value="00:00">12:00 AM</option>
                      <option value="01:00">1:00 AM</option>
                      <option value="02:00">2:00 AM</option>
                      <option value="03:00">3:00 AM</option>
                      <option value="04:00">4:00 AM</option>
                      <option value="05:00">5:00 AM</option>
                      <option value="06:00">6:00 AM</option>
                      <option value="07:00">7:00 AM</option>
                      <option value="08:00">8:00 AM</option>
                      <option value="09:00">9:00 AM</option>
                      <option value="10:00">10:00 AM</option>
                      <option value="11:00">11:00 AM</option>
                      <option value="12:00">12:00 PM</option>
                      <option value="13:00">1:00 PM</option>
                      <option value="14:00">2:00 PM</option>
                      <option value="15:00">3:00 PM</option>
                      <option value="16:00">4:00 PM</option>
                      <option value="17:00">5:00 PM</option>
                      <option value="18:00">6:00 PM</option>
                      <option value="19:00">7:00 PM</option>
                      <option value="20:00">8:00 PM</option>
                      <option value="21:00">9:00 PM</option>
                      <option value="22:00">10:00 PM</option>
                      <option value="23:00">11:00 PM</option>
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                    <input
                      type="date"
                      value={reservation.endDate}
                      onChange={(e) => setReservation({ ...reservation, endDate: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Time</label>
                    <select
                      value={reservation.endTime}
                      onChange={(e) => setReservation({ ...reservation, endTime: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    >
                      <option value="">Select hour...</option>
                      <option value="00:00">12:00 AM</option>
                      <option value="01:00">1:00 AM</option>
                      <option value="02:00">2:00 AM</option>
                      <option value="03:00">3:00 AM</option>
                      <option value="04:00">4:00 AM</option>
                      <option value="05:00">5:00 AM</option>
                      <option value="06:00">6:00 AM</option>
                      <option value="07:00">7:00 AM</option>
                      <option value="08:00">8:00 AM</option>
                      <option value="09:00">9:00 AM</option>
                      <option value="10:00">10:00 AM</option>
                      <option value="11:00">11:00 AM</option>
                      <option value="12:00">12:00 PM</option>
                      <option value="13:00">1:00 PM</option>
                      <option value="14:00">2:00 PM</option>
                      <option value="15:00">3:00 PM</option>
                      <option value="16:00">4:00 PM</option>
                      <option value="17:00">5:00 PM</option>
                      <option value="18:00">6:00 PM</option>
                      <option value="19:00">7:00 PM</option>
                      <option value="20:00">8:00 PM</option>
                      <option value="21:00">9:00 PM</option>
                      <option value="22:00">10:00 PM</option>
                      <option value="23:00">11:00 PM</option>
                    </select>
                  </div>
                </div>
              </div>

              {calculatedCost !== null && (
                <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">Reservation Details</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Allocation: {userRole === 'resident' ? 'Resident Allocation' : (['hourly', 'daily'].includes(reservation.durationType) ? 'Short-term' : 'Long-term')}
                      </p>
                    </div>
                    <div className="text-right">
                      {costLoading ? (
                        <p className="text-xl text-gray-400">Calculating...</p>
                      ) : (
                        <p className="text-3xl font-bold text-blue-600">${calculatedCost}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleReservationSubmit}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Reserve Parking
              </button>
            </form>
          </div>
        )}

        {currentPage === 'pass-view' && generatedPass && (
          <div className="mt-8">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-2xl mx-auto">
              <div className="bg-gradient-to-r from-green-600 to-green-800 text-white p-8 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full mb-4">
                  <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold mb-2">Parking Pass Approved!</h2>
                <p className="text-green-100 text-lg">Your reservation has been confirmed</p>
              </div>

              <div className="p-8">
                <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 mb-6 text-center">
                  <p className="text-sm text-gray-600 mb-2">Assigned Parking Spot</p>
                  <p className="text-5xl font-bold text-blue-600 mb-4">{generatedPass.spotNumber}</p>
                  <div className="bg-white rounded-lg p-4 inline-block">
                    <p className="text-xs text-gray-500 mb-1">Pass ID</p>
                    <p className="text-lg font-mono font-bold text-gray-800">{generatedPass.passId}</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Vehicle</p>
                      <p className="font-semibold text-gray-800">{generatedPass.licensePlate}</p>
                      <p className="text-sm text-gray-600">{generatedPass.carMake} {generatedPass.carModel}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Cost</p>
                      <p className="text-2xl font-bold text-green-600">${generatedPass.cost}</p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200 text-center">
                    <p className="text-sm text-gray-600">
                      <strong>From:</strong> {generatedPass.startDate} at {generatedPass.startTime}
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>Until:</strong> {generatedPass.endDate} at {generatedPass.endTime}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setReservation({
                      startDate: '',
                      startTime: '',
                      endDate: '',
                      endTime: '',
                      licensePlate: '',
                      carMake: '',
                      carModel: '',
                      carColor: ''
                    });
                    setCurrentPage('menu');
                  }}
                  className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors"
                >
                  Return to Main Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {currentPage === 'renew' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Renew Parking Pass</h2>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Current Pass</h3>
              <div className="grid md:grid-cols-2 gap-2 text-sm">
                <p><span className="font-medium">Spot:</span> A-12</p>
                <p><span className="font-medium">Vehicle:</span> ABC-1234</p>
                <p><span className="font-medium">Expires:</span> Feb 5, 2026 at 5:00 PM</p>
                <p><span className="font-medium">Time Remaining:</span> 2 days, 3 hours</p>
              </div>
            </div>

            <form onSubmit={(e) => e.preventDefault()}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Extend Until Date
                </label>
                <input
                  type="date"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Extend Until Time
                </label>
                <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent">
                  <option value="">Select hour...</option>
                  <option value="00:00">12:00 AM</option>
                  <option value="01:00">1:00 AM</option>
                  <option value="02:00">2:00 AM</option>
                  <option value="03:00">3:00 AM</option>
                  <option value="04:00">4:00 AM</option>
                  <option value="05:00">5:00 AM</option>
                  <option value="06:00">6:00 AM</option>
                  <option value="07:00">7:00 AM</option>
                  <option value="08:00">8:00 AM</option>
                  <option value="09:00">9:00 AM</option>
                  <option value="10:00">10:00 AM</option>
                  <option value="11:00">11:00 AM</option>
                  <option value="12:00">12:00 PM</option>
                  <option value="13:00">1:00 PM</option>
                  <option value="14:00">2:00 PM</option>
                  <option value="15:00">3:00 PM</option>
                  <option value="16:00">4:00 PM</option>
                  <option value="17:00">5:00 PM</option>
                  <option value="18:00">6:00 PM</option>
                  <option value="19:00">7:00 PM</option>
                  <option value="20:00">8:00 PM</option>
                  <option value="21:00">9:00 PM</option>
                  <option value="22:00">10:00 PM</option>
                  <option value="23:00">11:00 PM</option>
                </select>
              </div>

              <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">Extension Cost</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Only paying for additional time
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-green-600">
                      $40
                    </p>
                    <p className="text-xs text-gray-500">4 additional days</p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const newAlert = {
                    id: alerts.length + 1,
                    severity: 'green',
                    message: 'Parking pass renewed successfully!',
                    time: 'Just now'
                  };
                  setAlerts([newAlert, ...alerts]);
                  setCurrentPage('menu');
                }}
                className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                Renew Parking Pass
              </button>
            </form>
          </div>
        )}

        {currentPage === 'violation' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Submit Ticket</h2>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Lot B, Space 42"
                  value={violation.location}
                  onChange={(e) => setViolation({ ...violation, location: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Information *
                </label>
                <input
                  type="text"
                  placeholder="License plate, make, model, color"
                  value={violation.vehicleInfo}
                  onChange={(e) => setViolation({ ...violation, vehicleInfo: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  rows="4"
                  placeholder="Describe the violation..."
                  value={violation.description}
                  onChange={(e) => setViolation({ ...violation, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attach Photos/Files
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-600 transition-colors">
                  <input
                    type="file"
                    multiple
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">Click to upload or drag and drop</p>
                    <p className="text-sm text-gray-500 mt-1">Images or PDF files</p>
                  </label>
                  {violation.files.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700">
                        {violation.files.length} file(s) selected
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleViolationSubmit}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Submit Ticket
              </button>
            </form>
          </div>
        )}

        {currentPage === 'alerts' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Alerts</h2>
            <div className="text-center py-12">
              <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No alerts at this time</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
