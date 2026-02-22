from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import create_db_and_tables
from . import routers
from .routers import auth, guiderooms, assignments, notifications
from contextlib import asynccontextmanager
from datetime import datetime

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan, title="Student Management Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174", # In case port shifts
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.responses import JSONResponse
from fastapi import Request

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    import traceback
    try:
        with open("backend_crash.log", "a") as f:
            f.write(f"\n[{datetime.utcnow()}] ERROR: {str(exc)}\n")
            f.write(traceback.format_exc())
    except:
        pass # Don't crash if logging fails
    
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal Server Error: {str(exc)}"},
        headers={
            "Access-Control-Allow-Origin": "http://localhost:5173",
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Methods": "*",
            "Access-Control-Allow-Headers": "*"
        }
    )

app.include_router(auth)
app.include_router(guiderooms)
app.include_router(assignments)
app.include_router(notifications)

@app.get("/")
def read_root():
    return {"message": "Welcome to Virtual Guideroom API"}
