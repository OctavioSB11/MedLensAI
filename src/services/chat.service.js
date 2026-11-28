const axios = require('axios');
const { resolveChatCreds } = require('../config/env');
const {
  MEDICATIONS_DB,
  BIOMARKERS_DB,
  INTERACTION_RULES,
  GENERAL_TOPICS_DB
} = require('../data/medicalKnowledge');

const normalizeText = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const containsTerm = (normalizedText, term) => {
  const escaped = normalizeText(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return false;
  const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return regex.test(normalizedText);
};

const findMedicationsInText = (text) => {
  const norm = normalizeText(text);
  const found = [];
  for (const med of MEDICATIONS_DB) {
    if (med.aliases.some((alias) => containsTerm(norm, alias))) {
      found.push(med);
    }
  }
  return found;
};

const findBiomarkersInText = (text) => {
  const norm = normalizeText(text);
  const found = [];
  for (const bio of BIOMARKERS_DB) {
    if (bio.aliases.some((alias) => containsTerm(norm, alias))) {
      found.push(bio);
    }
  }
  return found;
};

const findDocMedicationMatch = (med, activeDocContext) => {
  if (!activeDocContext) return null;
  const meds = activeDocContext.medications || [];
  for (const dm of meds) {
    const dmNorm = normalizeText(dm.name);
    if (med.aliases.some((alias) => containsTerm(dmNorm, alias))) {
      return dm;
    }
  }
  return null;
};

const findDocBiomarkerMatch = (bio, activeDocContext) => {
  if (!activeDocContext) return null;
  const bios = activeDocContext.biomarkers || [];
  for (const db of bios) {
    const dbNorm = normalizeText(db.name);
    if (bio.aliases.some((alias) => containsTerm(dbNorm, alias))) {
      return db;
    }
  }
  return null;
};

const buildSystemPrompt = (activeDocContext, activeVisionContext) => {
  const docBlock = activeDocContext
    ? `DOCUMENTO ATIVO (Aba 1 - OCR):\n${JSON.stringify(activeDocContext)}`
    : 'Nenhum documento médico carregado na Aba 1 no momento.';

  const visionBlock = activeVisionContext
    ? `IMAGEM ANALISADA (Aba 2 - Visão 4.0):\n${JSON.stringify(activeVisionContext)}`
    : 'Nenhuma embalagem ou objeto analisado na Aba 2 no momento.';

  return `Você é a Dra. Clara (MedLens AI), uma assistente virtual de saúde, farmácia e acessibilidade do projeto integrador Microsoft AI-900.

DIRETRIZES DE COMPORTAMENTO:
1. Responda diretamente e especificamente à pergunta feita pelo usuário, em português do Brasil claro, acolhedor e sem jargões complexos.
2. NÃO repita o resumo completo da receita se o usuário perguntou sobre um medicamento específico, um efeito colateral, uma dúvida geral de saúde ou um exame — responda ao foco exato da pergunta e só cite dados da receita quando acrescentarem informação útil ao que foi perguntado.
3. Mantenha respostas objetivas (3 a 6 frases bem estruturadas, sem markdown pesado como asteriscos ou hashtags), pois o texto pode ser lido em voz alta pelo Azure Neural TTS.
4. Nunca dê diagnósticos definitivos nem mude a dose prescrita pelo médico; oriente confirmar condutas críticas com médico ou farmacêutico e alerte sobre sinais de emergência quando pertinente.
5. Se a pergunta não tiver nenhuma relação com saúde, medicamentos, exames, receitas, acessibilidade ou com os serviços do MedLens AI, recuse educadamente lembrando sua especialidade.

CONTEXTO ATUAL DO PACIENTE:
${docBlock}

${visionBlock}`;
};

const callAzureOpenAI = async (message, history, systemPrompt, cfg) => {
  const url = `${cfg.endpoint}/openai/deployments/${encodeURIComponent(cfg.deployment)}/chat/completions`;
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({
      role: h.role === 'assistant' || h.role === 'bot' ? 'assistant' : 'user',
      content: h.text
    })),
    { role: 'user', content: message }
  ];

  const { data } = await axios.post(
    url,
    {
      messages,
      temperature: 0.4,
      max_tokens: 450
    },
    {
      params: { 'api-version': cfg.apiVersion },
      headers: {
        'api-key': cfg.key,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    }
  );

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Resposta vazia do Azure OpenAI');
  return text;
};

