from flask import Flask, request, jsonify
from flask_cors import CORS
import parking_calculator
from datetime import datetime
import database
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
import os
from dotenv import load_dotenv

load_dotenv()

def send_email_gcp(subject, body, recipient_email, is_html=False):
    """Send an email using SendGrid (GCP recommended equivalent)."""
    api_key = os.getenv('SENDGRID_API_KEY')
    if not api_key:
        print(f"MOCK EMAIL to {recipient_email}: [{subject}] {'(HTML)' if is_html else '(TEXT)'}\n{body}")
        return True
    
    message = Mail(
        from_email=os.getenv('SENDGRID_SENDER_EMAIL'),
        to_emails=recipient_email,
        subject=subject,
        html_content=body if is_html else None,
        plain_text_content=body if not is_html else None
    )
    
    try:
        sg = SendGridAPIClient(api_key)
        response = sg.send(message)
        return True
    except Exception as e:
        print(f"Error sending email via SendGrid: {e}")
        return False

def get_html_template(title, message, details=None):
    """Generates a premium-looking HTML email template for ParkX."""
    details_html = ""
    if details:
        details_html = '<div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin-top: 20px;">'
        for key, value in details.items():
            details_html += f'<p style="margin: 5px 0; color: #4b5563;"><strong>{key}:</strong> {value}</p>'
        details_html += '</div>'

    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; }}
            .container {{ max-width: 600px; margin: 40px auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }}
            .header {{ background-color: #2563eb; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }}
            .content {{ padding: 30px; }}
            .footer {{ text-align: center; padding: 20px; font-size: 0.875rem; color: #6b7280; border-top: 1px solid #e5e7eb; }}
            .btn {{ display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1 style="margin: 0;">ParkX Management</h1>
            </div>
            <div class="content">
                <h2 style="color: #111827;">{title}</h2>
                <p>{message}</p>
                {details_html}
                <a href="#" class="btn">View My Dashboard</a>
            </div>
            <div class="footer">
                &copy; 2026 ParkX Parking Systems. All rights reserved.<br>
                This is an automated notification. Please do not reply to this email.
            </div>
        </div>
    </body>
    </html>
    """


app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Initialize database on startup
database.init_db()


@app.route('/api/save-pass', methods=['POST'])
def api_save_pass():
    """Save a new parking pass to the database."""
    try:
        data = request.get_json()
        
        # Automatically find an available spot if not provided
        if not data.get('spot_number'):
            # In a real app, lot_id would come from user session/data
            lot_id = data.get('lot_id', 1) 
            spot_label = database.find_available_spot(
                lot_id, 
                data.get('userRole', 'guest'), 
                data.get('durationType', 'hourly')
            )
            if not spot_label:
                return jsonify({'error': 'No available spots for this type'}), 400
            data['spot_number'] = spot_label
            
        pass_id = database.create_pass(data)
        
        # Send confirmation email if user email is found
        user = database.get_user_by_login_code(data.get('loginCode'))
        if user and user.get('email'):
            subject = "Your ParkX Reservation Confirmation"
            message = f"Hello {user['first_name']}, your parking reservation has been confirmed."
            details = {
                "Pass ID": data['pass_id'],
                "Spot": data['spot_number'],
                "Vehicle": f"{data['licensePlate']} ({data['carMake']} {data['carModel']})",
                "Until": f"{data['endDate']} at {data['endTime']}"
            }
            html_body = get_html_template("Reservation Confirmed!", message, details)
            send_email_gcp(subject, html_body, user['email'], is_html=True)

        return jsonify({
            'status': 'success', 
            'passId': pass_id,
            'assignedSpot': data['spot_number']
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/active-passes', methods=['GET'])
def api_active_passes():
    """Get all active parking passes."""
    try:
        passes = database.get_active_passes()
        return jsonify(passes), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/user-pass/<login_code>', methods=['GET'])
def api_user_pass(login_code):
    """Get the active pass for a specific user."""
    try:
        pass_data = database.get_active_pass_by_login(login_code)
        if pass_data:
            return jsonify({
                'passId': pass_data['pass_id'],
                'spotNumber': pass_data['spot_number'],
                'licensePlate': pass_data['license_plate'],
                'carMake': pass_data['car_make'],
                'carModel': pass_data['car_model'],
                'carColor': pass_data['car_color'],
                'startDate': pass_data['start_date'],
                'startTime': pass_data['start_time'],
                'endDate': pass_data['end_date'],
                'endTime': pass_data['end_time'],
                'durationType': pass_data['duration_type'],
                'cost': pass_data['cost'],
                'userRole': pass_data['user_role']
            }), 200
        return jsonify({'message': 'No pass found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/renew-pass', methods=['POST'])
def api_renew_pass():
    """Update an existing pass with an extension."""
    try:
        data = request.get_json()
        success = database.update_pass_extension(
            data['passId'], 
            data['newEndDate'], 
            data['newEndTime'], 
            data['additionalCost']
        )
        if success:
            # Send renewal confirmation email
            row = database.get_active_pass_by_login(data.get('passId')) # This is actually pass_id in the DB
            # Get user from pass_id
            conn = database.get_db_connection()
            pass_info = conn.execute('SELECT login_code FROM parking_passes WHERE pass_id = ?', (data['passId'],)).fetchone()
            conn.close()
            
            if pass_info:
                user = database.get_user_by_login_code(pass_info['login_code'])
                if user and user.get('email'):
                    subject = "Your ParkX Pass has been Renewed"
                    message = "Your parking pass expiration has been successfully extended."
                    details = {
                        "Pass ID": data['pass_id'],
                        "New Expiry": f"{data['newEndDate']} at {data['newEndTime']}",
                        "Additional Cost": f"${data['additionalCost']}"
                    }
                    html_body = get_html_template("Pass Renewed!", message, details)
                    send_email_gcp(subject, html_body, user['email'], is_html=True)

            return jsonify({'status': 'success'}), 200
        return jsonify({'error': 'Pass not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/submit-violation', methods=['POST'])
def api_submit_violation():
    """Save a violation report to the database."""
    try:
        data = request.get_json()
        database.create_violation(data)
        
        # Notify Admin via SES with HTML template
        subject = f"ParkX: New Violation - {data['category']}"
        message = f"A new violation report has been submitted regarding a {data['category']} issue."
        details = {
            "Category": data['category'],
            "Subject": data['specificIssue'],
            "Location": data.get('location', 'N/A'),
            "Vehicle Info": data.get('vehicleInfo', 'N/A'),
            "Description": data.get('description', 'N/A')
        }
        html_body = get_html_template("New Violation Report", message, details)
        send_email_gcp(subject, html_body, os.getenv('SES_ADMIN_EMAIL'), is_html=True)
        
        return jsonify({'status': 'success'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/calculate-cost', methods=['POST'])
def api_calculate_cost():
    """
    Calculate parking cost based on start datetime and duration type.
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['startDate', 'startTime', 'durationType']
        if not all(field in data for field in required_fields):
            return jsonify({
                'error': 'Missing required fields',
                'required': required_fields
            }), 400
        
        # Construct ISO datetime strings
        start_datetime = f"{data['startDate']}T{data['startTime']}"
        duration_type = data['durationType']
        duration_quantity = data.get('durationQuantity', 1)
        
        # Calculate end datetime
        end_datetime = parking_calculator.get_duration_end_datetime(start_datetime, duration_type, duration_quantity)
        if not end_datetime:
             return jsonify({'error': 'Invalid duration type'}), 400

        # Calculate cost
        cost = parking_calculator.calculate_parking_cost(start_datetime, end_datetime, duration_type, duration_quantity)
        
        # Get duration formatting
        duration_label = parking_calculator.format_duration(start_datetime, end_datetime, duration_type)
        
        # Split end_datetime for response
        end_dt_obj = datetime.fromisoformat(end_datetime)
        
        return jsonify({
            'cost': cost,
            'duration': duration_label,
            'endDate': end_dt_obj.strftime('%Y-%m-%d'),
            'endTime': end_dt_obj.strftime('%H:%M'),
            'breakdown': {
                'rateType': duration_type
            }
        }), 200
    
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500



@app.route('/api/calculate-renewal', methods=['POST'])
def api_calculate_renewal():
    """
    Calculate renewal/extension cost for existing pass.
    
    Request body:
    {
        "currentEndDate": "2026-02-05",
        "currentEndTime": "17:00",
        "newEndDate": "2026-02-07",
        "newEndTime": "17:00"
    }
    
    Response:
    {
        "cost": 20,
        "additionalDuration": "2 days"
    }
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['currentEndDate', 'currentEndTime', 'newEndDate', 'newEndTime']
        if not all(field in data for field in required_fields):
            return jsonify({
                'error': 'Missing required fields',
                'required': required_fields
            }), 400
        
        # Construct ISO datetime strings
        current_end_datetime = f"{data['currentEndDate']}T{data['currentEndTime']}"
        new_end_datetime = f"{data['newEndDate']}T{data['newEndTime']}"
        
        # Calculate renewal cost
        cost = parking_calculator.calculate_renewal_cost(current_end_datetime, new_end_datetime)
        
        if cost is None:
            return jsonify({
                'error': 'Invalid dates - new end time must be after current end time'
            }), 400
        
        # Get duration of extension
        additional_duration = parking_calculator.format_duration(current_end_datetime, new_end_datetime)
        
        return jsonify({
            'cost': cost,
            'additionalDuration': additional_duration
        }), 200
    
    except Exception as e:
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    """
    Health check endpoint to verify API is running.
    """
    return jsonify({
        'status': 'healthy',
        'service': 'ParkX Pricing API',
        'version': '1.0.0'
    }), 200


@app.route('/api/pricing-info', methods=['GET'])
def pricing_info():
    """
    Get information about pricing structure.
    """
    return jsonify({
        'rates': {
            'hourly': 5,
            'daily': 20,
            'weekly': 100,
            'monthly': 350,
            'yearly': 3000
        },
        'notes': [
            'Fixed duration pricing applies to all reservations.',
            'Hourly rate is capped at 1 hour.'
        ]
    }), 200



@app.route('/api/alerts/<login_code>', methods=['GET'])
def api_get_alerts(login_code):
    """Fetch alerts for a user."""
    alerts = database.get_alerts_by_user(login_code)
    return jsonify(alerts), 200

@app.route('/api/admin/send-alert', methods=['POST'])
def api_send_alert():
    """Admin sends an alert to a user (email + in-app)."""
    try:
        data = request.get_json()
        # Expecting: loginCode, subject, message
        
        # Security Improvement: Fetch user email from DB instead of trusting frontend
        user = database.get_user_by_login_code(data['loginCode'])
        if not user or not user.get('email'):
            return jsonify({'error': 'User not found or email address missing'}), 404
            
        # Determine severity from subject if not explicitly provided
        subject_text = data.get('subject', '').upper()
        severity = 'green'
        if 'URGENT' in subject_text:
            severity = 'red'
        elif 'NOTICE' in subject_text:
            severity = 'yellow'
        
        # Save to DB
        database.create_alert({
            'loginCode': data['loginCode'],
            'severity': severity,
            'subject': data['subject'],
            'message': data['message']
        })
        
        # Send Email via SES with premium template
        email_subject = f"ParkX Alert: {data['subject']}"
        html_body = get_html_template("Important Alert", data['message'], {"Category": severity.upper(), "Subject": data['subject']})
        send_email_gcp(email_subject, html_body, user['email'], is_html=True)
        
        return jsonify({'status': 'success'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("=" * 60)
    print("ParkX Pricing API Server")
    print("=" * 60)
    print("\nEndpoints:")
    print("  POST   /api/calculate-cost     - Calculate parking cost")
    print("  POST   /api/calculate-renewal  - Calculate renewal cost")
    print("  GET    /api/pricing-info       - Get pricing structure")
    print("  GET    /api/health             - Health check")
    print("\nStarting server on http://localhost:5000")
    print("=" * 60)
    
    app.run(debug=True, host='0.0.0.0', port=5000)
