import logging
import numpy as np
from typing import List, Optional, Union

logger = logging.getLogger(__name__)

class FaceEngine:
    """
    Wrapper around DeepFace for face verification.
    Optimized for speed with acceptable accuracy.
    """
    
    # Must use Facenet512 to match existing enrolled embeddings (512-dim)
    MODEL_NAME = "Facenet512" 
    DETECTOR_BACKEND = "opencv" # Fastest detector
    MAX_IMG_SIZE = 480  # Smaller = faster processing
    
    @staticmethod
    def get_embedding(image_path_or_data: Union[str, np.ndarray]) -> Optional[List[float]]:
        """
        Generate embedding for a single face in the image.
        Returns None if no face or multiple faces found.
        """
        # Lazy import to avoid startup overhead if not used
        try:
            from deepface import DeepFace
            import cv2
            import os
        except ImportError:
            logger.error("DeepFace or OpenCV not installed. Please install deepface and opencv-python.")
            return None
        
        img_input = image_path_or_data

        # 1. Handle Input & Read Image
        if isinstance(image_path_or_data, str):
            path = os.path.normpath(image_path_or_data)
            if not os.path.exists(path):
                logger.error(f"Image file not found: {path}")
                return None
            
            try:
                # Read file as byte stream to handle special characters/paths on Windows
                with open(path, "rb") as f:
                    file_bytes = np.frombuffer(f.read(), dtype=np.uint8)
                    img_input = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
                
                if img_input is None:
                    logger.error(f"Failed to decode image: {path}")
                    return None
            except Exception as e:
                logger.error(f"Error reading image file: {e}")
                return None
                
        # 2. Resize if too large (Optimization)
        if isinstance(img_input, np.ndarray):
            h, w = img_input.shape[:2]
            if max(h, w) > FaceEngine.MAX_IMG_SIZE:
                scale = FaceEngine.MAX_IMG_SIZE / max(h, w)
                new_size = (int(w * scale), int(h * scale))
                try:
                    import cv2
                    img_input = cv2.resize(img_input, new_size, interpolation=cv2.INTER_AREA)
                    # logger.debug(f"Resized image from ({w}, {h}) to {new_size}")
                except Exception as e:
                    logger.warning(f"Failed to resize image: {e}")

        try:
            results = DeepFace.represent(
                img_path=img_input,
                model_name=FaceEngine.MODEL_NAME,
                enforce_detection=True,
                detector_backend=FaceEngine.DETECTOR_BACKEND
            )
            
            if not results:
                logger.warning("No face detected.")
                return None
                
            if len(results) > 1:
                logger.warning(f"Multiple faces detected: {len(results)}")
                # Optional: Return the biggest face? For now strict.
                return None
                
            return results[0]["embedding"]
            
        except ValueError as ve:
            # DeepFace raises ValueError if face could not be detected when enforce_detection=True
            logger.warning(f"Face detection failed: {ve}")
            return None
        except Exception as e:
            logger.error(f"Face engine error: {e}")
            return None

    @staticmethod
    def compute_similarity(emb1: List[float], emb2: List[float]) -> float:
        """
        Compute cosine similarity between two embeddings.
        Returns a value between -1 and 1 (1 means identical).
        """
        a = np.array(emb1)
        b = np.array(emb2)
        
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        
        if norm_a == 0 or norm_b == 0:
            return 0.0
            
        return float(np.dot(a, b) / (norm_a * norm_b))

    @staticmethod
    def compute_batch_similarity(probe_emb: List[float], candidate_embs: List[List[float]]) -> List[float]:
        """
        Vectorized cosine similarity computation.
        probe_emb: The embedding to check (1D)
        candidate_embs: List of embeddings to check against (2D)
        Returns: List of similarity scores
        """
        if not candidate_embs:
            return []
            
        a = np.array(probe_emb)
        b = np.array(candidate_embs)
        
        # Calculate norms
        norm_a = np.linalg.norm(a)
        # axis=1 for row-wise norms
        norm_b = np.linalg.norm(b, axis=1) 
        
        if norm_a == 0:
            return [0.0] * len(candidate_embs)
            
        # Avoid division by zero
        norm_b[norm_b == 0] = 1e-10
        
        # Dot product: (N, D) dot (D,) -> (N,)
        dot_products = np.dot(b, a)
        
        # Cosine sim = dot / (norm_a * norm_b)
        sims = dot_products / (norm_a * norm_b)
        
        return sims.tolist()
