# test_python.py
try:
    import cv2
    import face_recognition
    import numpy as np
    print("✓ All Python packages installed successfully!")
    print(f"OpenCV version: {cv2.__version__}")
    print(f"Face recognition installed: {face_recognition.__version__}")
except ImportError as e:
    print(f"✗ Missing package: {e}")