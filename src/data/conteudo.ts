// Conteúdo informativo de cada serviço (páginas /tratamentos/[slug]).
// Regras: português de Portugal; sem promessas de resultado ou de saúde;
// "historia" só com factos verificados (fonte indicada no comentário).
// Os slugs têm de coincidir com src/data/catalogo.ts e com services.slug no Supabase.

export type Conteudo = {
  slug: string;
  categoria: "unhas" | "faciais" | "corporais";
  resumo: string; // 1 frase, usada em listagens e na meta description
  oQueE: string[];
  comoDecorre: string[];
  indicadoPara?: string[];
  cuidados?: string[];
  historia?: string;
  perguntas?: { p: string; r: string }[];
};

export const categorias = {
  unhas: {
    nome: "Unhas",
    intro:
      "Manicure, pedicure e unhas de gel com acabamento natural. Cada serviço começa pela preparação cuidada da unha e da cutícula, a base de um resultado bonito e duradouro.",
  },
  faciais: {
    nome: "Tratamentos faciais",
    intro:
      "Sobrancelhas, depilação do rosto e cuidados de pele. Tratamentos pensados para realçar os seus traços, sempre adaptados ao seu rosto e ao seu tipo de pele.",
  },
  corporais: {
    nome: "Tratamentos corporais",
    intro:
      "Massagens e tratamentos de corpo para relaxar, aliviar a sensação de pernas pesadas e cuidar da pele. Um momento só seu, sem pressa.",
  },
} as const;

