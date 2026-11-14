/* ==========================================================================
   MOTOR DE EXTRAÇÃO CLÍNICA DE RECEITAS/EXAMES & PRESETS (CLINICALPARSER.JS)
   ========================================================================== */

function parseClinicalTextLocally(text) {
  const clean = (text || '').trim();
  if (!clean) {
    return {
      title: 'Imagem Sem Texto Detectado',
      simpleSummary:
        'Não foi possível identificar texto legível nesta imagem. Por favor, verifique se a foto da receita ou documento está bem iluminada e em foco.',
      extractedText: '',
      alerts: [
        'Tente aproximar a câmera do texto da receita médica ou enviar uma imagem com maior nitidez.'
      ],
      medications: [],
      biomarkers: []
    };
  }

  const rawLines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  let patientLine = '';
  let doctorLine = '';
  for (const line of rawLines) {
    if (!patientLine && /(paciente|nome\s*:|sr\(a\)|usu[aá]rio)/i.test(line)) {
      patientLine = line.replace(/^(paciente|nome)\s*[:.-]?\s*/i, '').trim();
    }
    if (!doctorLine && /(\bdr\.?\b|\bdra\.?\b|\bcrm\b|m[eé]dico)/i.test(line)) {
      doctorLine = line.trim();
    }
  }

  const isExam =
    /(hemograma|glicose|colesterol|creatinina|triglic|leuc[oó]citos|plaquetas|refer[eê]ncia|mg\/dl|g\/dl|laudo)/i.test(
      clean
    );

  const medications = [];
  const biomarkers = [];
  const alerts = [];

  const medLineRegex =
    /(\d+\s*(mg|ml|mcg|g|ui|%|gotas|cp|comp|c[aá]ps|comprimido|ampola|frasco|caixa|cx))|(^\s*\d+\s*[\)\.\-]\s*[A-Za-zÀ-ÿ])|(dipirona|amoxicilina|losartana|paracetamol|ibuprofeno|omeprazol|azitromicina|sinvastatina|metformina|atenolol|enalapril|prednisona|loratadina|nimesulida|diclofenaco|cefalexina|clonazepam|sertralina|fluoxetina|insulina|xarope|pomada|col[ií]rio)/i;
  const instructionRegex =
    /\b(tomar|usar|aplicar|ingerir|pingar|diluir|via\s+oral|uso\s+oral|uso\s+cont[ií]nuo|uso\s+interno|uso\s+externo|comprimido|c[aá]psula|gota|colher|cada\s+\d+|de\s+\d+\s*em\s*\d+|\d+\/\d+\s*h|\d+\s*x\s*ao\s*dia|manh[aã]|tarde|noite|jejum|dor|febre|dias)\b/i;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (
      /(receitu[aá]rio|hospital|cl[ií]nica|prefeitura|secretaria|endere[çc]o|telefone|cnpj|assinatura|data\s*:)/i.test(
        line
      ) &&
      !medLineRegex.test(line)
    ) {
      continue;
    }

    if (medLineRegex.test(line)) {
      const medName = line
        .replace(/^[\d\)\.\-\*]+\s*/, '')
        .replace(/_{2,}|\.{3,}|-{3,}/g, ' ')
        .trim();
      let doseInfo = 'Conforme prescrição na receita';
      let scheduleInfo = 'Seguir orientação médica';
      let periodBadge = '💊 Uso Prescrito';

      const nextLine = rawLines[i + 1] || '';
      let combinedContext = line;
      if (nextLine && instructionRegex.test(nextLine) && !/^\s*\d+\s*[\)\.\-]/.test(nextLine)) {
        doseInfo = nextLine;
        combinedContext = `${line} — ${nextLine}`;
        i++;
      } else if (instructionRegex.test(line)) {
        doseInfo = line;
      }

      if (/8\s*(em|\/)\s*8|a\s*cada\s*8/i.test(combinedContext)) {
        periodBadge = '🔄 8 em 8 horas';
        scheduleInfo = 'Sugestão: 08:00 • 16:00 • 00:00';
      } else if (/12\s*(em|\/)\s*12|a\s*cada\s*12|2\s*x\s*ao\s*dia|duas\s*vezes/i.test(combinedContext)) {
        periodBadge = '🌗 12 em 12 horas';
        scheduleInfo = 'Sugestão: 08:00 e 20:00';
      } else if (/6\s*(em|\/)\s*6|a\s*cada\s*6|4\s*x\s*ao\s*dia/i.test(combinedContext)) {
        periodBadge = '⏱️ 6 em 6 horas';
        scheduleInfo = 'Sugestão: 06:00 • 12:00 • 18:00 • 00:00';
      } else if (/manh[aã]|jejum/i.test(combinedContext)) {
        periodBadge = '☀️ Pela Manhã';
        scheduleInfo = 'Sugestão: 08:00 da manhã';
      } else if (/noite|dormir|deitar/i.test(combinedContext)) {
        periodBadge = '🌙 À Noite';
        scheduleInfo = 'Sugestão: 21:00 / Antes de dormir';
      } else if (/dor|febre|necess[aá]rio/i.test(combinedContext)) {
        periodBadge = '🆘 Se necessário';
        scheduleInfo = 'Somente em caso de dor ou febre';
      } else if (/1\s*x\s*ao\s*dia|uma\s*vez\s*ao\s*dia|uso\s*cont[ií]nuo/i.test(combinedContext)) {
        periodBadge = '📅 1x ao Dia';
        scheduleInfo = '1 vez ao dia no mesmo horário';
      }

      medications.push({
        name: medName.slice(0, 75),
        period: periodBadge,
        dose: doseInfo,
        purpose: `Informação da receita: "${combinedContext}"`,
        schedule: scheduleInfo
      });
    }
  }

  if (!isExam && medications.length === 0 && rawLines.length > 0) {
    rawLines.slice(0, 6).forEach((l, idx) => {
      medications.push({
        name: `Item ${idx + 1}: ${l.slice(0, 60)}`,
        period: '📋 Texto Lido da Receita',
        dose: l,
        purpose: 'Informação extraída diretamente da imagem enviada.',
        schedule: 'Conferir horário com o médico/farmacêutico'
      });
    });
  }

  const title = isExam ? 'Exame Laboratorial Analisado' : 'Receita Médica Analisada';
  const summaryParts = [];

  if (patientLine) summaryParts.push(`Paciente identificado: ${patientLine}.`);
  if (doctorLine) summaryParts.push(`Prescrição / Profissional: ${doctorLine}.`);

  if (medications.length > 0) {
    const medsSpoken = medications
      .map((m, idx) => `Item ${idx + 1}: ${m.name}. Instrução: ${m.dose}`)
      .join('. ');
    summaryParts.push(`Identificamos na receita as seguintes informações: ${medsSpoken}.`);
  } else {
    summaryParts.push(`Conteúdo lido na imagem: ${rawLines.join('. ')}.`);
  }

  alerts.push('Confirme sempre a miligramagem e os intervalos de horário descritos na receita original.');
  if (
    /(antibi[oó]tico|amoxicilina|azitromicina|cefalexina)/i.test(clean)
  ) {
    alerts.push(
      'Atenção: Antibióticos devem ser tomados até o último dia prescrito, respeitando rigorosamente os horários.'
    );
  }

  return {
    title,
    simpleSummary: summaryParts.join(' '),
    extractedText: clean,
    alerts,
    medications,
    biomarkers
  };
}

