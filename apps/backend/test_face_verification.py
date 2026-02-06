"""
Test script to verify face verification is working correctly.
Run from backend directory: python test_face_verification.py
"""
import os
import sys

# Add the app to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from hrms_api import create_app
from hrms_api.models.face_profile import EmployeeFaceProfile
from hrms_api.services.face_engine import FaceEngine

app = create_app()

def test_face_verification():
    with app.app_context():
        # Get a sample face profile
        profile = EmployeeFaceProfile.query.filter_by(is_active=True).first()
        
        if not profile:
            print("❌ No face profiles found in database!")
            return
            
        print(f"✅ Found face profile for employee_id: {profile.employee_id}")
        print(f"   - Profile ID: {profile.id}")
        print(f"   - Image URL: {profile.image_url}")
        print(f"   - Embedding length: {len(profile.embedding) if profile.embedding else 'NONE'}")
        
        if not profile.embedding:
            print("❌ Embedding is empty!")
            return
            
        # Check embedding values
        embedding = profile.embedding
        print(f"   - Embedding sample (first 5): {embedding[:5]}")
        print(f"   - Embedding min/max: {min(embedding):.4f} / {max(embedding):.4f}")
        
        # Test similarity with itself (should be 1.0)
        self_similarity = FaceEngine.compute_similarity(embedding, embedding)
        print(f"\n🔬 Self-similarity test: {self_similarity:.4f} (should be 1.0)")
        
        # Test with random noise (should be low)
        import numpy as np
        random_embedding = np.random.randn(len(embedding)).tolist()
        random_similarity = FaceEngine.compute_similarity(embedding, random_embedding)
        print(f"🔬 Random noise similarity: {random_similarity:.4f} (should be near 0)")
        
        # Test with zeros (should be 0)
        zero_embedding = [0.0] * len(embedding)
        zero_similarity = FaceEngine.compute_similarity(embedding, zero_embedding)
        print(f"🔬 Zero vector similarity: {zero_similarity:.4f} (should be 0)")
        
        # Get another profile to compare
        other_profile = EmployeeFaceProfile.query.filter(
            EmployeeFaceProfile.is_active == True,
            EmployeeFaceProfile.id != profile.id
        ).first()
        
        if other_profile and other_profile.embedding:
            cross_similarity = FaceEngine.compute_similarity(embedding, other_profile.embedding)
            print(f"🔬 Cross-person similarity (ID {profile.employee_id} vs ID {other_profile.employee_id}): {cross_similarity:.4f}")
        else:
            print("⚠️ Only one profile found, cannot test cross-person similarity")
        
        print("\n" + "="*60)
        print("DIAGNOSIS:")
        if self_similarity < 0.99:
            print("❌ PROBLEM: Self-similarity is not 1.0 - math error in compute_similarity")
        elif random_similarity > 0.5:
            print("❌ PROBLEM: Random similarity too high - embeddings may be corrupted")
        elif other_profile and cross_similarity > 0.85:
            print("⚠️ WARNING: Cross-person similarity is very high - might cause false matches")
        else:
            print("✅ Similarity calculations appear correct")
            print("   If wrong faces still pass, the issue is likely:")
            print("   1. Embeddings stored incorrectly during enrollment")
            print("   2. Same embedding stored for multiple employees")
            print("   3. Image not being processed correctly at punch time")

if __name__ == "__main__":
    test_face_verification()
