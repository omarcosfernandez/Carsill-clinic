"use client";

// Listas para fazer as clientes voltar. As mensagens abrem no WhatsApp da clínica, já escritas,
// e a profissional envia-as do próprio telemóvel. Só entram clientes com consentimento registado.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import type { ResumoCliente } from "@/components/painel/Clientes";
import { Erro, dataCurta, lerInstante, linkWhatsApp, primeiroNome } from "@/components/painel/util";
import { type Regras, linkCartao, preencherMensagem } from "@/lib/cartao";

const DIA = 86400e3;
const INATIVA_DIAS_SEM_REGRAS = 30; // o valor real vem das regras do cartão (painel > Regras do cartão)
const PAUSA_DIAS = 14; // depois de contactar, a cliente sai das listas durante este tempo

// Dias até ao próximo aniversário (0 = hoje)
function diasAteAniversario(aniversario: string, hoje: Date) {
  const [, m, d] = aniversario.split("-").map(Number);
  const ano = hoje.getFullYear();
  const base = new Date(ano, hoje.getMonth(), hoje.getDate());
  let prox = new Date(ano, m - 1, d);
  if (prox < base) prox = new Date(ano + 1, m - 1, d);
  return Math.round((prox.getTime() - base.getTime()) / DIA);
}

type Item = { c: ResumoCliente; detalhe: string; mensagem: string; convite?: boolean };
type ResumoCartao = { id: string; saldo: number; ultima_visita: string | null };

