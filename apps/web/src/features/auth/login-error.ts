export type LoginError = { message: string; denied: boolean };

/** Mensagem para o `?error=` com que a API devolve para /login. `denied`: tentar de novo não adianta. */
export function loginError(error: string | null): LoginError | null {
  if (!error) return null;
  switch (error) {
    case 'not-allowed':
      return {
        message:
          'Este login do GitHub não está na lista de acesso. Você pode usar tudo sem entrar; o progresso fica neste navegador.',
        denied: true,
      };
    case 'oauth':
      return { message: 'O GitHub não confirmou a entrada. Tente de novo.', denied: false };
    default:
      return { message: 'Não foi possível entrar. Tente de novo.', denied: false };
  }
}
