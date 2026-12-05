from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "BakiKhata API"
    environment: str = "development"
    secret_key: str = "change-this-in-env"
    access_token_expire_minutes: int = 60 * 24 * 7
    database_url: str = "sqlite:///./bakikhata_dev.db"
    cors_origins: str = "*"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False)

    @property
    def cors_origin_list(self) -> list[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]

settings = Settings()
