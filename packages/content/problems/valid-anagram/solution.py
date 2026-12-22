def is_anagram(s: str, t: str) -> bool:
    # Tamanhos diferentes nunca formam um anagrama. Além de responder cedo,
    # isto garante que, se nenhuma letra faltar em t, também não sobra nenhuma.
    if len(s) != len(t):
        return False

    # Saldo de cada letra: s coloca na mesa, t tira.
    balance: dict[str, int] = {}

    for letter in s:
        # Na primeira vez a letra ainda não está no dict: o saldo parte de 0.
        balance[letter] = balance.get(letter, 0) + 1

    for letter in t:
        available = balance.get(letter, 0)
        # t precisa de uma letra que s não tem, ou que já foi toda usada.
        if available == 0:
            return False
        balance[letter] = available - 1

    # Os tamanhos são iguais e nada faltou: todos os saldos terminaram em 0.
    return True
