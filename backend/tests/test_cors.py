from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check_cors_preflight_allows_frontend_origin():
    origin = "http://localhost:5173"
    response = client.options(
        "/api/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.headers["access-control-allow-origin"] == origin
