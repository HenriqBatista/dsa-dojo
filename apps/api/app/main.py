from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware

from app.config import get_settings
from app.errors import register_error_handlers
from app.modules.auth.router import router as auth_router
from app.modules.progress.router import router as progress_router
from app.modules.review.router import router as review_router
from app.modules.submissions.router import router as submissions_router
from app.modules.tutor.router import router as tutor_router

settings = get_settings()

app = FastAPI(title="DSA Dojo API", version="0.1.0")
# Guarda só o `state` do OAuth entre /auth/login e /auth/callback. A sessão do usuário é o JWT.
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.secret_key,
    session_cookie="oauth_state",
    max_age=10 * 60,
    same_site="lax",
    https_only=settings.is_prod,
)
register_error_handlers(app)
app.include_router(auth_router)
app.include_router(progress_router)
app.include_router(review_router)
app.include_router(submissions_router)
app.include_router(tutor_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
