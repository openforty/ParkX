# ParkX API Setup Instructions

## Python Backend Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the API Server

```bash
python api_server.py
```

The API will start on `http://localhost:5000`

### 3. Test the API

#### Health Check
```bash
curl http://localhost:5000/api/health
```

#### Calculate Cost
```bash
curl -X POST http://localhost:5000/api/calculate-cost \
  -H "Content-Type: application/json" \
  -d '{
    "startDate": "2026-02-03",
    "startTime": "09:00",
    "endDate": "2026-02-05",
    "endTime": "17:00"
  }'
```

Expected response:
```json
{
  "cost": 50,
  "duration": "2 days and 8 hours",
  "breakdown": {
    "hours": 56,
    "days": 2.33,
    "rateType": "daily"
  }
}
```

## API Endpoints

### POST /api/calculate-cost
Calculate parking cost based on start and end datetime.

**Request Body:**
```json
{
  "startDate": "2026-02-03",
  "startTime": "09:00",
  "endDate": "2026-02-05",
  "endTime": "17:00"
}
```

**Response:**
```json
{
  "cost": 50,
  "duration": "2 days and 8 hours",
  "breakdown": {
    "hours": 56,
    "days": 2.33,
    "rateType": "daily"
  }
}
```

### POST /api/calculate-renewal
Calculate renewal/extension cost for existing pass.

**Request Body:**
```json
{
  "currentEndDate": "2026-02-05",
  "currentEndTime": "17:00",
  "newEndDate": "2026-02-07",
  "newEndTime": "17:00"
}
```

**Response:**
```json
{
  "cost": 20,
  "additionalDuration": "2 days"
}
```

### GET /api/pricing-info
Get information about pricing structure.

**Response:**
```json
{
  "rates": {
    "hourly": {
      "amount": 5,
      "unit": "hour",
      "description": "Up to 24 hours"
    },
    "daily": {
      "amount": 10,
      "unit": "day",
      "description": "1-7 days"
    },
    "weekly": {
      "amount": 60,
      "unit": "week",
      "description": "6+ days automatically uses weekly rate"
    }
  }
}
```

### GET /api/health
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "ParkX Pricing API",
  "version": "1.0.0"
}
```

## Pricing Logic

### Rate Structure
- **Hourly**: $5/hour (up to 24 hours)
- **Daily**: $10/day (1-7 days)
- **Weekly**: $60/week (automatically applied when ≥6 days)
- **Extended**: Full weeks ($60) + remaining days ($10)

### Examples
| Duration | Calculation | Cost |
|----------|-------------|------|
| 1 hour | 1 × $5 | $5 |
| 5 hours | 5 × $5 | $25 |
| 2 days | 2 × $10 | $20 |
| 6 days | Weekly rate | $60 |
| 1 week | 1 × $60 | $60 |
| 10 days | (1 week × $60) + (3 days × $10) | $90 |
| 2 weeks | 2 × $60 | $120 |

## File Structure

```
parkx-api/
├── parking_calculator.py  # Core pricing logic
├── api_server.py          # Flask API server
├── requirements.txt       # Python dependencies
└── README_API.md          # This file
```

## Integration with React App

The React app needs to be updated to call the API instead of calculating costs locally. See the updated React component with API integration.

## Production Deployment

For production, consider:
1. Using a production WSGI server (gunicorn, uWSGI)
2. Setting up proper environment variables
3. Implementing rate limiting
4. Adding authentication/API keys
5. Using HTTPS
6. Deploying to a cloud service (AWS, Heroku, Google Cloud, etc.)
