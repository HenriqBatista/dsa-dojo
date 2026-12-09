from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.config import Settings
from app.db.models import User
from app.modules.auth.github import GitHubUser
from app.modules.auth.service import SESSION_COOKIE
from app.modules.auth.tokens import create_token, decode_token
from tests.fakes import FakeGitHubOAuth


def test_login_redirects_to_github_with_callback_through_web(
    client: TestClient, github: FakeGitHubOAuth
) -> None:
    resp = client.get("/auth/login")

    assert resp.status_code == 302
    assert resp.headers["location"].startswith("https://github.com/")
    assert github.redirect_uri == "http://web.test/api/auth/callback"


def test_callback_creates_user_and_sets_session_cookie(
    client: TestClient, session: Session
) -> None:
    resp = client.get("/auth/callback")

    assert resp.status_code == 302
    assert resp.headers["location"] == "http://web.test/"
    set_cookie = resp.headers["set-cookie"].lower()
    assert f"{SESSION_COOKIE}=" in set_cookie
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie

    user = session.exec(select(User)).one()
    assert user.github_login == "henrique"

    me = client.get("/auth/me")
    assert me.status_code == 200
    assert me.json() == {
        "id": user.id,
        "githubLogin": "henrique",
        "name": "Henrique",
        "avatarUrl": None,
    }


def test_second_login_updates_instead_of_duplicating(
    client: TestClient, session: Session, github: FakeGitHubOAuth
) -> None:
    client.get("/auth/callback")
    github.user = GitHubUser(id=101, login="Henrique", name="Henrique B.", avatar_url="http://a/1")
    client.get("/auth/callback")

    user = session.exec(select(User)).one()
    assert (user.github_login, user.name, user.avatar_url) == (
        "Henrique",
        "Henrique B.",
        "http://a/1",
    )


def test_login_outside_allowlist_is_refused(
    client: TestClient, session: Session, github: FakeGitHubOAuth
) -> None:
    github.user = GitHubUser(id=202, login="intruso", name=None, avatar_url=None)

    resp = client.get("/auth/callback")

    assert resp.headers["location"] == "http://web.test/login?error=not-allowed"
    assert SESSION_COOKIE not in resp.cookies
    assert session.exec(select(User)).all() == []


def test_oauth_failure_goes_back_to_login(client: TestClient, github: FakeGitHubOAuth) -> None:
    github.fail = True

    resp = client.get("/auth/callback")

    assert resp.headers["location"] == "http://web.test/login?error=oauth"


def test_me_without_cookie_is_401_in_error_format(client: TestClient) -> None:
    resp = client.get("/auth/me")

    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "UNAUTHENTICATED"


def test_me_with_tampered_token_is_401(client: TestClient, user: User) -> None:
    assert user.id is not None
    client.cookies.set(
        SESSION_COOKIE, create_token(user.id, "outra-chave-com-pelo-menos-32-bytes", days=1)
    )

    assert client.get("/auth/me").status_code == 401


def test_me_with_expired_token_is_401(client: TestClient, user: User, settings: Settings) -> None:
    assert user.id is not None
    old = datetime.now(UTC) - timedelta(days=30)
    client.cookies.set(SESSION_COOKIE, create_token(user.id, settings.secret_key, 7, now=old))

    assert client.get("/auth/me").status_code == 401


def test_me_with_valid_session(auth_client: TestClient) -> None:
    assert auth_client.get("/auth/me").json()["githubLogin"] == "henrique"


def test_logout_clears_cookie(client: TestClient) -> None:
    client.get("/auth/callback")
    assert client.get("/auth/me").status_code == 200

    resp = client.post("/auth/logout")

    assert resp.status_code == 204
    assert "max-age=0" in resp.headers["set-cookie"].lower()
    assert client.get("/auth/me").status_code == 401


def test_token_roundtrip() -> None:
    key = "k" * 32
    assert decode_token(create_token(7, key, days=1), key) == 7
    assert decode_token("lixo", key) is None


def test_allowlist_is_case_insensitive() -> None:
    assert Settings(allowed_github_logins=" Henrique ,x").allowed_logins == {"henrique", "x"}
