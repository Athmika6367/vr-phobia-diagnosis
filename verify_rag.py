from rag_engine import RAGEngine
import os

print("--- RAG Engine Verification ---")
try:
    print("Initializng RAGEngine...")
    rag = RAGEngine()
    print("SUCCESS: RAGEngine initialized without crashing.")
    
    if rag.groq_client is None:
        print("INFO: Groq client is None as expected (no API key provided yet).")
    else:
        print("INFO: Groq client initialized (API key found).")
        
except Exception as e:
    print(f"FAILED: RAGEngine failed to initialize: {e}")
print("-------------------------------")
