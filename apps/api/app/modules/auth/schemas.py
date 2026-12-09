from app.schemas import CamelModel


class UserOut(CamelModel):
    id: int
    github_login: str
    name: str | None
    avatar_url: str | None
