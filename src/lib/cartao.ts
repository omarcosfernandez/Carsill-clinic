// Partilhado pelo cartão da cliente, pela app da equipa e pelo painel.
// Endereço do site nos links enviados por WhatsApp e no QR do cartaz. No browser usa o próprio endereço
// (assim a pré-visualização gera links da pré-visualização); no servidor, o site principal.
const SITE_FIXO = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
export const site = () => SITE_FIXO ?? (typeof window !== "undefined" ? window.location.origin : "https://carsill.vercel.app");
export const linkCartao = (token: string) => `${site()}/cartao/${token}`;
export const linkAderir = (codigoAmiga?: string) => `${site()}/aderir${codigoAmiga ? `?amiga=${codigoAmiga}` : ""}`;

// Substitui [Nome] e [link] nos textos editáveis do painel.
export const preencherMensagem = (texto: string, nome: string, link = "") =>
  texto.replaceAll("[Nome]", nome).replaceAll("[link]", link).trim();

export type Regras = {
  clinic_id: string;
  euros_por_selo_cents: number;
  min_selos_visita: number;
  selos_premio: number;
  selos_boas_vindas: number;
  selos_indicacao: number;
  selos_indicada: number;
  multiplicador_aniversario: number;
  validade_meses: number;
  anular_minutos: number;
  confirmar_acima: number;
  dias_sem_visita: number;
  msg_convite: string;
  msg_sem_visita: string;
  msg_falta_um: string;
  msg_aniversario: string;
  nome_legal: string | null;
  nif: string | null;
  email_legal: string | null;
};

export type Premio = { id: string; name: string; max_cents: number | null; active: boolean; position: number };

// Resposta de cartao_ver (o que a cliente vê no próprio cartão)
export type CartaoPublico = {
  primeiro_nome: string;
  codigo: string;
  aderiu: string;
  saldo: number;
  selos_premio: number;
  premios: number;
  no_cartao: number;
  mes_aniversario: boolean;
  regras: { euros_por_selo_cents: number; validade_meses: number; selos_indicacao: number; multiplicador_aniversario: number };
  lista_premios: { nome: string; max_cents: number | null }[];
  a_expirar: { selos: number | null; data: string | null } | null;
  movimentos: { quando: string; tipo: string; selos: number; premio: string | null; aniversario: boolean }[];
};

export const NOME_MOVIMENTO: Record<string, string> = {
  visita: "Visita",
  boas_vindas: "Boas-vindas",
  indicacao: "Traga uma amiga",
  premio: "Prémio",
};

// Erros das funções da base de dados, em português simples
export const ERROS_CARTAO: Record<string, string> = {
  not_allowed: "Esta conta não tem acesso.",
  precisa_confirmacao: "São muitos selos de uma vez: confirme outra vez.",
  saldo_insuficiente: "A cliente ainda não tem selos suficientes para um prémio.",
  premio_invalido: "Esse prémio já não está disponível.",
  nao_e_o_ultimo: "Só se pode anular o último movimento.",
  fora_do_prazo: "Já passou o tempo para anular.",
  ja_usado: "Esses selos já foram gastos num prémio. Anule primeiro o prémio.",
  ja_anulado: "Este movimento já foi anulado.",
  amiga_sem_visita: "A indicação só conta depois da primeira visita paga da amiga.",
  ja_confirmada: "Esta indicação já foi confirmada.",
  sem_cartao: "Esta cliente ainda não tem cartão.",
  valor_invalido: "Indique o valor pago.",
};
export const traduzirErro = (msg: string) =>
  Object.entries(ERROS_CARTAO).find(([k]) => msg.includes(k))?.[1] ?? "Não foi possível gravar. Tente de novo.";
