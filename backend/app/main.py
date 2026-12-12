from fastapi import FastAPI

app = FastAPI(title="Event Ticket Booking API")

@app.get("/api/health")
def health_check():
    """Report that the API is running."""
    return {"status": "ok"}