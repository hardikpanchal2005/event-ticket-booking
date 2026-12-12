from app.config import settings
from app.database import SessionLocal
from app.services.user_service import ensure_admin


def main() -> None:
    """Create or promote the configured administrator account."""
    admin_name = settings.admin_name or ""
    admin_email = settings.admin_email or ""
    admin_password = settings.admin_password or ""
    required_settings = {
        "ADMIN_NAME": admin_name,
        "ADMIN_EMAIL": admin_email,
        "ADMIN_PASSWORD": admin_password,
    }
    missing = [
        setting
        for setting, value in required_settings.items()
        if not value.strip()
    ]
    if missing:
        raise SystemExit(
            f"Missing required admin settings: {', '.join(missing)}"
        )

    db = SessionLocal()
    try:
        admin = ensure_admin(
            db,
            name=admin_name.strip(),
            email=admin_email,
            password=admin_password,
        )
    finally:
        db.close()
    print(f"Admin account ready: {admin.email}")


if __name__ == "__main__":
    main()
