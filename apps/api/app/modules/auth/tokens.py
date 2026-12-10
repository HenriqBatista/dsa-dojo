"""JWT da sessão: só o id do usuário (`sub`) e a validade (`exp`)."""

from datetime import UTC, datetime, timedelta

import jwt

ALGORITHM = "HS256"


def create_token(user_id: int, secret: str, days: int, now: datetime | None = None) -> str:
    issued = now or datetime.now(UTC)
    payload = {"sub": str(user_id), "iat": issued, "exp": issued + timedelta(days=days)}
    return jwt.encode(payload, secret, algorithm=ALGORITHM)


def decode_token(token: str, secret: str) -> int | None:
    """Devolve o id do usuário, ou None se o token for inválido, adulterado ou expirado."""
    try:
        payload = jwt.decode(token, secret, algorithms=[ALGORITHM], options={"require": ["exp"]})
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
