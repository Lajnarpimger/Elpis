import os
from sqlmodel import SQLModel, create_engine, Session
# CRITICAL: Import all models so SQLModel metadata knows about them
from . import models

# DATA CONFIG
# To switch to PostgreSQL later, just change this URL!
# e.g. "postgresql://user:password@localhost/dbname"

# Robust path finding: SDMP/backend/../data -> SDMP/data
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sqlite_file_name = os.path.join(BASE_DIR, "data", "database_v2.db")
data_dir = os.path.dirname(sqlite_file_name)
if not os.path.exists(data_dir):
    os.makedirs(data_dir)

sqlite_url = f"sqlite:///{sqlite_file_name}"

connect_args = {"check_same_thread": False}
engine = create_engine(sqlite_url, connect_args=connect_args)

def get_session():
    with Session(engine) as session:
        yield session

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)
    
    # 🩹 HOTFIX: Add missing columns if they don't exist
    import sqlite3
    conn = sqlite3.connect(sqlite_file_name)
    cursor = conn.cursor()
    
    columns_to_add = [
        ("submission_text", "TEXT"),
        ("teacher_feedback", "TEXT"),
        ("graded_at", "DATETIME"),
        ("grade", "TEXT")
    ]
    
    for col_name, col_type in columns_to_add:
        try:
            cursor.execute(f"ALTER TABLE assignmentrecipient ADD COLUMN {col_name} {col_type}")
            print(f"Added column {col_name} for Academic Achievement Phase.")
        except sqlite3.OperationalError:
            pass # Column likely exists
            
    conn.commit()
    conn.close()
