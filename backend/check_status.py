import sys
import os
from sqlalchemy import text
from app.database.session import SessionLocal

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def check_document_status(doc_id):
    db = SessionLocal()
    try:
        result = db.execute(text(f"SELECT id, status, progress, error_message FROM documents WHERE id = '{doc_id}'"))
        row = result.fetchone()
        if row:
            print(f"Document ID: {row[0]}")
            print(f"Status: {row[1]}")
            print(f"Progress: {row[2]}")
            print(f"Error Message: {row[3]}")
        else:
            print("Document not found.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    db = SessionLocal()
    try:
        print("--- Latest Document Details ---")
        row = db.execute(text("SELECT id, scores, issues FROM documents ORDER BY created_at DESC LIMIT 1")).fetchone()
        if row:
            print(f"ID: {row[0]}")
            print(f"Scores: {row[1]}")
            print(f"Issues: {row[2]}")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()
