from types import SimpleNamespace

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient


@pytest.mark.parametrize(
    "role,status_code",
    [("ADMIN", 200), ("USER", 403)],
)
def test_require_admin_checks_current_user_role(role, status_code):
    from app.dependencies import get_current_user, require_admin

    test_app = FastAPI()
    test_app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
        id=1, name="Test User", email="test@example.com", role=role
    )

    @test_app.get("/admin")
    def admin_route(_user=Depends(require_admin)):
        return {"ok": True}

    response = TestClient(test_app).get("/admin")

    assert response.status_code == status_code
    if status_code == 403:
        assert response.json()["detail"] == "Admin access required"
