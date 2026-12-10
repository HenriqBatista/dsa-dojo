from sqlmodel import Session, select

from app.db.models import User
from app.modules.auth.github import GitHubUser


def get_user_by_id(session: Session, user_id: int) -> User | None:
    return session.get(User, user_id)


def upsert_github_user(session: Session, github_user: GitHubUser) -> User:
    """Cria o usuário no primeiro login; nos seguintes, atualiza login, nome e avatar."""
    user = session.exec(select(User).where(User.github_id == github_user.id)).first()
    if user is None:
        user = User(github_id=github_user.id, github_login=github_user.login)
    user.github_login = github_user.login
    user.name = github_user.name
    user.avatar_url = github_user.avatar_url
    session.add(user)
    session.commit()
    session.refresh(user)
    return user
