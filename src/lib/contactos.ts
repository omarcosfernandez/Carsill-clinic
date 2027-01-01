// Contactos e factos da clínica, num só sítio. Sem dependências: pode ser usado no browser sem peso.
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://carsill.vercel.app";
export const WHATSAPP_NUMERO = process.env.NEXT_PUBLIC_WHATSAPP ?? "351937056188";
export const WHATSAPP = `https://wa.me/${WHATSAPP_NUMERO}`;
export const INSTAGRAM = "https://www.instagram.com/carsillclinic_/";
export const MAPA = "https://www.google.com/maps/search/?api=1&query=Av.+Estados+Unidos+da+Am%C3%A9rica+48B,+1700-165+Lisboa";
export const LIVRO_RECLAMACOES = "https://www.livroreclamacoes.pt/inicio/";

// Como a cliente marca: "whatsapp" (por omissão) abre o WhatsApp da clínica com o pedido escrito,
// e a profissional confirma à mão; "agenda" usa a marcação automática com horários livres.
export const MARCACAO_AUTOMATICA = process.env.NEXT_PUBLIC_MARCACAO === "agenda";