const CLINICAL_PRESETS = {
  receita: {
    title: 'Receita Médica — Clínica Médica & Cardiologia',
    simpleSummary:
      'Esta receita contém 3 medicamentos prescritos pelo Dr. Henrique Almeida. O primeiro é a Losartana de 50 miligramas para controlar a pressão arterial todos os dias pela manhã. O segundo é o antibiótico Amoxicilina de 500 miligramas, que deve ser tomado de 8 em 8 horas durante 7 dias completos. O terceiro é a Dipirona de 500 miligramas apenas se você sentir dor ou febre.',
    extractedText: `HOSPITAL & CLÍNICA VIDA SAUDÁVEL - CRM-SP 148.920
Paciente: Maria Helena Oliveira (68 anos)   Data: 14/11/2026

USO ORAL:
1) Losartana Potássica 50mg ---------------- Uso Contínuo
   Tomar 1 (um) comprimido via oral às 08:00 da manhã todos os dias.

2) Amoxicilina 500mg ----------------------- 21 Cápsulas
   Tomar 1 (uma) cápsula via oral a cada 8 horas (08:00, 16:00 e 00:00) por 7 dias.

3) Dipirona Monoidratada 500mg ------------- 1 Caixa
   Tomar 1 comprimido até de 6 em 6 horas somente em caso de dor ou febre (>37,8°C).

Dr. Henrique S. Almeida - Cardiologia`,
    alerts: [
      'Não interrompa a Amoxicilina antes de completar os 7 dias, mesmo que já se sinta melhor.',
      'A Losartana é de uso diário contínuo para manter sua pressão segura; tome com água pela manhã.',
      'A Dipirona só deve ser tomada se houver dor ou febre.'
    ],
    medications: [
      {
        name: 'Losartana Potássica 50mg',
        period: '☀️ Manhã (Diário)',
        dose: '1 comprimido via oral',
        purpose: 'Controla a pressão arterial (hipertensão) e protege o coração.',
        schedule: 'Todos os dias às 08:00'
      },
      {
        name: 'Amoxicilina 500mg',
        period: '🔄 8 em 8 horas (7 dias)',
        dose: '1 cápsula via oral',
        purpose: 'Antibiótico para tratar infecção bacteriana.',
        schedule: '08:00 • 16:00 • 00:00'
      },
      {
        name: 'Dipirona 500mg',
        period: '🆘 Se necessário',
        dose: '1 comprimido se dor/febre',
        purpose: 'Alívio de dores no corpo ou febre acima de 37,8 graus.',
        schedule: 'Apenas se houver sintomas'
      }
    ],
    biomarkers: []
  },

  exame: {
    title: 'Resultado de Exame Laboratorial — Hemograma & Metabolismo',
    simpleSummary:
      'Seus exames de sangue mostram que sua Hemoglobina e seus Rins (Creatinina) estão ótimos e dentro do esperado. Porém, a Glicose em jejum ficou em 118 miligramas por decilitro e o Colesterol LDL em 142, valores que pedem atenção com açúcares, massas e caminhadas leves, conforme orientação médica.',
    extractedText: `LABORATÓRIO DIAGNÓSTICO PRECISO - LAUDO OFICIAL
Paciente: Carlos Eduardo Santos | Coleta: 12/11/2026

EXAME                     RESULTADO      UNIDADE     VALOR DE REFERÊNCIA
-------------------------------------------------------------------------
Hemoglobina               14.2           g/dL        13.0 a 17.0 g/dL
Glicose em Jejum          118            mg/dL       70 a 99 mg/dL
Colesterol LDL            142            mg/dL       Desejável < 130 mg/dL
Colesterol HDL (Bom)      54             mg/dL       Superior a 40 mg/dL
Creatinina Sérica         0.92           mg/dL       0.70 a 1.20 mg/dL`,
    alerts: [
      'A Glicose em jejum (118 mg/dL) está levemente acima da faixa normal (até 99 mg/dL). Vale mostrar ao médico para prevenir diabetes.',
      'Seus índices de anemia (Hemoglobina) e função renal (Creatinina) estão excelentes!'
    ],
    medications: [],
    biomarkers: [
      {
        name: 'Glicose em Jejum',
        value: '118 mg/dL',
        reference: '70 a 99 mg/dL',
        status: 'attention',
        explanation:
          'Mede o açúcar no sangue. Está um pouco elevado (faixa de atenção/pré-diabetes). Reduzir doces e refrigerantes ajuda bastante.'
      },
      {
        name: 'Hemoglobina (Glóbulos Vermelhos)',
        value: '14,2 g/dL',
        reference: '13,0 a 17,0 g/dL',
        status: 'normal',
        explanation:
          'Excelente! Indica que não há sinal de anemia e o transporte de oxigênio no sangue está ótimo.'
      },
      {
        name: 'Colesterol LDL',
        value: '142 mg/dL',
        reference: 'Abaixo de 130 mg/dL',
        status: 'attention',
        explanation:
          'Conhecido como colesterol que pode acumular nas artérias. Está levemente acima do ideal.'
      },
      {
        name: 'Creatinina (Função dos Rins)',
        value: '0,92 mg/dL',
        reference: '0,70 a 1,20 mg/dL',
        status: 'normal',
        explanation: 'Mostra que seus rins estão filtrando o sangue perfeitamente.'
      }
    ]
  },

  bula: {
    title: 'Bula Simplificada — Ibuprofeno 400mg (Anti-inflamatório)',
    simpleSummary:
      'O Ibuprofeno 400 miligramas serve para aliviar dores inflamatórias, dor de dente, dor muscular e febre. Deve ser tomado preferencialmente junto com alimentos ou leite para não irritar o estômago. Pessoas com gastrite, úlcera, pressão alta descontrolada ou problemas nos rins devem evitar o uso sem aval médico.',
    extractedText: `BULA DO PACIENTE - IBUPROFENO 400MG COMPRIMIDOS REVESTIDOS
INDICAÇÕES: Alívio temporário da febre e dores de leve a moderada intensidade (cefaleia, dor muscular, dor de dente, dismenorreia).
POSOLOGIA ADULTO: 1 comprimido a cada 6 a 8 horas. Não exceder 3 comprimidos (1200mg) em 24 horas.
CONTRAINDICAÇÕES: Pacientes com histórico de úlcera péptica, gastrite ativa, insuficiência renal grave ou alergia a AINEs.`,
    alerts: [
      'Tome sempre após comer algo para proteger o estômago contra queimação ou gastrite.',
      'Não ultrapasse 3 comprimidos por dia (máximo de 1 a cada 8 horas).',
      'Evite combinar com outros anti-inflamatórios (como Diclofenaco, Nimesulida ou Aspirina).'
    ],
    medications: [
      {
        name: 'Ibuprofeno 400mg',
        period: '🍽️ Após refeições',
        dose: '1 comprimido a cada 8h',
        purpose: 'Reduz inflamações, dores musculares, dor de cabeça e febre.',
        schedule: 'Máximo de 3 vezes ao dia'
      }
    ],
    biomarkers: []
  },

  alta: {
    title: 'Orientação de Alta Médica — Cuidado Domiciliar',
    simpleSummary:
      'Parabéns pela alta! Nos próximos 5 dias em casa, beba pelo menos 2 litros de água por dia, faça repouso relativo evitando carregar peso e meça sua pressão arterial duas vezes ao dia. Caso sinta falta de ar, febre persistente ou tontura forte, retorne imediatamente ao pronto atendimento.',
    extractedText: `RESUMO DE ALTA E CUIDADOS DOMICILIARES
1. Hidratação oral abundante (mínimo 2L de água/dia).
2. Monitorar Pressão Arterial pela manhã e à noite e anotar no diário.
3. Manter medicação habitual conforme receita anexa.
4. Sinais de Alerta para retorno imediato: dispneia (falta de ar), febre > 38°C ou dor torácica.`,
    alerts: [
      'Meça e anote sua pressão arterial de manhã e à noite para levar no retorno médico.',
      'Procure o hospital imediatamente se tiver falta de ar ou febre acima de 38 graus.'
    ],
    medications: [
      {
        name: 'Hidratação & Controle de Pressão',
        period: '📋 Rotina Diária',
        dose: '2L de água + Aferição de PA',
        purpose: 'Garantir recuperação segura pós-atendimento hospitalar.',
        schedule: '08:00 (Manhã) e 20:00 (Noite)'
      }
    ],
    biomarkers: []
  }
};

