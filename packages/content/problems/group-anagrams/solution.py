def group_anagrams(words: list[str]) -> list[list[str]]:
    # Chave canônica → palavras do grupo. A chave leva direto ao grupo certo,
    # sem comparar a palavra com cada grupo existente.
    groups: dict[tuple[int, ...], list[str]] = {}

    for word in words:
        # A contagem das letras é igual para todos os anagramas e só para eles.
        counts = [0] * 26
        for letter in word:
            counts[ord(letter) - ord("a")] += 1

        # Uma lista é mutável e não pode ser chave de dict; uma tupla pode.
        key = tuple(counts)

        # setdefault cria a lista na primeira palavra com essa contagem.
        groups.setdefault(key, []).append(word)

    # As chaves só serviram para agrupar; a resposta são as listas.
    return list(groups.values())
