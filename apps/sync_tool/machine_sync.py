import sys
import time
import requests
import logging
from datetime import datetime
from argparse import ArgumentParser

# Requirement: pip install pyzk
# If pyzk is not found, we handle it gracefully to show instructions
try:
    from zk import ZK, const
except ImportError:
    print("Error: 'pyzk' library is missing.")
    print("Please run: pip install pyzk")
    sys.exit(1)

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("sync.log"),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

def sync_device(device_ip, device_port, backend_url, device_code):
    """
    Connects to ZK device, fetches attendance logs, and pushes to API.
    """
    logger.info(f"Connecting to device {device_ip}:{device_port}...")
    zk = ZK(device_ip, port=device_port, timeout=5)
    conn = None

    try:
        conn = zk.connect()
        logger.info("Connected successfully!")
        
        # Disable device to prevent new punches during sync (optional, recommended for high traffic)
        conn.disable_device()
        
        # Fetch attendance logs
        attendance = conn.get_attendance()
        logger.info(f"Fetched {len(attendance)} records from device.")
        
        if not attendance:
            logger.info("No records found.")
            return

        # Prepare payload
        payload = {"events": []}
        for punch in attendance:
            # punch.timestamp is a datetime object
            event = {
                "device_user_id": punch.user_id,
                "timestamp": punch.timestamp.isoformat(),
                "status": punch.status,
                "punch": punch.punch,
                "uid": punch.uid
            }
            payload["events"].append(event)
            
            # Batching could be added here if records > 1000

        # Push to API
        api_endpoint = f"{backend_url}/api/v1/attendance/devices/{device_code}/punches/bulk"
        logger.info(f"Pushing {len(payload['events'])} events to {api_endpoint}...")
        
        try:
            resp = requests.post(api_endpoint, json=payload, timeout=10)
            if resp.status_code == 200:
                logger.info("Sync successful: " + str(resp.json()))
                # Optional: Clear logs from device after successful sync
                # conn.clear_attendance() 
                # logger.info("Cleared device logs.")
            else:
                logger.error(f"API Error {resp.status_code}: {resp.text}")
        except Exception as e:
            logger.error(f"Network error pushing to API: {e}")

    except Exception as e:
        logger.error(f"Device connection error: {e}")
    finally:
        if conn:
            conn.enable_device()
            conn.disconnect()
            logger.info("Disconnected.")

if __name__ == "__main__":
    parser = ArgumentParser(description="HRMS Biometric Sync Utility")
    parser.add_argument("--ip", required=True, help="Device IP Address")
    parser.add_argument("--port", type=int, default=4370, help="Device Port (default 4370)")
    parser.add_argument("--backend", default="http://localhost:5000", help="Detailed Backend URL")
    parser.add_argument("--code", required=True, help="Device Code configured in HRMS")
    
    args = parser.parse_args()
    
    sync_device(args.ip, args.port, args.backend, args.code)
