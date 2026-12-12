from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Reads configuration from the .env file."""

    database_url: str
    test_database_url: str
    jwt_secret: str
    admin_name: str | None = None
    admin_email: str | None = None
    admin_password: str | None = None

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()