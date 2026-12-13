
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers.rooms import router as rooms_router
from app.routers.cleaners import router as cleaners_router
from app.routers.tasks import router as tasks_router
from app.routers.checkout import router as checkout_router
from app.routers.guest_requests import router as guest_requests_router
from app.routers.events import router as events_router


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for hotel housekeeping operations.",
    version=settings.APP_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# API routers
app.include_router(rooms_router)
app.include_router(cleaners_router)
app.include_router(tasks_router)
app.include_router(checkout_router)
app.include_router(guest_requests_router)
app.include_router(events_router)


@app.get("/")
def root():
    return {
        "message": f"Welcome to {settings.APP_NAME}",
        "status": "running",
        "environment": settings.APP_ENV,
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
    }
