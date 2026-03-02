from fastapi import FastAPI
from app.api.websocket import router as websocket_router

app = FastAPI(title="Real-Time Voice Translation API")

app.include_router(websocket_router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}