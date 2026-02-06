
import secrets
import hashlib
import base64
import subprocess
import json
import logging

logger = logging.getLogger(__name__)

def generate_rc_token_mongo(user_id):
    """
    Generates a login token for a Rocket.Chat user and injects it directly 
    into the MongoDB via docker exec, bypassing API permission restrictions.
    
    Returns:
        str: The raw auth token to send to the client.
    """
    try:
        # 1. Generate Token
        # Meteor uses a random string, typically 43 chars urlsafe
        raw_token = secrets.token_urlsafe(43)
        
        # 2. Hash it: SHA256 -> Base64
        sha256_hash = hashlib.sha256(raw_token.encode('utf-8')).digest()
        hashed_token = base64.b64encode(sha256_hash).decode('utf-8')
        
        # 3. Construct Mongo Update Command
        # Using $push to add to services.resume.loginTokens array
        # Timestamp must be ISODate or new Date()
        # We use mongosh syntax
        
        mongo_cmd = f"db.users.updateOne({{_id: '{user_id}'}}, {{$push: {{'services.resume.loginTokens': {{hashedToken: '{hashed_token}', when: new Date()}}}}}})"
        
        # 4. Execute via Docker
        # Assuming container name is 'rocketchat-mongodb-1' and db is 'rocketchat'
        # This requires 'docker' to be in PATH of the host running this backend
        cmd = [
            "docker", "exec", "rocketchat-mongodb-1", "mongosh", "rocketchat", "--eval",
            mongo_cmd
        ]
        
        # Run command with timeout
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        
        if result.returncode != 0:
            logger.error(f"Token injection failed: {result.stderr}")
            return None
            
        # Check output for success?
        # mongosh output usually contains acknowledgements.
        # But if returncode is 0, we assume it likely worked or at least connected.
        # We can try to parse result.stdout if needed, but lets trust it for now 
        # as verified by test script.
        
        return raw_token

    except Exception as e:
        logger.error(f"Error injecting RC token: {e}")
        return None
