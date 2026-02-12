import React, { useState } from 'react';
import { Calendar, Car, FileText, Bell, Upload } from 'lucide-react';

function RenewalForm({ generatedPass, setGeneratedPass, alerts, setAlerts, setCurrentPage }) {
  const [extension, setExtension] = React.useState({
    newEndDate: '',
    newEndTime: ''
  });
  const [loading, setLoading] = React.useState(false);
  const [extCost, setExtCost] = React.useState(null);

  const calculateExtension = async () => {
    if (!extension.newEndDate || !extension.newEndTime) return;

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/calculate-renewal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentEndDate: generatedPass.endDate,
          currentEndTime: generatedPass.endTime,
          newEndDate: extension.newEndDate,
          newEndTime: extension.newEndTime
        })
      });
      const data = await res.json();
      setExtCost(data.cost);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    calculateExtension();
  }, [extension.newEndDate, extension.newEndTime]);

  const handleRenew = async () => {
    if (extCost === null) {
      alert('Please select a valid extension period');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/renew-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passId: generatedPass.passId,
          newEndDate: extension.newEndDate,
          newEndTime: extension.newEndTime,
          additionalCost: extCost
        })
      });

      if (res.ok) {
        setGeneratedPass({
          ...generatedPass,
          endDate: extension.newEndDate,
          endTime: extension.newEndTime,
          cost: generatedPass.cost + extCost
        });

        const newAlert = {
          id: alerts.length + 1,
          severity: 'green',
          message: 'Parking pass renewed successfully!',
          time: 'Just now'
        };
        setAlerts([newAlert, ...alerts]);
        setCurrentPage('menu');
      } else {
        alert('Failed to renew pass on server');
      }
    } catch (e) {
      console.error(e);
      alert('Error connecting to renewal API');
    }
  };

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Extend Until Date
        </label>
        <input
          type="date"
          value={extension.newEndDate}
          onChange={(e) => setExtension({ ...extension, newEndDate: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
        />
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Extend Until Time
        </label>
        <select
          value={extension.newEndTime}
          onChange={(e) => setExtension({ ...extension, newEndTime: e.target.value })}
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

      {extCost !== null && (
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
                ${extCost}
              </p>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleRenew}
        disabled={loading}
        className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400"
      >
        {loading ? 'Calculating...' : 'Renew Parking Pass'}
      </button>
    </form>
  );
}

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
    durationType: 'hourly',
    durationQuantity: 1,
    licensePlate: '',
    carMake: '',
    carModel: '',
    carColor: ''
  });

  const [violation, setViolation] = useState({
    category: '',
    specificIssue: '',
    location: '',
    vehicleInfo: '',
    description: '',
    files: []
  });

  const ticketOptions = {
    'PARKING VIOLATION': [
      'Vehicle parked in my space',
      'Vehicle taking multiple spots',
      'Vehicle blocking entrance/exit'
    ],
    'VEHICLE AND INFO CHANGE': [
      'Update license plate',
      'New Vehicle',
      'Update Contact Information'
    ],
    'PAYMENT AND BILLING': [
      'Refund request',
      'Dispute amount owed',
      'Stripe payment failed',
      'Request invoice/receipt',
      'Cancel residential parking'
    ]
  };

  const carMakes = ['Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Lexus', 'Tesla', 'Jeep', 'Ram', 'GMC', 'Dodge', 'Other'];
  const carColors = ['White', 'Black', 'Silver', 'Gray', 'Red', 'Blue', 'Brown', 'Green', 'Beige', 'Orange', 'Yellow', 'Other'];

  // Recalculate cost when start date/time or duration type changes
  React.useEffect(() => {
    const isHourly = reservation.durationType === 'hourly';
    if (reservation.startDate && (isHourly ? reservation.startTime : true) && reservation.durationType) {
      calculateParkingCost();
    }
  }, [reservation.startDate, reservation.startTime, reservation.durationType, reservation.durationQuantity]);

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
          fetchUserPass(codeString);
          fetchUserAlerts(codeString);
          setTimeout(() => setIsLoggedIn(true), 300);
        } else if (codeString === '111111') {
          setUserRole('guest');
          fetchUserPass(codeString);
          fetchUserAlerts(codeString);
          setTimeout(() => setIsLoggedIn(true), 300);
        }
      }
    }
  };

  const [costLoading, setCostLoading] = useState(false);
  const [calculatedCost, setCalculatedCost] = useState(null);

  const fetchUserPass = async (code) => {
    try {
      const response = await fetch(`http://localhost:5000/api/user-pass/${code}`);
      if (response.ok) {
        const data = await response.json();
        setGeneratedPass(data);
      }
    } catch (error) {
      console.error('Error fetching user pass:', error);
    }
  };

  const fetchUserAlerts = async (code) => {
    try {
      const response = await fetch(`http://localhost:5000/api/alerts/${code}`);
      if (response.ok) {
        const data = await response.json();
        const formattedAlerts = data.map(alert => ({
          id: alert.id,
          severity: alert.severity,
          message: alert.message,
          subject: alert.subject,
          time: new Date(alert.created_at).toLocaleString()
        }));
        setAlerts(formattedAlerts);
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  const calculateParkingCost = async () => {
    const isHourly = reservation.durationType === 'hourly';
    if (!reservation.startDate || (isHourly && !reservation.startTime) || !reservation.durationType) {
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
          startTime: isHourly ? reservation.startTime : '00:00',
          durationType: reservation.durationType,
          durationQuantity: reservation.durationQuantity
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        return null;
      }

      const data = await response.json();
      setCalculatedCost(data.cost);
      // Update reservation with end date/time from API
      setReservation(prev => ({
        ...prev,
        endDate: data.endDate,
        endTime: data.endTime
      }));
      return data.cost;
    } catch (error) {
      console.error('Failed to calculate cost:', error);
      return null;
    } finally {
      setCostLoading(false);
    }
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
    if (reservation.durationType === 'hourly' && !reservation.startTime) {
      alert('Please select a start time');
      return;
    }
    if (!reservation.durationType) {
      alert('Please select a duration');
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
      durationQuantity: reservation.durationQuantity,
      loginCode: loginCode.join(''),
      issuedAt: new Date().toLocaleString()
    };

    try {
      // Save to SQL Database via API
      const response = await fetch('http://localhost:5000/api/save-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pass)
      });

      if (!response.ok) throw new Error('Failed to save to database');

      setGeneratedPass(pass);

      const newAlert = {
        id: alerts.length + 1,
        severity: 'green',
        message: `Parking pass ${pass.passId} confirmed for spot ${pass.spotNumber}`,
        time: 'Just now'
      };
      setAlerts([newAlert, ...alerts]);
      setCurrentPage('pass-view');
    } catch (error) {
      console.error('Error saving pass:', error);
      alert('Failed to save reservation to database, but pass is generated locally.');
      setGeneratedPass(pass);
      setCurrentPage('pass-view');
    }
  };

  const handleViolationSubmit = async () => {
    if (!violation.category) {
      alert('Please select a category');
      return;
    }
    if (!violation.specificIssue) {
      alert('Please select a specific issue');
      return;
    }
    if (violation.category === 'PARKING VIOLATION' && !violation.location) {
      alert('Please enter the location');
      return;
    }
    if (violation.category === 'PARKING VIOLATION' && !violation.vehicleInfo) {
      alert('Please enter vehicle information');
      return;
    }
    if (!violation.description) {
      alert('Please describe the violation');
      return;
    }

    try {
      // Save to SQL Database via API
      await fetch('http://localhost:5000/api/submit-violation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(violation)
      });

      const newAlert = {
        id: alerts.length + 1,
        severity: 'green',
        message: 'Violation report submitted successfully',
        time: 'Just now'
      };
      setAlerts([newAlert, ...alerts]);
      setCurrentPage('menu');
      setViolation({
        category: '',
        specificIssue: '',
        location: '',
        vehicleInfo: '',
        description: '',
        files: []
      });
    } catch (error) {
      console.error('Error submitting violation:', error);
      alert('Failed to submit violation to database.');
    }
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
          generatedPass ? (
            <div className="mt-8">
              <div className="bg-white rounded-xl shadow-lg overflow-hidden max-w-2xl mx-auto border-2 border-blue-100">
                <div className="bg-blue-600 text-white p-6 text-center">
                  <h2 className="text-2xl font-bold mb-1">Your Active Parking Pass</h2>
                  <p className="text-blue-100 italic">One spot per user policy enforced</p>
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
                  <div className="bg-gray-50 rounded-lg p-6 mb-8 text-center">
                    <p className="text-sm text-gray-600 mb-1">Vehicle: {generatedPass.licensePlate}</p>
                    <p className="text-sm text-gray-800">Until: {generatedPass.endDate} at {generatedPass.endTime}</p>
                  </div>
                  <button
                    onClick={() => setCurrentPage('menu')}
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                  >
                    Return to Menu
                  </button>
                </div>
              </div>
            </div>
          ) : (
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
                    {reservation.durationType === 'hourly' && (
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
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Duration Type</label>
                      <select
                        value={reservation.durationType}
                        onChange={(e) => setReservation({ ...reservation, durationType: e.target.value, durationQuantity: 1 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      >
                        <optgroup label="Short-term Allocation">
                          <option value="hourly">Hourly ($5)</option>
                          <option value="daily">Daily ($20)</option>
                          <option value="weekly">Weekly ($100)</option>
                        </optgroup>
                        <optgroup label="Long-term Allocation">
                          <option value="monthly">Monthly ($350)</option>
                          <option value="yearly">Yearly ($3,000)</option>
                        </optgroup>
                      </select>
                    </div>

                    {['hourly', 'daily', 'weekly', 'monthly'].includes(reservation.durationType) && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Number of {reservation.durationType === 'hourly' ? 'Hours' :
                            reservation.durationType === 'daily' ? 'Days' :
                              reservation.durationType === 'weekly' ? 'Weeks' : 'Months'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={reservation.durationQuantity}
                          onChange={(e) => setReservation({ ...reservation, durationQuantity: parseInt(e.target.value) || 1 })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {calculatedCost !== null && (
                  <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">Total Cost</h3>
                        <p className="text-sm text-gray-600 mt-1">$5/hour • $10/day • $60/week</p>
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
          )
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

            {generatedPass ? (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Current Pass</h3>
                  <div className="grid md:grid-cols-2 gap-2 text-sm">
                    <p><span className="font-medium">Spot:</span> {generatedPass.spotNumber}</p>
                    <p><span className="font-medium">Vehicle:</span> {generatedPass.licensePlate}</p>
                    <p><span className="font-medium">Pass ID:</span> {generatedPass.passId}</p>
                    <p><span className="font-medium">Expires:</span> {generatedPass.endDate} at {generatedPass.endTime}</p>
                  </div>
                </div>

                <RenewalForm
                  generatedPass={generatedPass}
                  setGeneratedPass={setGeneratedPass}
                  alerts={alerts}
                  setAlerts={setAlerts}
                  setCurrentPage={setCurrentPage}
                />
              </>
            ) : (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No active parking pass found</p>
                <button
                  onClick={async () => {
                    try {
                      // Try to fetch active passes from database
                      const res = await fetch('http://localhost:5000/api/active-passes');
                      const data = await res.json();
                      if (data && data.length > 0) {
                        setGeneratedPass(data[0]); // Use the most recent pass
                      } else {
                        setCurrentPage('reserve');
                      }
                    } catch (e) {
                      setCurrentPage('reserve');
                    }
                  }}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {generatedPass ? 'Renew Current Pass' : 'Reserve Parking'}
                </button>
              </div>
            )}
          </div>
        )}

        {currentPage === 'violation' && (
          <div className="bg-white rounded-xl shadow-lg p-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Submit Ticket</h2>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category *
                  </label>
                  <select
                    value={violation.category}
                    onChange={(e) => setViolation({ ...violation, category: e.target.value, specificIssue: '' })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  >
                    <option value="">Select category...</option>
                    {Object.keys(ticketOptions).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject *
                  </label>
                  <select
                    value={violation.specificIssue}
                    onChange={(e) => setViolation({ ...violation, specificIssue: e.target.value })}
                    disabled={!violation.category}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-600 focus:border-transparent disabled:bg-gray-50"
                  >
                    <option value="">Select subject...</option>
                    {violation.category && ticketOptions[violation.category].map(issue => (
                      <option key={issue} value={issue}>{issue}</option>
                    ))}
                  </select>
                </div>
              </div>

              {violation.category === 'PARKING VIOLATION' && (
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
              )}

              {violation.category === 'PARKING VIOLATION' && (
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
              )}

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
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Notifications</h2>
            <div className="space-y-4">
              {alerts.length > 0 ? (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-xl border-l-4 flex gap-4 ${alert.severity === 'red' ? 'bg-red-50 border-red-500' :
                        alert.severity === 'yellow' ? 'bg-yellow-50 border-yellow-500' :
                          'bg-green-50 border-green-500'
                      }`}
                  >
                    <div className="mt-1">
                      {alert.severity === 'red' ? (
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                      ) : (
                        <Bell className={`w-5 h-5 ${alert.severity === 'yellow' ? 'text-yellow-600' : 'text-green-600'}`} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-gray-900">{alert.subject}</span>
                        <span className="text-xs text-gray-500">• {alert.time}</span>
                      </div>
                      <p className="text-gray-700">{alert.message}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No new notifications</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