export function Contactar() {
  const sb = supabase()!;
  const { clinica, abrirCliente } = usePainel();
  const [lista, setLista] = useState<ResumoCliente[] | null>(null);
  const [erro, setErro] = useState(false);
  const [versao, setVersao] = useState(0);
  const [cartoes, setCartoes] = useState<Map<string, ResumoCartao>>(new Map());
  const [regras, setRegras] = useState<Regras | null>(null);

  useEffect(() => {
    sb.from("client_overview").select("*").eq("clinic_id", clinica)
      .then(({ data, error }) => { if (error) setErro(true); else setLista(data as ResumoCliente[]); });
    sb.from("cartao_resumo").select("id, saldo, ultima_visita").eq("clinic_id", clinica)
      .then(({ data }) => setCartoes(new Map((data ?? []).map((c) => [c.id, c as ResumoCartao]))));
    sb.from("loyalty_settings").select("*").eq("clinic_id", clinica).maybeSingle()
      .then(({ data }) => setRegras(data as Regras | null));
  }, [sb, clinica, versao]);
  const INATIVA_DIAS = regras?.dias_sem_visita ?? INATIVA_DIAS_SEM_REGRAS;

  const grupos = useMemo(() => {
    if (!lista) return null;
    const agora = new Date();
    // Última visita: a mais recente entre a agenda e o cartão de cliente
    const ultima = (c: ResumoCliente) => {
      const k = cartoes.get(c.id)?.ultima_visita;
      if (!k) return c.last_visit;
      if (!c.last_visit) return k;
      return lerInstante(k) > lerInstante(c.last_visit) ? k : c.last_visit;
    };
    const ola = (c: ResumoCliente) => `Olá ${primeiroNome(c.name)}! `;
    const comConsentimento = lista.filter((c) => c.marketing_ok);
    const disponiveis = comConsentimento.filter(
      (c) => !c.last_contacted_at || agora.getTime() - lerInstante(c.last_contacted_at).getTime() > PAUSA_DIAS * DIA,
    );

    const aniversarios: Item[] = disponiveis
      .filter((c) => c.birthday && diasAteAniversario(c.birthday, agora) <= 7)
      .sort((a, b) => diasAteAniversario(a.birthday!, agora) - diasAteAniversario(b.birthday!, agora))
      .map((c) => {
        const n = diasAteAniversario(c.birthday!, agora);
        return {
          c,
          detalhe: n === 0 ? "Faz anos hoje" : n === 1 ? "Faz anos amanhã" : `Faz anos daqui a ${n} dias`,
          mensagem: cartoes.has(c.id) && regras
            ? preencherMensagem(regras.msg_aniversario, primeiroNome(c.name))
            : `Olá ${primeiroNome(c.name)}! A Carsill Clinic deseja-lhe um feliz aniversário. Obrigada por fazer parte das nossas clientes!`,
        };
      });

    const semMarcacao = disponiveis.filter((c) => !c.next_visit && ultima(c));
    const diasDesde = (c: ResumoCliente) => Math.floor((agora.getTime() - lerInstante(ultima(c)!).getTime()) / DIA);

    const retorno: Item[] = semMarcacao
      .filter((c) => c.return_due && lerInstante(c.return_due).getTime() <= agora.getTime() + 2 * DIA && diasDesde(c) <= INATIVA_DIAS)
      .sort((a, b) => lerInstante(a.return_due!).getTime() - lerInstante(b.return_due!).getTime())
      .map((c) => ({
        c,
        detalhe: `${c.last_service} há ${diasDesde(c)} dias`,
        mensagem: `Olá ${primeiroNome(c.name)}! Já passaram ${Math.round(diasDesde(c) / 7)} semanas desde a sua ${c.last_service?.toLowerCase()}. Quer marcar a próxima? Diga-nos o dia que lhe dá mais jeito.`,
      }));

    const inativas: Item[] = semMarcacao
      .filter((c) => diasDesde(c) > INATIVA_DIAS)
      .sort((a, b) => diasDesde(a) - diasDesde(b))
      .map((c) => ({
        c,
        detalhe: `Última visita a ${dataCurta(lerInstante(ultima(c)!))}`,
        mensagem: cartoes.has(c.id) && regras
          ? ola(c) + preencherMensagem(regras.msg_sem_visita, primeiroNome(c.name))
          : `Olá ${primeiroNome(c.name)}! Há algum tempo que não a vemos na Carsill Clinic. Quando quiser voltar, estamos cá. Diga-nos o dia que lhe dá jeito.`,
      }));

    // Cartão de cliente: a 1 selo do prémio, e convite a quem ainda não tem cartão
    const premio = regras?.selos_premio ?? 15;
    const aUmSelo: Item[] = disponiveis
      .filter((c) => { const k = cartoes.get(c.id); return k && k.saldo % premio === premio - 1; })
      .map((c) => ({
        c,
        detalhe: `${premio - 1} selos no cartão`,
        mensagem: ola(c) + preencherMensagem(regras?.msg_falta_um ?? "", primeiroNome(c.name)),
      }));
    const convidar: Item[] = disponiveis
      .filter((c) => !cartoes.has(c.id) && c.visits > 0)
      .map((c) => ({ c, detalhe: "Ainda sem cartão de cliente", mensagem: regras?.msg_convite ?? "", convite: true }));

    return { aniversarios, aUmSelo, retorno, inativas, convidar, semConsentimento: lista.length - comConsentimento.length };
  }, [lista, cartoes, regras, INATIVA_DIAS]);

  async function marcarContactada(id: string) {
    const { error } = await sb.from("clients").update({ last_contacted_at: new Date().toISOString() }).eq("id", id);
    if (error) setErro(true);
    setVersao((v) => v + 1);
  }

  return (
    <div>
      <h1 className="font-serif text-4xl font-light">Para contactar</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-tinta-suave">
        Carregue em &quot;Escrever&quot; para abrir o WhatsApp com a mensagem pronta. Depois de enviar, carregue em &quot;Feito&quot;: a cliente sai destas listas durante {PAUSA_DIAS} dias.
      </p>
      {erro && <Erro>Não foi possível carregar ou gravar. Tente de novo.</Erro>}
      {!grupos && !erro && <p className="mt-6 text-tinta-suave">A carregar…</p>}
      {grupos && (
        <>
          <Grupo titulo="Aniversários nos próximos 7 dias" vazio="Nenhum aniversário esta semana." itens={grupos.aniversarios} abrir={abrirCliente} feito={marcarContactada} />
          <Grupo titulo="A 1 selo do prémio" vazio="Ninguém a 1 selo do prémio." itens={grupos.aUmSelo} abrir={abrirCliente} feito={marcarContactada} />
          <Grupo titulo="Está na altura de voltar" vazio="Ninguém com retorno em atraso." itens={grupos.retorno} abrir={abrirCliente} feito={marcarContactada} />
          <Grupo titulo={`Sem visitas há mais de ${INATIVA_DIAS} dias`} vazio="Nenhuma cliente inativa." itens={grupos.inativas} abrir={abrirCliente} feito={marcarContactada} />
          <Grupo titulo="Convidar para o cartão de cliente" vazio="Todas as clientes com consentimento já têm cartão." itens={grupos.convidar} abrir={abrirCliente} feito={marcarContactada} />
          {grupos.semConsentimento > 0 && (
            <p className="mt-10 text-sm text-tinta-suave">
              {grupos.semConsentimento} {grupos.semConsentimento === 1 ? "cliente não aparece" : "clientes não aparecem"} aqui por não ter consentimento para mensagens registado na ficha.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Grupo({ titulo, vazio, itens, abrir, feito }: {
  titulo: string; vazio: string; itens: Item[]; abrir: (id: string) => void; feito: (id: string) => void;
}) {
  return (
    <section className="mt-10">
      <h2 className="rotulo text-ouro-escuro">{titulo} {itens.length > 0 && `(${itens.length})`}</h2>
      {itens.length === 0 ? (
        <p className="mt-2 text-sm text-tinta-suave/70">{vazio}</p>
      ) : (
        <ul className="mt-2 divide-y divide-ouro/20">
          {itens.map(({ c, detalhe, mensagem, convite }) => (
            <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 py-3">
              <button onClick={() => abrir(c.id)} className="text-left hover:text-ouro-escuro">
                <span className="font-serif text-xl">{c.name}</span>
                <span className="block text-sm text-tinta-suave">{detalhe}</span>
              </button>
              <span className="flex gap-4">
                {convite ? (
                  <button onClick={() => convidar(c, mensagem)} className="rotulo text-ouro-escuro hover:text-tinta">Convidar</button>
                ) : (
                  <a href={linkWhatsApp(c.phone, mensagem)} target="_blank" rel="noopener noreferrer" className="rotulo text-ouro-escuro hover:text-tinta">Escrever</a>
                )}
                <button onClick={() => feito(c.id)} className="rotulo text-tinta-suave hover:text-tinta">Feito</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Ativa o cartão (com o selo de boas-vindas) e abre o WhatsApp com o convite e o link pessoal.
async function convidar(c: ResumoCliente, modelo: string) {
  const janela = window.open("", "_blank"); // abrir já: o iPhone bloqueia janelas abertas depois de esperar pela base
  const { data, error } = await supabase()!.rpc("equipa_ativar_cartao", { p_client: c.id });
  if (error || !data) { janela?.close(); return; }
  const texto = preencherMensagem(modelo, primeiroNome(c.name), linkCartao(data as string));
  if (janela) janela.location.href = linkWhatsApp(c.phone, texto);
}
