def top_k_frequent(nums: list[int], k: int) -> list[int]:
    # Primeira etapa: quantas vezes cada valor aparece, em uma passada.
    counts: dict[int, int] = {}
    for value in nums:
        counts[value] = counts.get(value, 0) + 1

    # Segunda etapa: a pergunta invertida, "quais valores aparecem c vezes?".
    # A contagem vai de 1 a n, então ela mesma serve de índice e dispensa ordenar.
    # São n + 1 posições para que o índice n exista (todos os elementos iguais).
    # A compreensão cria uma lista nova por balde; [[]] * (n + 1) repetiria a mesma.
    buckets: list[list[int]] = [[] for _ in range(len(nums) + 1)]
    for value, count in counts.items():
        # Cada balde é uma lista porque valores diferentes podem empatar.
        buckets[count].append(value)

    # Terceira etapa: da maior contagem para a menor, até completar k.
    result: list[int] = []
    for count in range(len(buckets) - 1, 0, -1):
        if len(result) >= k:
            break
        # O enunciado garante que não há empate no corte: o balde entra inteiro.
        result.extend(buckets[count])

    return result
