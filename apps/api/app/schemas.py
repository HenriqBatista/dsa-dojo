import math
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

# Slug de problema (`two-sum`). A API não conhece o conteúdo, então só valida o formato.
SLUG_PATTERN = r"^[a-z0-9-]{1,100}$"
ProblemSlug = Annotated[str, StringConstraints(pattern=SLUG_PATTERN)]

# Limites de tamanho para o que vem do navegador.
MAX_CODE_LENGTH = 50_000
MAX_STEP_INDEX = 99


def _round_ms(value: object) -> object:
    """Arredonda ms fracionários: o `performance.now()` do navegador não devolve inteiros."""
    if isinstance(value, float) and math.isfinite(value):
        return round(value)
    return value


# Duração ou instante relativo em ms. Aceita fração (arredonda), mas não negativo.
Milliseconds = Annotated[int, BeforeValidator(_round_ms), Field(ge=0)]


class CamelModel(BaseModel):
    """Base dos schemas da API: JSON em camelCase, campos em snake_case no Python."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)
