def contains_duplicate(nums: list[int]) -> bool:
    # Guarda os valores já vistos. Um set basta, e não um dict: a pergunta é
    # só "já vi?", sem precisar saber onde nem quantas vezes.
    seen: set[int] = set()

    for value in nums:
        # Consultamos ANTES de guardar: na ordem contrária, todo valor
        # encontraria a si mesmo e a resposta seria sempre True.
        if value in seen:
            # Uma repetição já decide a resposta: não é preciso ler o resto.
            return True

        seen.add(value)

    # Lemos a lista inteira sem encontrar repetição.
    return False