export const conteudos: Conteudo[] = [
  // ------------------------------------------------------------------ UNHAS
  {
    slug: "manicure-tradicional",
    categoria: "unhas",
    resumo: "Cuidado completo das mãos: forma, cutículas e verniz tradicional.",
    oQueE: [
      "A manicure tradicional é o cuidado essencial das mãos e das unhas. Inclui o corte e a limagem para dar forma, o tratamento das cutículas e a aplicação de verniz comum.",
      "É a escolha certa para quem quer mãos cuidadas sem compromisso de manutenção: o verniz pode ser retirado em casa com desmaquilhante de unhas.",
    ],
    comoDecorre: [
      "Remoção do verniz anterior e higienização das mãos.",
      "Corte e limagem, na forma que preferir.",
      "Amolecimento e tratamento das cutículas.",
      "Hidratação e aplicação de base, cor e top coat.",
    ],
    cuidados: [
      "Espere alguns minutos antes de usar as mãos com força, para o verniz secar bem.",
      "Use luvas nas lides domésticas para o verniz durar mais.",
    ],
    perguntas: [
      { p: "Quanto tempo dura o verniz tradicional?", r: "Normalmente alguns dias. Depende muito do uso que dá às mãos. Se procura mais duração, a manicure blindagem ou o gel são as alternativas." },
    ],
  },
  {
    slug: "pedicure-tradicional",
    categoria: "unhas",
    resumo: "Pés cuidados: unhas, cutículas, esfoliação e verniz.",
    oQueE: [
      "A pedicure tradicional cuida da saúde e do aspeto dos pés. Trata unhas e cutículas, suaviza a pele e termina com verniz.",
      "É indicada para manter os pés cuidados ao longo do ano, e não apenas no verão.",
    ],
    comoDecorre: [
      "Banho de pés para amolecer a pele.",
      "Corte e limagem das unhas, tratamento das cutículas.",
      "Esfoliação e suavização das zonas mais ásperas.",
      "Hidratação e aplicação de verniz.",
    ],
    cuidados: [
      "Use calçado aberto logo a seguir, se possível, para não marcar o verniz.",
      "Hidrate os pés diariamente para prolongar o resultado.",
    ],
    perguntas: [
      { p: "E se tiver calosidades mais marcadas?", r: "Nesse caso, o tratamento de calosidades é o mais indicado e pode ser marcado em conjunto." },
    ],
  },
  {
    slug: "tratamento-calosidades",
    categoria: "unhas",
    resumo: "Remoção cuidada de calos e zonas de pele endurecida nos pés.",
    oQueE: [
      "As calosidades formam-se onde o pé sofre mais pressão ou atrito, por exemplo por causa do calçado. A pele engrossa para se proteger e pode tornar-se desconfortável.",
      "Neste tratamento a pele endurecida é reduzida de forma gradual e segura, para devolver conforto e um aspeto mais cuidado aos pés.",
    ],
    comoDecorre: [
      "Avaliação das zonas a tratar.",
      "Amolecimento da pele.",
      "Redução progressiva das calosidades, sem agredir a pele saudável.",
      "Hidratação final.",
    ],
    indicadoPara: [
      "Quem sente desconforto ao andar por causa de calos ou pele grossa.",
      "Quem quer complementar a pedicure.",
    ],
    cuidados: [
      "Hidrate os pés todos os dias.",
      "Reveja o calçado: muitas calosidades voltam por causa da pressão contínua.",
    ],
    perguntas: [
      { p: "E se houver dor intensa, feridas ou diabetes?", r: "Nesses casos deve consultar primeiro um podologista ou o seu médico. A estética não substitui o acompanhamento clínico." },
    ],
  },
  {
    slug: "manicure-blindagem",
    categoria: "unhas",
    resumo: "Manicure com uma camada de reforço que protege a unha natural.",
    oQueE: [
      "A blindagem é uma camada de produto aplicada sobre a unha natural para a reforçar. Dá mais resistência a unhas finas ou que partem com facilidade e prolonga a duração da cor.",
      "Não aumenta o comprimento da unha: o objetivo é proteger e manter um aspeto natural.",
    ],
    comoDecorre: [
      "Preparação da unha e tratamento das cutículas.",
      "Aplicação da camada de reforço.",
      "Cor à escolha e acabamento.",
    ],
    indicadoPara: [
      "Unhas finas, frágeis ou que lascam com facilidade.",
      "Quem quer deixar crescer as unhas naturais.",
    ],
    cuidados: [
      "Não arranque o produto. A remoção deve ser feita na clínica, para não danificar a unha.",
      "Hidrate as cutículas com óleo regularmente.",
    ],
  },
  {
    slug: "pedicure-blindagem",
    categoria: "unhas",
    resumo: "Pedicure com camada de reforço para unhas dos pés mais resistentes.",
    oQueE: [
      "Junta os cuidados da pedicure tradicional à camada de reforço da blindagem. A cor dura mais tempo e a unha fica mais protegida.",
    ],
    comoDecorre: [
      "Banho de pés, corte, limagem e cutículas.",
      "Esfoliação e hidratação.",
      "Aplicação da camada de reforço e da cor.",
    ],
    cuidados: [
      "A remoção deve ser feita na clínica, para não fragilizar a unha.",
    ],
  },
  {
    slug: "manutencao-gel",
    categoria: "unhas",
    resumo: "Manutenção periódica das unhas de gel à medida que a unha cresce.",
    oQueE: [
      "À medida que a unha natural cresce, surge um espaço junto à cutícula e o equilíbrio da unha de gel altera-se. A manutenção preenche esse espaço, reequilibra a estrutura e renova a cor.",
      "Manter as unhas de gel em dia é o que garante que continuam bonitas e que a unha natural fica protegida.",
    ],
    comoDecorre: [
      "Avaliação do gel existente.",
      "Limagem e preparação da zona de crescimento.",
      "Preenchimento com gel e reequilíbrio da forma.",
      "Cor e acabamento.",
    ],
    cuidados: [
      "Marque a manutenção com regularidade. A clínica indica-lhe o intervalo adequado às suas unhas.",
      "Se uma unha levantar ou partir, não a arranque: marque uma reposição.",
    ],
    historia:
      "A tecnologia de cura com luz UV é usada em produtos para unhas pelo menos desde 1982. Em 2010 surgiram os vernizes de gel que curam com luz e se removem com mais facilidade, o que tornou o gel muito mais popular.",
  },
  {
    slug: "reposicao-gel",
    categoria: "unhas",
    resumo: "Remoção do gel antigo e aplicação de gel novo.",
    oQueE: [
      "Na reposição, o gel antigo é retirado e é aplicado gel novo. É indicada quando já passou demasiado tempo desde a última manutenção ou quando quer recomeçar a estrutura.",
    ],
    comoDecorre: [
      "Remoção cuidada do gel existente.",
      "Preparação da unha natural.",
      "Aplicação de gel novo, forma e cor.",
    ],
    cuidados: [
      "Mantenha as cutículas hidratadas com óleo.",
      "Use luvas com produtos de limpeza agressivos.",
    ],
  },
  {
    slug: "primeira-aplicacao-gel",
    categoria: "unhas",
    resumo: "A primeira vez com unhas de gel, sobre a unha natural.",
    oQueE: [
      "É o primeiro passo para quem quer unhas de gel. O gel é aplicado sobre a unha natural para criar uma estrutura resistente, com brilho e com acabamento natural.",
      "Na Carsill o foco é a naturalidade: unhas finas, elegantes e proporcionais às suas mãos.",
    ],
    comoDecorre: [
      "Conversa sobre a forma, o comprimento e a cor que procura.",
      "Preparação da unha e das cutículas.",
      "Aplicação do gel em camadas, com cura em luz própria.",
      "Forma final, cor e acabamento.",
    ],
    indicadoPara: [
      "Quem quer unhas bonitas durante semanas, sem lascar.",
      "Quem tem unhas frágeis e quer protegê-las.",
    ],
    cuidados: [
      "Volte para manutenção regularmente.",
      "Não arranque o gel: a remoção em casa pode danificar a unha natural.",
    ],
    perguntas: [
      { p: "O gel estraga a unha natural?", r: "Uma aplicação e uma remoção bem feitas, com a manutenção em dia, respeitam a unha natural. O que costuma danificar a unha é arrancar o gel ou deixar passar demasiado tempo entre manutenções." },
    ],
  },
  {
    slug: "extensao-gel",
    categoria: "unhas",
    resumo: "Alongamento da unha com gel, com forma e comprimento à medida.",
    oQueE: [
      "A extensão em gel permite aumentar o comprimento da unha e escolher a forma: amendoada, quadrada, oval, entre outras. Mesmo mais compridas, as unhas podem manter um aspeto natural.",
    ],
    comoDecorre: [
      "Escolha da forma e do comprimento.",
      "Preparação da unha natural.",
      "Construção da extensão com gel.",
      "Limagem final, cor e acabamento.",
    ],
    cuidados: [
      "Nos primeiros dias, habitue-se ao novo comprimento com cuidado.",
      "Faça a manutenção regularmente.",
    ],
  },
  {
    slug: "acrescimos",
    categoria: "unhas",
    resumo: "Francesinha ou nail design, como extra a qualquer serviço de unhas.",
    oQueE: [
      "Um toque final para personalizar as unhas: francesinha clássica ou um desenho discreto. Acrescenta-se a qualquer serviço de unhas.",
    ],
    comoDecorre: [
      "Escolhe o acabamento durante o serviço de unhas e ele é feito no final.",
    ],
  },

  // ---------------------------------------------------------------- FACIAIS
  {
    slug: "sobrancelhas",
    categoria: "faciais",
    resumo: "Design de sobrancelhas de acordo com os traços do seu rosto.",
    oQueE: [
      "As sobrancelhas emolduram o olhar. O design de sobrancelhas remove os pelos em excesso e define uma forma que respeita a sua estrutura natural e os traços do seu rosto.",
    ],
    comoDecorre: [
      "Análise do formato do rosto e das sobrancelhas.",
      "Marcação da forma ideal.",
      "Remoção dos pelos em excesso e acabamento.",
    ],
    cuidados: [
      "Evite maquilhagem e exposição solar intensa na zona nas primeiras horas.",
      "Deixe os pelos crescer entre sessões, para a forma poder ser mantida.",
    ],
    perguntas: [
      { p: "E se quiser sobrancelhas mais preenchidas?", r: "A henna e o brow lamination são bons complementos ao design." },
    ],
  },
  {
    slug: "brow-lamination",
    categoria: "faciais",
    resumo: "Sobrancelhas penteadas para cima, mais cheias e disciplinadas.",
    oQueE: [
      "O brow lamination reorganiza os pelos das sobrancelhas para que fiquem penteados na direção desejada, normalmente para cima. O efeito é umas sobrancelhas mais cheias, uniformes e fáceis de pentear.",
      "Não é tatuagem nem micropigmentação: trabalha apenas o pelo natural.",
    ],
    comoDecorre: [
      "Limpeza da zona.",
      "Aplicação dos produtos que tornam o pelo moldável, por etapas.",
      "Fixação da nova direção.",
      "Nutrição dos pelos e, se quiser, design e henna.",
    ],
    cuidados: [
      "Não molhe as sobrancelhas nas primeiras 24 horas.",
      "Penteie-as todos os dias com uma escovinha.",
    ],
    perguntas: [
      { p: "Tenho alergias ou pele sensível. Posso fazer?", r: "Avise na marcação. Pode ser feito um teste de sensibilidade antes do tratamento." },
    ],
  },
  {
    slug: "buco",
    categoria: "faciais",
    resumo: "Depilação rápida e cuidada do buço.",
    oQueE: [
      "Remoção dos pelos acima do lábio superior, com técnica adequada à pele delicada do rosto.",
    ],
    comoDecorre: [
      "Higienização da zona, depilação e aplicação de um produto calmante.",
    ],
    cuidados: [
      "Evite maquilhagem e exposição solar na zona durante algumas horas.",
    ],
  },
  {
    slug: "henna",
    categoria: "faciais",
    resumo: "Coloração natural das sobrancelhas, que preenche falhas e define a forma.",
    oQueE: [
      "A henna é um pigmento de origem vegetal que tinge o pelo e, temporariamente, a pele. Nas sobrancelhas preenche pequenas falhas e dá um efeito de sobrancelha mais definida e cheia.",
    ],
    comoDecorre: [
      "Design das sobrancelhas.",
      "Escolha do tom mais adequado ao seu cabelo e pele.",
      "Aplicação da henna, tempo de pausa e remoção.",
    ],
    cuidados: [
      "Evite molhar e esfregar a zona no próprio dia.",
      "Evite esfoliantes e produtos oleosos nas sobrancelhas para prolongar a cor.",
    ],
    historia:
      "A henna é usada há milhares de anos no Norte de África e no Médio Oriente. No Antigo Egito tingia cabelo, pele e unhas: a múmia de Ahmose-Henuttamehu, de cerca de 1574 a.C., tem o cabelo tingido de vermelho, provavelmente com henna. Em 2024, os rituais e práticas ligados à henna foram inscritos pela UNESCO na lista do Património Cultural Imaterial.",
  },
  {
    slug: "limpeza-pele",
    categoria: "faciais",
    resumo: "Limpeza profunda do rosto, adaptada ao seu tipo de pele.",
    oQueE: [
      "A limpeza de pele remove impurezas, células mortas e o excesso de oleosidade que a limpeza diária não alcança. A pele fica mais uniforme, luminosa e preparada para receber os cuidados de casa.",
      "Cada limpeza é adaptada ao tipo e às necessidades da sua pele. O preço é indicado como \"desde\" porque pode variar conforme o protocolo.",
    ],
    comoDecorre: [
      "Análise da pele.",
      "Desmaquilhagem e limpeza.",
      "Esfoliação.",
      "Extração de impurezas, quando indicada.",
      "Máscara adequada, hidratação e proteção.",
    ],
    cuidados: [
      "Use protetor solar nos dias seguintes.",
      "Evite maquilhagem pesada nas primeiras horas.",
      "Mantenha uma rotina de limpeza e hidratação em casa.",
    ],
    perguntas: [
      { p: "Com que frequência devo fazer?", r: "Depende do tipo de pele. Na consulta recebe uma recomendação para o seu caso." },
      { p: "E se tiver acne ativa ou uma condição de pele?", r: "Avise na marcação. Algumas situações devem ser acompanhadas por um dermatologista." },
    ],
  },

  // -------------------------------------------------------------- CORPORAIS
  {
    slug: "massagem-relaxante",
    categoria: "corporais",
    resumo: "Massagem de movimentos lentos e envolventes para relaxar corpo e mente.",
    oQueE: [
      "A massagem relaxante usa movimentos lentos, contínuos e envolventes para aliviar a tensão muscular do dia a dia e induzir um estado de calma.",
      "É um momento para desligar: sem pressa, num ambiente tranquilo.",
    ],
    comoDecorre: [
      "Breve conversa sobre zonas de tensão e preferências de pressão.",
      "Massagem com óleo, com pressão ajustada ao seu conforto.",
      "Alguns minutos de repouso no final.",
    ],
    cuidados: [
      "Beba água depois da sessão.",
      "Se puder, reserve o resto do dia para algo calmo.",
    ],
    historia:
      "Grande parte das técnicas da massagem clássica, como o deslizamento e o amassamento, foi organizada no século XIX. Em 1868 o holandês Johan Georg Mezger deu-lhes os nomes franceses que ainda hoje se usam.",
    perguntas: [
      { p: "Há casos em que não devo fazer massagem?", r: "Em caso de gravidez, problemas circulatórios, febre ou outra condição de saúde, avise na marcação e, em caso de dúvida, consulte o seu médico." },
    ],
  },
  {
    slug: "massagem-drenagem",
    categoria: "corporais",
    resumo: "Drenagem linfática: movimentos suaves e rítmicos que ajudam a sensação de leveza.",
    oQueE: [
      "A drenagem linfática manual é uma massagem de pressão leve e movimentos lentos e rítmicos, que seguem o sentido da circulação linfática.",
      "Muitas pessoas procuram-na pela sensação de leveza, sobretudo quando sentem as pernas pesadas ou inchadas.",
    ],
    comoDecorre: [
      "Conversa inicial sobre o que sente e o que procura.",
      "Manobras suaves e repetidas, começando pelas zonas de drenagem principais.",
      "Repouso no final.",
    ],
    cuidados: [
      "Beba água ao longo do dia.",
      "Para quem procura resultados mais visíveis, costuma recomendar-se um conjunto de sessões.",
    ],
    historia:
      "A técnica foi desenvolvida pelo casal dinamarquês Emil e Estrid Vodder, que começou a estudar o sistema linfático em 1932, na Riviera Francesa. Apresentaram o método em Paris, em 1936.",
    perguntas: [
      { p: "Substitui um tratamento médico?", r: "Não. A drenagem estética não trata doenças. Em caso de linfedema, problemas circulatórios, gravidez ou pós-operatório, deve ter indicação e acompanhamento médico." },
    ],
  },
  {
    slug: "massagem-modeladora",
    categoria: "corporais",
    resumo: "Massagem vigorosa com manobras rápidas, focada no contorno do corpo.",
    oQueE: [
      "A massagem modeladora usa manobras mais firmes e rápidas, trabalhadas nas zonas que mais a preocupam, como abdómen, coxas ou glúteos.",
      "Funciona melhor como parte de uma rotina com alimentação equilibrada e exercício, e não como solução isolada.",
    ],
    comoDecorre: [
      "Definição das zonas a trabalhar.",
      "Manobras de pressão firme e ritmo intenso.",
      "Finalização com movimentos mais suaves.",
    ],
    cuidados: [
      "Beba água depois da sessão.",
      "É normal sentir a zona sensível no próprio dia.",
    ],
    perguntas: [
      { p: "Quantas sessões são precisas?", r: "Depende de cada pessoa e do objetivo. O preço é \"desde\" porque há sessões avulsas e pacotes. Fale connosco para um plano à medida." },
    ],
  },
  {
    slug: "sessao-classica",
    categoria: "corporais",
    resumo: "Sessão de massagem clássica de corpo.",
    oQueE: [
      "Uma sessão de massagem clássica que combina técnicas de deslizamento e amassamento para soltar a tensão muscular. É indicada para quem quer cuidar do corpo com regularidade.",
    ],
    comoDecorre: [
      "Conversa sobre zonas de tensão e pressão preferida.",
      "Massagem de corpo.",
      "Repouso final.",
    ],
    cuidados: ["Beba água depois da sessão."],
  },
  {
    slug: "radiofrequencia",
    categoria: "corporais",
    resumo: "Tratamento com calor controlado que estimula a pele.",
    oQueE: [
      "A radiofrequência aquece de forma controlada as camadas mais profundas da pele. Esse calor estimula as fibras de colagénio, que dão firmeza à pele.",
      "Os resultados são graduais e variam de pessoa para pessoa. Normalmente é feita em várias sessões.",
    ],
    comoDecorre: [
      "Avaliação da zona a tratar.",
      "Aplicação de um gel condutor.",
      "Passagem do aparelho com movimentos contínuos. A sensação é de calor agradável.",
      "Limpeza e hidratação.",
    ],
    cuidados: [
      "Mantenha a pele hidratada.",
      "Siga o número de sessões recomendado para o seu caso.",
    ],
    historia:
      "A radiofrequência é usada em medicina há cerca de cem anos. Na estética é recente: o primeiro aparelho de radiofrequência para a pele do rosto foi aprovado nos Estados Unidos em 2002.",
    perguntas: [
      { p: "Quem não deve fazer?", r: "A radiofrequência não é indicada na gravidez, em quem tem pacemaker ou implantes metálicos na zona, nem sobre pele com lesões. Informe-nos sempre do seu historial de saúde." },
    ],
  },
];

export const conteudoPorSlug = (slug: string) => conteudos.find((c) => c.slug === slug);