const VISION_BOX_SAMPLES = {
  losartana: {
    boxTitle: 'LOSARTANA POTÁSSICA 50mg',
    subtitle: '30 Comprimidos Revestidos • Uso Oral Adulto',
    color: '#0284c7',
    stripe: '#dc2626',
    stripeText: 'VENDA SOB PRESCRIÇÃO MÉDICA',
    extractedText:
      'LOSARTANA POTÁSSICA 50mg\nMedicamento Genérico - Lei 9.787/99\nContém 30 comprimidos revestidos\nUso Oral - Uso Adulto\nVenda sob prescrição médica',
    audioDescription:
      'Você está segurando uma caixa branca com faixa azul e tarja vermelha do medicamento genérico Losartana Potássica de 50 miligramas, contendo 30 comprimidos revestidos. Este medicamento é usado para controle da pressão alta. Verifique na sua receita se o horário indicado é pela manhã.',
    confidence: 0.98,
    tags: [
      { name: 'caixa de medicamento', confidence: 0.99 },
      { name: 'losartana 50mg', confidence: 0.98 },
      { name: 'tarja vermelha', confidence: 0.96 },
      { name: 'uso oral', confidence: 0.94 }
    ]
  },
  amoxicilina: {
    boxTitle: 'AMOXICILINA 500mg',
    subtitle: '21 Cápsulas • Antibiótico Bactericida',
    color: '#059669',
    stripe: '#dc2626',
    stripeText: 'SÓ PODE SER VENDIDO COM RETENÇÃO DA RECEITA',
    extractedText:
      'AMOXICILINA TRI-HIDRATADA 500mg\n21 Cápsulas Duras\nUso Oral\nAtenção: Tomar rigorosamente nos horários prescritos (8 em 8 horas)',
    audioDescription:
      'Audiodescrição: Caixa branca e verde com tarja vermelha de Amoxicilina 500 miligramas, contendo 21 cápsulas. Trata-se de um antibiótico que exige respeito rigoroso aos horários, geralmente de 8 em 8 horas.',
    confidence: 0.97,
    tags: [
      { name: 'antibiótico', confidence: 0.98 },
      { name: 'amoxicilina 500mg', confidence: 0.97 },
      { name: 'cápsulas', confidence: 0.95 }
    ]
  },
  insulina: {
    boxTitle: 'INSULINA HUMANA NPH 100 UI/mL',
    subtitle: 'Suspensão Injetável • Uso Subcutâneo',
    color: '#7c3aed',
    stripe: '#0ea5e9',
    stripeText: 'CONSERVAR EM GELADEIRA (2°C a 8°C) - NÃO CONGELAR',
    extractedText:
      'INSULINA HUMANA NPH 100 UI/mL\nFrasco-ampola 10 mL\nVia Subcutânea\nConservar sob refrigeração entre 2°C e 8°C',
    audioDescription:
      'Audiodescrição de segurança: Embalagem de Insulina Humana NPH 100 unidades por mililitro, de uso injetável subcutâneo. Atenção: conservar em geladeira entre 2 e 8 graus e agitar suavemente antes de aplicar.',
    confidence: 0.99,
    tags: [
      { name: 'insulina nph', confidence: 0.99 },
      { name: 'termolábil / geladeira', confidence: 0.96 },
      { name: 'uso subcutâneo', confidence: 0.95 }
    ]
  },
  termometro: {
    boxTitle: 'MONITOR DE PRESSÃO: 135 / 85 mmHg',
    subtitle: 'Pulso: 74 bpm • Medição Braço Esquerdo',
    color: '#1e293b',
    stripe: '#f59e0b',
    stripeText: 'LEITURA DE VISOR DIGITAL PARA BAIXA VISÃO',
    extractedText: 'SYS: 135 mmHg\nDIA: 85 mmHg\nPUL: 74 bpm',
    audioDescription:
      'Leitura do visor digital do aparelho de pressão: Pressão máxima sistólica em 135 por 85 de mínima diastólica, com batimentos cardíacos em 74 por minuto. A pressão está levemente limítrofe; descanse 5 minutos e anote no seu controle.',
    confidence: 0.96,
    tags: [
      { name: 'esfigmomanômetro digital', confidence: 0.97 },
      { name: 'visor LCD', confidence: 0.96 },
      { name: '135/85 mmHg', confidence: 0.95 }
    ]
  }
};

function generateDocumentCanvasBlob(title, bodyText) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, canvas.width, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(title, 24, 36);

    ctx.fillStyle = '#0f172a';
    ctx.font = '15px monospace';
    const lines = bodyText.split('\n');
    let y = 92;
    lines.forEach((line) => {
      ctx.fillText(line.slice(0, 82), 24, y);
      y += 26;
    });

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function generateMedBoxCanvasBlob(sample) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 680;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = sample.color;
    ctx.fillRect(28, 28, canvas.width - 56, 95);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(sample.boxTitle, 48, 85);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(sample.subtitle, 48, 175);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(48, 200, 210, 44);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('G  Medicamento', 62, 229);

    ctx.fillStyle = sample.stripe;
    ctx.fillRect(28, 285, canvas.width - 56, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(sample.stripeText, 48, 320);

    canvas.toBlob((b) => resolve(b), 'image/png');
  });
}
