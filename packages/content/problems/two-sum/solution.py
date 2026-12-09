def two_sum(nums: list[int], target: int) -> list[int]:
    # Guarda cada valor já visto e o índice onde ele apareceu.
    # Assim, "existe um par para este número?" vira uma consulta O(1)
    # em vez de uma nova varredura da lista.
    seen: dict[int, int] = {}

    for i, value in enumerate(nums):
        # O valor que, somado a value, fecha o alvo.
        complement = target - value

        # Consultamos ANTES de inserir value: assim o mesmo elemento
        # nunca é usado duas vezes (o caso [3, 2, 4] com alvo 6).
        if complement in seen:
            # seen[complement] veio de uma posição anterior: a ordem pedida.
            return [seen[complement], i]

        seen[value] = i

    # O enunciado garante uma resposta; nunca chegamos aqui.
    return []