const callOpenAICompatible = async (message, history, systemPrompt, cfg) => {
  const url = `${cfg.baseUrl}/chat/completions`;
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({
      role: h.role === 'assistant' || h.role === 'bot' ? 'assistant' : 'user',
      content: h.text
    })),
    { role: 'user', content: message }
  ];

  const { data } = await axios.post(
    url,
    {
      model: cfg.model,
      messages,
      temperature: 0.4,
      max_tokens: 450
    },
    {
      headers: {
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    }
  );

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Resposta vazia do provedor OpenAI');
  return text;
};

const callGeminiChat = async (message, history, systemPrompt, cfg) => {
  const modelsToTry = Array.from(new Set([cfg.model, 'gemini-2.5-flash', 'gemini-2.0-flash']));
  const contents = [
    ...history.map((h) => ({
      role: h.role === 'assistant' || h.role === 'bot' ? 'model' : 'user',
      parts: [{ text: h.text }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  let lastErr = null;
  for (const modelName of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(cfg.key)}`;

      const { data } = await axios.post(
        url,
        {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 450
          }
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { text, modelName };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Falha ao consultar Gemini');
};

/**
 * Extrai o termo médico principal de perguntas em linguagem natural em português
 */
const extractSearchTerm = (question) => {
  let cleaned = String(question || '').trim();

  const prefixes = [
    /^(oi|ola|olá|dra\.?|doutora|clara|por favor)[,!\s]+/i,
    /^(me\s+(explica|explicaria|fala|diga|diz)|pode\s+me\s+(explicar|dizer|falar)|gostaria\s+de\s+saber|quero\s+saber)\s+/i,
    /^(o\s+que\s+(e|é|significa|seria)|oq\s+(e|é)|para\s+que\s+(serve|servem|e\s+usado|é\s+usado)|pra\s+que\s+(serve|servem)|como\s+(funciona|tomar|usar|age)|quais\s+(sao|são)\s+os\s+(efeitos(\s+(colaterais|adversos|secundarios|secundários))?|riscos|cuidados|beneficios|benefícios)\s+(de|da|do)|quais\s+(as\s+)?(contraindicacoes|contraindicações|indicacoes|indicações)\s+(de|da|do)|qual\s+(a\s+funcao|a\s+função|o\s+efeito|a\s+dose|a\s+bula)\s+(de|da|do)|bula\s+(de|da|do)|fale\s+sobre|sobre\s+(o|a))\s+/i,
    /^(esse\s+tal\s+de|essa\s+tal\s+de|o\s+remedio|o\s+remédio|o\s+medicamento|a\s+medicacao|a\s+medicação|o\s+exame|a\s+doenca|a\s+doença)\s+/i,
    /^(o|a|os|as|um|uma|de|da|do|das|dos)\s+/i
  ];

  let prev;
  do {
    prev = cleaned;
    for (const rx of prefixes) {
      cleaned = cleaned.replace(rx, '').trim();
    }
  } while (cleaned !== prev);

  cleaned = cleaned
    .replace(/\s+(na minha receita|na receita|no exame|no meu exame|por favor|pra mim|para mim)\??!*$/i, '')
    .replace(/[?!.,;:]+$/g, '')
    .trim();

  return cleaned;
};

const isMedicalWikiResult = (title = '', description = '', extract = '') => {
  const combined = normalizeText(`${title} ${description} ${extract}`);
  const medicalSignals = [
    'medicamento',
    'farmaco',
    'farmaceutic',
    'composto quimico',
    'antimicotico',
    'antifungico',
    'antibiotic',
    'analgesic',
    'antipiretic',
    'anti-inflamatori',
    'antiinflamatori',
    'antihipertensiv',
    'anti-hipertensiv',
    'antidepressiv',
    'ansiolitic',
    'broncodilatador',
    'diuretico',
    'anti-histaminic',
    'corticoid',
    'hormonio',
    'vitamina',
    'doenca',
    'sindrome',
    'infeccao',
    'inflamacao',
    'tratamento',
    'clinica',
    'terapeutic',
    'sangue',
    'exame',
    'enzima',
    'proteina',
    'sintoma',
    'medico',
    'medicina',
    'saude',
    'patologia',
    'bacteri',
    'virus',
    'fungo',
    'principio ativo',
    'uso oral',
    'comprimido',
    'pressao arterial',
    'colesterol',
    'diabetes',
    'glicemia',
    'organismo'
  ];

  return medicalSignals.some((sig) => combined.includes(sig));
};

const shortenToClearSentences = (text, maxSentences = 3) => {
  const clean = String(text || '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return '';
  const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
  return sentences.slice(0, maxSentences).join(' ').trim();
};

const fetchWikipediaMedicalSummary = async (term) => {
  if (!term || term.length < 3) return null;

  const capitalizedTerm = term.charAt(0).toUpperCase() + term.slice(1);

  const trySummaryByTitle = async (pageTitle) => {
    const url = `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'MedLensAI/1.0 (AI-900 Educational Health Assistant)' },
      timeout: 8000
    });
    if (data && data.type !== 'disambiguation' && data.extract) {
      return data;
    }
    return null;
  };

  try {
    // 1. Tentativa direta pelo termo capitalizado (evita redirecionamento 301)
    try {
      const direct = await trySummaryByTitle(capitalizedTerm);
      if (direct && isMedicalWikiResult(direct.title, direct.description, direct.extract)) {
        return direct;
      }
    } catch {
      // Continua para pesquisa
    }

    // 2. Busca na Wikipedia PT priorizando contexto de saúde/medicamento
    const searchQueries = [term, `${term} medicamento`, `${term} medicina`];
    for (const q of searchQueries) {
      const { data: searchData } = await axios.get('https://pt.wikipedia.org/w/api.php', {
        params: {
          action: 'query',
          list: 'search',
          srsearch: q,
          srlimit: 3,
          format: 'json',
          utf8: 1
        },
        headers: { 'User-Agent': 'MedLensAI/1.0 (AI-900 Educational Health Assistant)' },
        timeout: 8000
      });

      const hits = searchData?.query?.search || [];
      for (const hit of hits) {
        try {
          const summary = await trySummaryByTitle(hit.title);
          if (summary && isMedicalWikiResult(summary.title, summary.description, summary.extract)) {
            return summary;
          }
        } catch {
          // Tenta próximo resultado
        }
      }
    }
  } catch (err) {
    console.warn('Falha na consulta Wikipedia PT:', err.message);
  }

  return null;
};

const detectMedicationSubIntent = (normQuestion) => {
  if (/(efeito|colateral|reac|faz mal|da sono|sono|engorda|tontura|enjoo|nausea|alergia)/.test(normQuestion)) {
    return 'sideEffects';
  }
  if (/(como tomar|como usar|que horas|horario|jejum|antes ou depois|com comida|com leite|com agua|dose|posologia|quantos dias|vezes ao dia)/.test(normQuestion)) {
    return 'howToTake';
  }
  if (/(contraindicac|risco|cuidado|quem nao pode|nao pode tomar|gravida|gestante|alcool|beber|idoso|problema no|rim|figado)/.test(normQuestion)) {
    return 'warnings';
  }
  return 'whatItIs';
};

const formatMedicationReply = (med, subIntent, activeDocContext) => {
  const parts = [];

  if (subIntent === 'sideEffects') {
    parts.push(`Sobre os efeitos colaterais de ${med.canonicalName}: ${med.sideEffects}`);
    parts.push(`Cuidados importantes: ${med.warnings}`);
  } else if (subIntent === 'howToTake') {
    parts.push(`Sobre como tomar ${med.canonicalName}: ${med.howToTake}`);
  } else if (subIntent === 'warnings') {
    parts.push(`Cuidados e contraindicações de ${med.canonicalName}: ${med.warnings}`);
  } else {
    parts.push(`${med.canonicalName} (${med.therapeuticClass}): ${med.whatItIs}`);
    parts.push(med.howToTake);
  }

  const docMatch = findDocMedicationMatch(med, activeDocContext);
  if (docMatch) {
    parts.push(
      `Na sua receita ativa, ele aparece assim: ${docMatch.name} — ${docMatch.dose} (${docMatch.schedule}).`
    );
  }

  return parts.join(' ');
};

const isFollowUpQuestion = (normQuestion) => {
  return /(efeito|colateral|reac|como tomar|como usar|que horas|horario|jejum|dose|posologia|cuidado|contraindicac|alcool|beber|da sono|faz mal|engorda|gravida|idoso|serve para|pra que serve|ele|ela|esse remedio|esse medicamento|esse exame|isso|disso|nisso|tambem)/.test(
    normQuestion
  );
};

const resolveTopicFromHistory = (history = []) => {
  for (let i = history.length - 1; i >= 0; i--) {
    const entry = history[i];
    if (!entry?.text) continue;
    const meds = findMedicationsInText(entry.text);
    if (meds.length > 0) {
      return { type: 'medication', item: meds[0] };
    }
    const bios = findBiomarkersInText(entry.text);
    if (bios.length > 0) {
      return { type: 'biomarker', item: bios[0] };
    }
    const wikiMatch = entry.text.match(/^Sobre ([^:]{2,50}):/i);
    if (wikiMatch) {
      return { type: 'wiki', term: wikiMatch[1].trim() };
    }
  }
  return null;
};

const handleActiveDocumentQuestion = (normQuestion, activeDocContext, activeVisionContext) => {
  // Pergunta sobre a imagem analisada na Aba 2 (Lente Visual)
  if (
    activeVisionContext &&
    /(escaneei|lente|aba 2|caixa|embalagem|foto que tirei|imagem que enviei|audiodescricao|o que esta na minha frente)/.test(
      normQuestion
    )
  ) {
    return `Na Lente de Acessibilidade Visual, analisamos: ${activeVisionContext.description || activeVisionContext.extractedText || 'imagem sem texto detalhado.'}`;
  }

  if (!activeDocContext) return null;

  // Pergunta sobre medicamento específico por ordem ("primeiro remédio", "segundo medicamento")
  const ordinalMap = [
    { rx: /(primeiro|1o|item 1)\s+(remedio|medicamento|item)/, idx: 0 },
    { rx: /(segundo|2o|item 2)\s+(remedio|medicamento|item)/, idx: 1 },
    { rx: /(terceiro|3o|item 3)\s+(remedio|medicamento|item)/, idx: 2 }
  ];
  for (const ord of ordinalMap) {
    if (ord.rx.test(normQuestion) && activeDocContext.medications?.[ord.idx]) {
      const targetMed = activeDocContext.medications[ord.idx];
      const known = findMedicationsInText(targetMed.name)[0];
      const extraInfo = known ? ` ${known.whatItIs}` : '';
      return `O ${ord.idx + 1}º item da sua receita é ${targetMed.name}: tomar ${targetMed.dose} (${targetMed.schedule}).${extraInfo}`;
    }
  }

  // Pergunta explícita sobre horários / posologia da receita ativa
  if (
    /(horario|horarios|que horas|cronograma|posologia)/.test(normQuestion) &&
    activeDocContext.medications?.length > 0
  ) {
    const list = activeDocContext.medications
      .map((m) => `${m.name}: ${m.dose} (${m.schedule})`)
      .join('; ');
    return `Pelos dados extraídos de "${activeDocContext.title}", os horários e orientações são: ${list}. Confirme sempre na receita física.`;
  }

  // Pergunta explícita sobre alertas do documento ativo
  if (
    /(alerta|alertas|aviso|avisos)/.test(normQuestion) &&
    /(receita|exame|documento|bula)/.test(normQuestion) &&
    activeDocContext.alerts?.length > 0
  ) {
    return `Os alertas principais do documento "${activeDocContext.title}" são: ${activeDocContext.alerts.join(' ')}`;
  }

  // Pergunta explícita sobre resultados de exame alterado/normal
  if (
    activeDocContext.biomarkers?.length > 0 &&
    /(meu exame|no exame|alterado|alteracoes|normal|laudo|resultado)/.test(normQuestion)
  ) {
    const attention = activeDocContext.biomarkers.filter((b) => b.status !== 'normal');
    const normal = activeDocContext.biomarkers.filter((b) => b.status === 'normal');
    const parts = [];
    if (attention.length > 0) {
      parts.push(
        `Pontos de atenção no exame: ${attention
          .map((b) => `${b.name} em ${b.value} (referência ${b.reference}) — ${b.explanation}`)
          .join(' ')}`
      );
    }
    if (normal.length > 0) {
      parts.push(`Indicadores dentro do esperado: ${normal.map((b) => `${b.name} (${b.value})`).join(', ')}.`);
    }
    return parts.join(' ');
  }

  // Pergunta explícita pedindo resumo ou lista de itens da receita/documento carregado
  if (
    /(minha receita|na receita|essa receita|esse documento|meu documento|o documento|resuma|resumo da|quais remedios|quais medicamentos|lista de remedios|o que tem na)/.test(
      normQuestion
    )
  ) {
    if (activeDocContext.medications?.length > 0) {
      const medsText = activeDocContext.medications
        .map((m) => `${m.name} (${m.dose}, ${m.schedule})`)
        .join('; ');
      return `No documento "${activeDocContext.title}" identificamos: ${medsText}. Se quiser saber para que serve ou os efeitos colaterais de qualquer um deles, basta perguntar pelo nome do remédio!`;
    }
    return `Resumo do documento "${activeDocContext.title}": ${activeDocContext.simpleSummary}`;
  }

  return null;
};

const evaluateInteractions = (meds, normQuestion, activeDocContext) => {
  let targetMeds = [...meds];

  // Se o usuário perguntou "posso tomar os remédios da minha receita juntos?", busca os da receita
  if (
    targetMeds.length < 2 &&
    activeDocContext?.medications?.length >= 2 &&
    /(juntos|mesmo dia|mesma hora|combinar|interacao|receita)/.test(normQuestion)
  ) {
    const fromDoc = activeDocContext.medications.flatMap((dm) => findMedicationsInText(dm.name));
    if (fromDoc.length >= 2) targetMeds = fromDoc;
  }

  const groups = new Set(targetMeds.flatMap((m) => m.groups));
  const messages = [];

  if (/(alcool|cerveja|vinho|beber)/.test(normQuestion)) {
    const hasBan = targetMeds.some((m) => m.groups.includes('alcohol_ban'));
    if (hasBan) {
      messages.push(
        `ATENÇÃO: ${targetMeds.map((m) => m.canonicalName).join(' / ')} NÃO deve ser combinado com bebidas alcoólicas por risco de reação grave ou sedação intensa.`
      );
    } else {
      messages.push(
        `Evite bebidas alcoólicas durante o uso de ${targetMeds.map((m) => m.canonicalName).join(' e ')}, pois o álcool pode irritar o estômago, sobrecarregar o fígado ou alterar a pressão.`
      );
    }
  }

  for (const rule of INTERACTION_RULES) {
    if (rule.match(groups, targetMeds)) {
      messages.push(`${rule.severity}: ${rule.message}`);
    }
  }

  if (messages.length > 0) {
    return messages.join(' ');
  }

  if (targetMeds.length >= 2) {
    const names = targetMeds.map((m) => m.canonicalName).join(' e ');
    return `Entre ${names} não há uma interação perigosa clássica direta conhecida na rotina usual, desde que tomados exatamente nas doses e horários prescritos pelo médico. Caso note qualquer mal-estar novo, tontura ou dor de estômago, avise seu médico ou farmacêutico.`;
  }

  return null;
};

const isOutOfDomainQuestion = (normQuestion) => {
  const healthTerms = /(remedio|medicamento|receita|exame|bula|saude|medico|hospital|farmacia|sintoma|dor|febre|pressao|glicose|colesterol|sangue|coracao|rim|figado|estomago|garganta|tosse|alergia|sono|ansiedade|insulina|antibiotic|analgesic|dose|comprimido|capsula|gota|efeito|colateral|tomar|beber|alcool|idoso|visao|acessibilidade|medlens|azure|ai-900|clara)/;
  if (healthTerms.test(normQuestion)) return false;

  const clearlyOffTopic = /(futebol|placar|jogo|campeonato|receita de bolo|bolo de chocolate|pizza|politica|eleicao|presidente|capital da|programacao|codigo python|javascript|bitcoin|cotacao do dolar|filme|novela|musica)/;
  return clearlyOffTopic.test(normQuestion);
};

async function runHybridClinicalEngine(message, history, activeDocContext, activeVisionContext) {
  const norm = normalizeText(message);

  // 1. Saudações, agradecimentos e identidade da assistente
  if (
    /^(oi|ola|bom dia|boa tarde|boa noite|e ai|hey|tudo bem|como vai|obrigado|obrigada|valeu|muito obrigado)[!.\s]*$/.test(
      norm
    ) ||
    /(quem e voce|o que voce faz|como funciona|como voce pode ajudar|qual seu nome)/.test(norm)
  ) {
    if (/^(obrigado|obrigada|valeu|muito obrigado)/.test(norm)) {
      return {
        reply:
          'Por nada! Sempre que precisar entender um medicamento, resultado de exame ou organizar seus horários com segurança, estou por aqui.',
        provider: 'Motor Clínico MedLens',
        intent: 'gratitude'
      };
    }

    const docHint = activeDocContext
      ? ` Vi que você já carregou "${activeDocContext.title}", mas você também pode perguntar sobre qualquer outro medicamento, efeito colateral ou exame.`
      : ' Você pode me perguntar sobre qualquer medicamento, efeito colateral, exame de sangue, ou enviar uma receita na Aba 1.';
    return {
      reply: `Olá! Eu sou a Dra. Clara, assistente de saúde acessível do MedLens AI.${docHint} Como posso te ajudar agora?`,
      provider: 'Motor Clínico MedLens',
      intent: 'greeting'
    };
  }

  // 2. Identifica medicamentos/exames na pergunta atual
  const medsFound = findMedicationsInText(norm);
  const biomarkersFound = findBiomarkersInText(norm);

  // 3. Checa se é pergunta sobre interação entre múltiplos medicamentos (ou remédio + álcool)
  const asksInteraction =
    medsFound.length >= 2 ||
    (medsFound.length >= 1 && /(alcool|cerveja|vinho|beber)/.test(norm)) ||
    /(interacao|misturar|tomar junto|ao mesmo tempo|combinar)/.test(norm);

  if (asksInteraction) {
    const interactionReply = evaluateInteractions(medsFound, norm, activeDocContext);
    if (interactionReply) {
      return {
        reply: interactionReply,
        provider: 'Motor Clínico MedLens (Interações)',
        intent: 'drug_interaction'
      };
    }
  }

  // 4. Se a pergunta cita um medicamento específico (ex: "o que é dipirona?"), responde sobre ELE antes de qualquer resumo geral!
  if (medsFound.length === 1) {
    const subIntent = detectMedicationSubIntent(norm);
    return {
      reply: formatMedicationReply(medsFound[0], subIntent, activeDocContext),
      provider: 'Base Farmacológica MedLens',
      intent: `medication_${subIntent}`
    };
  }

  // 5. Se a pergunta cita um marcador de exame específico (ex: "o que é TGO?", "o que significa creatinina?")
  if (biomarkersFound.length > 0) {
    const bio = biomarkersFound[0];
    const docMatch = findDocBiomarkerMatch(bio, activeDocContext);
    const extra = docMatch
      ? ` No seu exame carregado, o resultado foi ${docMatch.value} (referência: ${docMatch.reference}).`
      : '';
    return {
      reply: `${bio.name}: ${bio.explanation} ${bio.tips}${extra}`,
      provider: 'Base Clínica de Exames MedLens',
      intent: 'biomarker_lookup'
    };
  }

  // 6. Perguntas diretas sobre o documento ativo (Aba 1) ou imagem escaneada (Aba 2)
  const docReply = handleActiveDocumentQuestion(norm, activeDocContext, activeVisionContext);
  if (docReply) {
    return {
      reply: docReply,
      provider: 'Contexto do Documento Ativo',
      intent: 'active_document_qa'
    };
  }

  // 7. Pergunta de continuação (ex: usuário perguntou de Dipirona antes e agora diz "e quais os efeitos colaterais?")
  if (isFollowUpQuestion(norm)) {
    const prevTopic = resolveTopicFromHistory(history);
    if (prevTopic?.type === 'medication') {
      const subIntent = detectMedicationSubIntent(norm);
      return {
        reply: formatMedicationReply(prevTopic.item, subIntent, activeDocContext),
        provider: 'Base Farmacológica MedLens (Contexto)',
        intent: `followup_medication_${subIntent}`
      };
    }
    if (prevTopic?.type === 'biomarker') {
      const bio = prevTopic.item;
      return {
        reply: `Sobre ${bio.name}: ${bio.explanation} ${bio.tips}`,
        provider: 'Base Clínica de Exames MedLens (Contexto)',
        intent: 'followup_biomarker'
      };
    }
    if (prevTopic?.type === 'wiki') {
      const wikiFollowUp = await fetchWikipediaMedicalSummary(prevTopic.term);
      if (wikiFollowUp?.extract) {
        const subIntent = detectMedicationSubIntent(norm);
        const adviceByIntent =
          subIntent === 'sideEffects'
            ? 'Para detalhes completos de efeitos colaterais específicos, consulte a bula oficial do produto ou seu farmacêutico, pois reações variam conforme a dose e o histórico do paciente.'
            : subIntent === 'howToTake'
            ? 'A dose exata e os horários devem seguir rigorosamente a receita médica ou a bula.'
            : 'Consulte sempre seu médico ou farmacêutico para orientações individuais.';
        return {
          reply: `Sobre ${wikiFollowUp.title}: ${shortenToClearSentences(wikiFollowUp.extract, 3)} ${adviceByIntent}`,
          provider: 'Base Clínica + Wikipedia PT Saúde (Contexto)',
          intent: 'followup_wiki'
        };
      }
    }
  }

  // 8. Tópicos gerais de saúde, cuidados, sintomas e acessibilidade
  for (const topic of GENERAL_TOPICS_DB) {
    if (topic.keywords.some((kw) => containsTerm(norm, kw))) {
      return {
        reply: topic.reply,
        provider: 'Base Clínica de Cuidados MedLens',
        intent: 'general_health_topic'
      };
    }
  }

  // 9. Filtro educado de escopo antes de ir para pesquisa enciclopédica
  if (isOutOfDomainQuestion(norm)) {
    return {
      reply:
        'Eu sou a Dra. Clara, assistente focada em saúde, medicamentos, interpretação acessível de receitas e exames laboratoriais. Se quiser tirar alguma dúvida sobre um remédio, sintoma ou documento médico, estou à disposição!',
      provider: 'Motor Clínico MedLens',
      intent: 'out_of_scope'
    };
  }

  // 10. Consulta ao vivo na Enciclopédia Médica (Wikipedia PT REST API) para qualquer outro fármaco/termo clínico!
  const searchTerm = extractSearchTerm(message);
  if (searchTerm && searchTerm.length >= 3) {
    const wikiData = await fetchWikipediaMedicalSummary(searchTerm);
    if (wikiData && wikiData.extract) {
      const shortExtract = shortenToClearSentences(wikiData.extract, 3);
      let extraDocNote = '';
      if (
        activeDocContext?.extractedText &&
        containsTerm(normalizeText(activeDocContext.extractedText), searchTerm)
      ) {
        extraDocNote = ` Notei que "${searchTerm}" também aparece no texto do documento que você carregou na Aba 1.`;
      }
      return {
        reply: `Sobre ${wikiData.title}: ${shortExtract}${extraDocNote} Lembre-se de sempre confirmar doses, indicações e possíveis interações com seu médico ou farmacêutico.`,
        provider: 'Base Clínica + Wikipedia PT Saúde',
        intent: 'medical_encyclopedia_lookup',
        sources: wikiData.content_urls?.desktop?.page ? [wikiData.content_urls.desktop.page] : []
      };
    }
  }

  // 11. Resposta orientativa específica (sem despejar o resumo da receita repetidamente!)
  return {
    reply:
      'Não encontrei informações clínicas suficientes sobre esse termo exato na base rápida. Tente me perguntar informando o nome completo do medicamento, exame ou sintoma — por exemplo: "Para que serve Omeprazol?", "Quais os efeitos colaterais da Amoxicilina?", "O que significa TGO alto?" ou "Como organizar os horários da minha receita?".',
    provider: 'Motor Clínico MedLens',
    intent: 'clarification_needed'
  };
}

const generateChatReply = async ({
  message,
  history = [],
  activeDocContext = null,
  activeVisionContext = null,
  customCreds = {}
}) => {
  const cleanMessage = String(message || '').trim();
  if (!cleanMessage) {
    const error = new Error('O campo "message" é obrigatório para conversar com a assistente.');
    error.status = 400;
    throw error;
  }

  const normalizedHistory = Array.isArray(history)
    ? history
        .filter((h) => h && typeof h.text === 'string' && h.text.trim())
        .slice(-10)
    : [];

  const creds = resolveChatCreds(customCreds);
  const systemPrompt = buildSystemPrompt(activeDocContext, activeVisionContext);

  // 1. Azure OpenAI (Carga de trabalho Generativa oficial Microsoft AI-900)
  if (creds.azureOpenAi.configured) {
    try {
      const reply = await callAzureOpenAI(
        cleanMessage,
        normalizedHistory,
        systemPrompt,
        creds.azureOpenAi
      );
      return {
        reply,
        provider: `Azure OpenAI (${creds.azureOpenAi.deployment})`,
        intent: 'llm_azure_openai'
      };
    } catch (err) {
      console.warn('Falha no Azure OpenAI, tentando próximo provedor:', err.message);
    }
  }

  // 2. Google Gemini (se configurado no .env ou no Painel AI-900)
  if (creds.gemini.configured) {
    try {
      const { text, modelName } = await callGeminiChat(
        cleanMessage,
        normalizedHistory,
        systemPrompt,
        creds.gemini
      );
      return {
        reply: text,
        provider: `Google Gemini (${modelName})`,
        intent: 'llm_gemini'
      };
    } catch (err) {
      console.warn('Falha no Gemini, acionando Motor Clínico Híbrido:', err.message);
    }
  }

  // 3. OpenAI / Groq compatível (se configurado no .env)
  if (creds.openai.configured) {
    try {
      const reply = await callOpenAICompatible(
        cleanMessage,
        normalizedHistory,
        systemPrompt,
        creds.openai
      );
      return {
        reply,
        provider: `LLM (${creds.openai.model})`,
        intent: 'llm_openai'
      };
    } catch (err) {
      console.warn('Falha no provedor OpenAI, acionando Motor Clínico Híbrido:', err.message);
    }
  }

  // 4. Motor Clínico Híbrido + Enciclopédia Médica PT-BR (Sempre disponível sem precisar de chave LLM!)
  return await runHybridClinicalEngine(
    cleanMessage,
    normalizedHistory,
    activeDocContext,
    activeVisionContext
  );
};

module.exports = {
  generateChatReply
};
