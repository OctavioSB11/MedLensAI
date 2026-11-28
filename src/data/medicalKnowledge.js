/**
 * Base Clínica e Farmacológica Estruturada (Português BR)
 * Suporta consultas por princípio ativo, nomes comerciais populares, exames laboratoriais,
 * regras de interação medicamentosa e dúvidas frequentes de pacientes e cuidadores.
 */

const MEDICATIONS_DB = [
  {
    id: 'dipirona',
    canonicalName: 'Dipirona (Metamizol)',
    aliases: ['dipirona', 'novalgina', 'metamizol', 'anador', 'lisador'],
    therapeuticClass: 'Analgésico e antitérmico',
    groups: ['analgesic'],
    whatItIs:
      'A dipirona é um medicamento analgésico e antitérmico muito usado para aliviar dores leves a moderadas (como dor de cabeça, dor muscular, cólica e dor de dente) e para baixar a febre.',
    howToTake:
      'Geralmente é tomada com água por via oral, respeitando o intervalo prescrito (comum de 6 em 6 horas se necessário). Evite usar por conta própria por vários dias seguidos sem avaliação.',
    sideEffects:
      'Os efeitos mais comuns incluem queda leve da pressão em pessoas sensíveis, suor excessivo ou desconforto gástrico. Reações alérgicas na pele ou falta de ar exigem suspensão imediata e busca de atendimento.',
    warnings:
      'Pessoas com alergia conhecida à dipirona ou a anti-inflamatórios, problemas graves na medula óssea ou porfiria devem evitar o uso. Não deve ser misturada com bebidas alcoólicas.'
  },
  {
    id: 'paracetamol',
    canonicalName: 'Paracetamol',
    aliases: ['paracetamol', 'tylenol', 'acetaminofeno'],
    therapeuticClass: 'Analgésico e antitérmico',
    groups: ['analgesic'],
    whatItIs:
      'O paracetamol serve para aliviar dores leves a moderadas e reduzir a febre, sendo bastante tolerado pelo estômago em comparação a anti-inflamatórios.',
    howToTake:
      'Pode ser tomado com ou sem alimentos, com um copo de água, seguindo a dose e os intervalos recomendados na receita (geralmente a cada 6 horas, sem ultrapassar 4 gramas por dia em adultos).',
    sideEffects:
      'Em doses usuais costuma ter poucos efeitos colaterais. Em excesso ou combinado com outros remédios que também contêm paracetamol (como antigripais), pode sobrecarregar o fígado.',
    warnings:
      'Evite bebidas alcoólicas durante o uso e tenha atenção redobrada se já tiver doença no fígado. Confira sempre os rótulos de antigripais para não somar doses sem perceber.'
  },
  {
    id: 'ibuprofeno',
    canonicalName: 'Ibuprofeno',
    aliases: ['ibuprofeno', 'advil', 'alivium', 'buscofem'],
    therapeuticClass: 'Anti-inflamatório não esteroidal (AINE)',
    groups: ['aine'],
    whatItIs:
      'O ibuprofeno é um anti-inflamatório usado para reduzir dor, inchaço, inflamação (como dor de garganta, dor muscular ou articular) e febre.',
    howToTake:
      'Recomenda-se tomar após alguma refeição ou com um pouco de leite ou alimento para proteger o estômago. Siga rigorosamente a dose e a duração orientadas pelo médico.',
    sideEffects:
      'Pode causar azia, dor de estômago, náusea e, em uso prolongado, irritação gástrica, alteração nos rins ou aumento da pressão arterial.',
    warnings:
      'Evite se tiver gastrite ativa, úlcera, problemas renais, hipertensão descontrolada ou se já usar outros anti-inflamatórios. Pode reduzir o efeito de remédios de pressão como losartana e enalapril.'
  },
  {
    id: 'nimesulida',
    canonicalName: 'Nimesulida',
    aliases: ['nimesulida', 'nisulid', 'scaflogin'],
    therapeuticClass: 'Anti-inflamatório não esteroidal (AINE)',
    groups: ['aine'],
    whatItIs:
      'A nimesulida é um anti-inflamatório indicado para aliviar inflamações agudas, dores musculares, dores de dente e dor de garganta por períodos curtos.',
    howToTake:
      'Deve ser tomada após as refeições, normalmente de 12 em 12 horas pelo menor tempo possível indicado na prescrição.',
    sideEffects:
      'Pode provocar dor de estômago, azia, náuseas e sobrecarga no fígado ou nos rins se usada por muitos dias.',
    warnings:
      'Não use por conta própria por períodos prolongados, nem associe com outros anti-inflamatórios ou álcool. Contraindicada em casos de úlcera ou doença hepática.'
  },
  {
    id: 'diclofenaco',
    canonicalName: 'Diclofenaco (Sódico ou Potássico)',
    aliases: ['diclofenaco', 'cataflam', 'voltaren'],
    therapeuticClass: 'Anti-inflamatório não esteroidal (AINE)',
    groups: ['aine'],
    whatItIs:
      'O diclofenaco é um anti-inflamatório potente utilizado para dores articulares, inflamações musculares, cólicas e dor pós-operatória.',
    howToTake:
      'Tome os comprimidos inteiros com água, preferencialmente após as refeições para reduzir a irritação no estômago.',
    sideEffects:
      'Pode causar queimação estomacal, gastrite, retenção de líquidos e elevação da pressão arterial.',
    warnings:
      'Idosos e pessoas com hipertensão, problemas renais, cardíacos ou gastrite precisam de autorização médica expressa antes de utilizar.'
  },
  {
    id: 'dorflex',
    canonicalName: 'Dorflex (Dipirona + Orfenadrina + Cafeína)',
    aliases: ['dorflex', 'orfenadrina', 'torsilax', 'mioflex'],
    therapeuticClass: 'Analgésico e relaxante muscular',
    groups: ['analgesic', 'sedative'],
    whatItIs:
      'É uma associação de analgésico com relaxante muscular indicada para aliviar dores musculares, torcicolos, contraturas e dores de cabeça tensionais.',
    howToTake:
      'Tome conforme o intervalo prescrito (geralmente de 6 em 6 ou 8 em 8 horas) somente enquanto houver dor muscular.',
    sideEffects:
      'Pode causar boca seca, leve sonolência, tontura ou visão turva devido ao relaxante muscular.',
    warnings:
      'Não dirija ou opere máquinas se sentir sonolência e evite bebidas alcoólicas. Verifique alergia a qualquer componente, especialmente à dipirona.'
  },
  {
    id: 'buscopan',
    canonicalName: 'Escopolamina (Buscopan)',
    aliases: ['buscopan', 'escopolamina', 'butilbrometo de escopolamina'],
    therapeuticClass: 'Antiespasmódico (cólicas)',
    groups: ['antispasmodic'],
    whatItIs:
      'A escopolamina atua relaxando a musculatura lisa do abdômen, sendo indicada para aliviar cólicas intestinais, estomacais, biliares ou menstruais.',
    howToTake:
      'Ingerir com água sem mastigar nos intervalos orientados pelo médico. Em versões compostas com dipirona ou paracetamol, respeite os limites desses analgésicos.',
    sideEffects:
      'Pode causar boca seca, leve aceleração dos batimentos cardíacos ou dificuldade para urinar em pessoas sensíveis.',
    warnings:
      'Pessoas com glaucoma de ângulo fechado ou obstrução urinária/intestinal devem consultar o médico antes do uso.'
  },
  {
    id: 'amoxicilina',
    canonicalName: 'Amoxicilina (e Amoxicilina + Clavulanato)',
    aliases: ['amoxicilina', 'amoxilina', 'clavulanato', 'clavulin', 'amoxil'],
    therapeuticClass: 'Antibiótico (grupo das penicilinas)',
    groups: ['antibiotic', 'penicillin'],
    whatItIs:
      'A amoxicilina é um antibiótico usado para combater infecções causadas por bactérias, como infecções de garganta, ouvido, seios da face (sinusite), pulmão e vias urinárias.',
    howToTake:
      'Deve ser tomada exatamente nos horários definidos na receita (em geral de 8 em 8 ou de 12 em 12 horas) até o último dia prescrito, mesmo que os sintomas desapareçam antes. Pode ser tomada com ou sem alimentos (com clavulanato, prefira no início da refeição).',
    sideEffects:
      'Os efeitos mais comuns são desconforto leve no estômago, náusea ou diarreia leve. Manchas avermelhadas na pele, coceira intensa ou inchaço indicam possível alergia e exigem atendimento médico.',
    warnings:
      'Nunca interrompa o tratamento antes do prazo para evitar que a infecção volte mais resistente. Informe sempre ao médico se tiver alergia a penicilinas ou cefalosporinas.'
  },
  {
    id: 'azitromicina',
    canonicalName: 'Azitromicina',
    aliases: ['azitromicina', 'astro', 'zitromax'],
    therapeuticClass: 'Antibiótico macrolídeo',
    groups: ['antibiotic'],
    whatItIs:
      'A azitromicina é um antibiótico utilizado para tratar infecções bacterianas respiratórias, de pele e outras infecções específicas prescritas pelo médico.',
    howToTake:
      'Normalmente é tomada apenas uma vez ao dia, sempre no mesmo horário, durante o número exato de dias (frequentemente 3 a 5 dias) definido na receita.',
    sideEffects:
      'Pode ocasionar cólicas abdominais leves, náusea, diarreia ou dor de cabeça.',
    warnings:
      'Complete todo o ciclo prescrito. Se você usa medicamentos para arritmia cardíaca ou anticoagulantes, avise o médico antes de tomar.'
  },
  {
    id: 'cefalexina',
    canonicalName: 'Cefalexina',
    aliases: ['cefalexina', 'keflex'],
    therapeuticClass: 'Antibiótico cefalosporina',
    groups: ['antibiotic'],
    whatItIs:
      'A cefalexina é um antibiótico frequentemente prescrito para infecções de pele, infecções urinárias, dentárias ou respiratórias causadas por bactérias.',
    howToTake:
      'Tome nos horários corretos (comum de 6 em 6 ou 12 em 12 horas) com água, completando todos os dias indicados na receita.',
    sideEffects:
      'Os efeitos mais comuns são leve dor de estômago ou alteração intestinal.',
    warnings:
      'Avise o profissional de saúde se já teve alergia forte à penicilina ou a outros antibióticos.'
  },
  {
    id: 'ciprofloxacino',
    canonicalName: 'Ciprofloxacino / Levofloxacino',
    aliases: ['ciprofloxacino', 'cipro', 'levofloxacino', 'levo'],
    therapeuticClass: 'Antibiótico (fluoroquinolona)',
    groups: ['antibiotic'],
    whatItIs:
      'São antibióticos de amplo espectro usados em infecções urinárias, intestinais ou respiratórias específicas quando indicados pelo médico.',
    howToTake:
      'Tome com bastante água. Evite ingerir exatamente junto com leite, iogurte ou suplementos de cálcio, ferro e antiácidos, mantendo intervalo de cerca de 2 horas para não atrapalhar a absorção.',
    sideEffects:
      'Podem causar náusea, tontura ou sensibilidade aumentada ao sol. Dor súbita em tendões (como no calcanhar) deve ser comunicada imediatamente ao médico.',
    warnings:
      'Mantenha boa hidratação durante todo o tratamento e evite exposição solar excessiva.'
  },
  {
    id: 'metronidazol',
    canonicalName: 'Metronidazol',
    aliases: ['metronidazol', 'flagyl'],
    therapeuticClass: 'Antibiótico e antiparasitário',
    groups: ['antibiotic', 'alcohol_ban'],
    whatItIs:
      'O metronidazol combate bactérias anaeróbias e parasitas (como giárdia e ameba), sendo usado em infecções gastrointestinais, dentárias e ginecológicas.',
    howToTake:
      'Pode ser tomado durante ou logo após as refeições para reduzir o gosto metálico ou desconforto gástrico, cumprindo todos os dias da receita.',
    sideEffects:
      'Pode deixar gosto metálico na boca, causar enjoo leve e escurecer temporariamente a urina.',
    warnings:
      'PROIBIDO ingerir álcool durante o tratamento e por até 48 horas após o término, pois a mistura provoca reação forte com vômitos intensos, vermelhidão e mal-estar (efeito antabuse).'
  },
  {
    id: 'losartana',
    canonicalName: 'Losartana Potássica',
    aliases: ['losartana', 'lozartana', 'cozaar', 'aradois'],
    therapeuticClass: 'Anti-hipertensivo (bloqueador BRA)',
    groups: ['antihypertensive'],
    whatItIs:
      'A losartana serve para controlar a pressão alta (hipertensão), proteger os rins em pacientes diabéticos e ajudar o coração a bombear sangue com menos esforço.',
    howToTake:
      'É um medicamento de uso contínuo, geralmente tomado todos os dias no mesmo horário (muitas vezes pela manhã), com ou sem alimentos.',
    sideEffects:
      'Costuma ser bem tolerada, mas no início pode causar leve tontura ao se levantar rápido. Tonturas intensas ou inchaço devem ser relatados ao médico.',
    warnings:
      'Não pare de tomar por conta própria mesmo quando a pressão estiver normal, pois ela só se mantém controlada por causa do uso diário. Evite anti-inflamatórios sem orientação e nunca use durante a gravidez.'
  },
  {
    id: 'enalapril',
    canonicalName: 'Enalapril / Captopril',
    aliases: ['enalapril', 'captopril', 'renitec', 'capoten'],
    therapeuticClass: 'Anti-hipertensivo (inibidor da ECA)',
    groups: ['antihypertensive'],
    whatItIs:
      'São medicamentos para tratar pressão alta e insuficiência cardíaca, dilatando os vasos sanguíneos para facilitar a circulação.',
    howToTake:
      'O enalapril pode ser tomado com ou sem alimentos no horário prescrito; já o captopril costuma ser melhor absorvido cerca de 1 hora antes das refeições.',
    sideEffects:
      'Um efeito colateral clássico dessa família de remédios é tosse seca persistente, além de possível tontura leve ao levantar.',
    warnings:
      'Se surgir tosse seca incômoda ou inchaço nos lábios e rosto, procure o médico. São contraindicados na gestação.'
  },
  {
    id: 'atenolol',
    canonicalName: 'Atenolol / Propranolol / Carvedilol',
    aliases: ['atenolol', 'propranolol', 'carvedilol', 'selozok', 'metoprolol', 'concor', 'bisoprolol'],
    therapeuticClass: 'Betabloqueador (coração e pressão)',
    groups: ['antihypertensive', 'betablocker'],
    whatItIs:
      'São betabloqueadores que reduzem os batimentos acelerados do coração e controlam a pressão arterial, protegendo o músculo cardíaco.',
    howToTake:
      'Tomar diariamente nos horários prescritos, sem pular dias. Nunca suspenda abruptamente sem ordem médica, pois pode causar efeito rebote na pressão e nos batimentos.',
    sideEffects:
      'Podem causar leve cansaço, mãos e pés frios ou redução dos batimentos cardíacos.',
    warnings:
      'Pessoas com asma ou bronquite devem avisar o médico antes de usar betabloqueadores. Em diabéticos, podem mascarar sinais de queda de açúcar (hipoglicemia).'
  },
  {
    id: 'anlodipino',
    canonicalName: 'Anlodipino',
    aliases: ['anlodipino', 'amlodipino', 'norvasc', 'pressat'],
    therapeuticClass: 'Anti-hipertensivo (bloqueador de canal de cálcio)',
    groups: ['antihypertensive'],
    whatItIs:
      'O anlodipino relaxa os vasos sanguíneos e ajuda a controlar a pressão alta e a prevenir dor no peito (angina).',
    howToTake:
      'Geralmente tomado 1 vez ao dia, sempre no mesmo horário, com ou sem comida.',
    sideEffects:
      'O efeito colateral mais frequente é inchaço leve nos tornozelos e pés, além de sensação de calor no rosto.',
    warnings:
      'Mantenha o uso contínuo conforme a receita e leve o registro da pressão nas consultas de retorno.'
  },
  {
    id: 'hidroclorotiazida',
    canonicalName: 'Hidroclorotiazida / Furosemida',
    aliases: ['hidroclorotiazida', 'furosemida', 'lasix', 'clorana', 'espironolactona'],
    therapeuticClass: 'Diurético (controle de pressão e inchaço)',
    groups: ['antihypertensive', 'diuretic'],
    whatItIs:
      'São diuréticos que ajudam os rins a eliminar o excesso de água e sal pela urina, reduzindo a pressão arterial e o inchaço nas pernas.',
    howToTake:
      'De preferência tome pela manhã (ou até o início da tarde), para evitar ter que levantar muitas vezes à noite para ir ao banheiro.',
    sideEffects:
      'Aumentam o volume de urina e podem alterar níveis de potássio e sódio no sangue, causando câimbras ou sede.',
    warnings:
      'Beba água adequadamente (salvo se o médico restringiu líquidos) e faça os exames de sangue de acompanhamento solicitados.'
  },
  {
    id: 'sinvastatina',
    canonicalName: 'Sinvastatina / Atorvastatina / Rosuvastatina',
    aliases: ['sinvastatina', 'atorvastatina', 'rosuvastatina', 'lipitor', 'crestor'],
    therapeuticClass: 'Estatina (controle de colesterol)',
    groups: ['statin'],
    whatItIs:
      'As estatinas reduzem o colesterol ruim (LDL) e os triglicerídeos no sangue, diminuindo o risco de infarto e derrame (AVC).',
    howToTake:
      'A sinvastatina age melhor quando tomada à noite, antes de dormir. Já a atorvastatina e a rosuvastatina podem ser tomadas em qualquer horário fixo do dia.',
    sideEffects:
      'Costumam ser muito bem toleradas; raramente causam dor muscular persistente ou alteração nas enzimas do fígado.',
    warnings:
      'Avise seu médico se sentir dores ou fraqueza muscular sem explicação. Não suspenda por conta própria após o colesterol melhorar nos exames.'
  },
  {
    id: 'aas',
    canonicalName: 'AAS (Ácido Acetilsalicílico) / Clopidogrel / Rivaroxabana',
    aliases: ['aas', 'aspirina', 'somalgin', 'clopidogrel', 'plavix', 'rivaroxabana', 'xarelto', 'apixabana', 'eliquis'],
    therapeuticClass: 'Antiagregante plaquetário / Anticoagulante',
    groups: ['anticoagulant'],
    whatItIs:
      'São medicamentos que deixam o sangue menos propenso a formar coágulos, prevenindo trombose, infarto e derrame (AVC).',
    howToTake:
      'Tomar diariamente no horário definido pelo médico. O AAS infantil de 100mg costuma ser tomado após o almoço ou refeição.',
    sideEffects:
      'Aumentam a tendência a pequenos sangramentos ou manchas roxas na pele.',
    warnings:
      'Não misture com anti-inflamatórios (como ibuprofeno ou diclofenaco) por risco de sangramento no estômago. Procure médico imediatamente se notar fezes escuras, sangue na urina ou sangramento nasal intenso.'
  },
  {
    id: 'metformina',
    canonicalName: 'Metformina (Glifage)',
    aliases: ['metformina', 'glifage', 'glucoformin', 'dimefor'],
    therapeuticClass: 'Antidiabético oral (controle de glicemia)',
    groups: ['antidiabetic'],
    whatItIs:
      'A metformina é o principal medicamento para controlar o açúcar no sangue no diabetes tipo 2 e na resistência à insulina, ajudando o organismo a usar melhor a própria insulina.',
    howToTake:
      'Deve ser tomada junto ou logo após as refeições principais (café da manhã e/ou jantar) para evitar desconforto no estômago ou intestino.',
    sideEffects:
      'No começo do tratamento pode causar gases, enjoos leves ou fezes amolecidas, que costumam melhorar em poucos dias (a versão XR de liberação prolongada irrita menos).',
    warnings:
      'Evite excesso de álcool. Avise o médico ou laboratório antes de fazer exames com contraste iodado ou cirurgias, pois pode ser necessário pausar temporariamente.'
  },
  {
    id: 'insulina',
    canonicalName: 'Insulina (NPH / Regular / Análogas)',
    aliases: ['insulina', 'nph', 'humulin', 'novolin', 'lantus', 'glargina'],
    therapeuticClass: 'Hormônio hipoglicemiante (diabetes)',
    groups: ['antidiabetic', 'cold_chain'],
    whatItIs:
      'A insulina controla os níveis de glicose (açúcar) no sangue quando o corpo não produz quantidade suficiente desse hormônio.',
    howToTake:
      'Aplicação subcutânea conforme doses e horários exatos da receita. A insulina NPH tem aspecto leitoso e deve ser homogeneizada suavemente (rolando entre as mãos, sem sacudir forte) antes de aplicar.',
    sideEffects:
      'O principal risco é a queda excessiva de açúcar no sangue (hipoglicemia), causando suor frio, tremor, fraqueza ou tontura.',
    warnings:
      'Frascos fechados devem ficar na geladeira entre 2°C e 8°C (nunca no congelador nem na porta). Em uso, podem permanecer em temperatura ambiente fresca conforme orientação da bula por até 4 semanas.'
  },
  {
    id: 'levotiroxina',
    canonicalName: 'Levotiroxina Sódica (Puran T4 / Euthyrox)',
    aliases: ['levotiroxina', 'puran', 'puran t4', 'euthyrox', 'synthroid', 'tirox'],
    therapeuticClass: 'Repositor de hormônio da tireoide',
    groups: ['thyroid'],
    whatItIs:
      'A levotiroxina repõe o hormônio da tireoide em pessoas com hipotireoidismo, regulando o metabolismo, disposição e batimentos cardíacos.',
    howToTake:
      'REGRA DE OURO: Deve ser tomada em jejum total logo ao acordar, somente com água pura, aguardando pelo menos 30 a 60 minutos antes de tomar café da manhã ou outros remédios.',
    sideEffects:
      'Na dose certa não causa efeitos; doses altas demais podem provocar palpitações, nervosismo ou insônia.',
    warnings:
      'Suplementos de cálcio, ferro e protetores gástricos (como omeprazol) devem ser tomados com pelo menos 4 horas de distância da levotiroxina para não bloquear sua absorção.'
  },
  {
    id: 'omeprazol',
    canonicalName: 'Omeprazol / Pantoprazol / Esomeprazol',
    aliases: ['omeprazol', 'pantoprazol', 'esomeprazol', 'nexium', 'pebrazol', 'lansoprazol'],
    therapeuticClass: 'Protetor gástrico (inibidor da bomba de prótons)',
    groups: ['gastric'],
    whatItIs:
      'Reduz a produção de ácido no estômago, tratando gastrite, refluxo gastroesofágico, azia e protegendo o estômago contra úlceras.',
    howToTake:
      'Para melhor efeito, tome a cápsula inteira (sem abrir ou mastigar) em jejum, cerca de 30 minutos antes do café da manhã.',
    sideEffects:
      'Geralmente bem tolerado; raramente causa dor de cabeça ou alteração intestinal. O uso contínuo por muitos anos sem reavaliação pode reduzir absorção de vitamina B12 e magnésio.',
    warnings:
      'Se você toma levotiroxina ou clopidogrel, pergunte ao médico o melhor intervalo entre os horários.'
  },
  {
    id: 'ondansetrona',
    canonicalName: 'Ondansetrona / Bromoprida / Domperidona',
    aliases: ['ondansetrona', 'vonau', 'bromoprida', 'digesan', 'domperidona', 'motilium', 'plasil', 'metoclopramida'],
    therapeuticClass: 'Antiemético (contra enjoo e vômito)',
    groups: ['gastric'],
    whatItIs:
      'São medicamentos utilizados para aliviar enjoos, náuseas, vômitos e sensação de estômago pesado.',
    howToTake:
      'Seguir o horário prescrito (comum antes das refeições no caso de bromoprida/domperidona, ou de 8 em 8 horas conforme orientação).',
    sideEffects:
      'Podem causar leve sonolência ou dor de cabeça; a metoclopramida e bromoprida em alguns casos causam agitação.',
    warnings:
      'Se os vômitos impedirem a ingestão de líquidos por mais de 24 horas ou houver sinais de desidratação, procure atendimento médico.'
  },
  {
    id: 'prednisona',
    canonicalName: 'Prednisona / Prednisolona / Dexametasona',
    aliases: ['prednisona', 'prednisolona', 'dexametasona', 'decadron', 'prelone', 'meticorten'],
    therapeuticClass: 'Corticosteroide (corticoide anti-inflamatório)',
    groups: ['corticoid'],
    whatItIs:
      'São corticoides potentes usados para controlar inflamações fortes, crises de alergia, asma, bronquite e doenças autoimunes.',
    howToTake:
      'Sempre que possível, tome pela manhã após o café para acompanhar o ritmo natural do corpo e evitar insônia ou irritação no estômago.',
    sideEffects:
      'Podem aumentar o apetite, elevar temporariamente a glicose e a pressão arterial e causar insônia ou retenção de líquidos.',
    warnings:
      'Em tratamentos com duração maior que 7 a 10 dias, NUNCA interrompa o corticoide de repente sem fazer o desmame orientado pelo médico.'
  },
  {
    id: 'loratadina',
    canonicalName: 'Loratadina / Desloratadina / Dexclorfeniramina',
    aliases: ['loratadina', 'claritin', 'desloratadina', 'dexclorfeniramina', 'polaramine', 'allegra', 'fexofenadina'],
    therapeuticClass: 'Anti-histamínico (antialérgico)',
    groups: ['antihistamine'],
    whatItIs:
      'São antialérgicos usados para aliviar espirros, coriza, coceira nos olhos, rinite alérgica e urticária na pele.',
    howToTake:
      'A loratadina e desloratadina costumam ser tomadas 1 vez ao dia e quase não dão sono. Já a dexclorfeniramina (Polaramine) dá bastante sonolência.',
    sideEffects:
      'Boca seca leve e, principalmente nos antialérgicos mais antigos, sonolência.',
    warnings:
      'Se usar antialérgico que cause sono, evite dirigir e não misture com bebidas alcoólicas.'
  },
  {
    id: 'clonazepam',
    canonicalName: 'Clonazepam (Rivotril) / Alprazolam / Diazepam',
    aliases: ['clonazepam', 'rivotril', 'alprazolam', 'frontal', 'diazepam', 'bromazepam', 'lorazepam'],
    therapeuticClass: 'Benzodiazepínico (ansiolítico / calmante)',
    groups: ['sedative', 'alcohol_ban'],
    whatItIs:
      'São medicamentos controlados que agem no sistema nervoso central para controlar crises de ansiedade, pânico, convulsões ou insônia intensa sob rigorosa prescrição.',
    howToTake:
      'Use exatamente a quantidade de gotas ou comprimidos indicada pelo médico. Não aumente a dose nem interrompa o uso de repente.',
    sideEffects:
      'Causam sonolência, redução dos reflexos, tontura e, em idosos, aumento do risco de quedas e lapsos de memória.',
    warnings:
      'É proibido dirigir sob efeito sedativo ou misturar com álcool. A suspensão após uso contínuo precisa ser gradual com acompanhamento médico.'
  },
  {
    id: 'sertralina',
    canonicalName: 'Sertralina / Fluoxetina / Escitalopram',
    aliases: ['sertralina', 'zoloft', 'fluoxetina', 'prozac', 'escitalopram', 'lexapro', 'amitriptilina', 'citalopram'],
    therapeuticClass: 'Antidepressivo (modulação de serotonina)',
    groups: ['antidepressant'],
    whatItIs:
      'São medicamentos contínuos indicados para tratamento de depressão, transtornos de ansiedade, síndrome do pânico e estresse pós-traumático.',
    howToTake:
      'Tome diariamente no mesmo horário (geralmente pela manhã para fluoxetina/sertralina; à noite no caso da amitriptilina). O efeito pleno leva de 2 a 4 semanas para aparecer.',
    sideEffects:
      'Nos primeiros dias podem causar enjoo leve, boca seca ou mudança no sono, que costumam melhorar com a adaptação.',
    warnings:
      'Não pare de tomar subitamente por conta própria quando se sentir melhor, pois a parada brusca gera tontura e retorno dos sintomas.'
  },
  {
    id: 'zolpidem',
    canonicalName: 'Zolpidem',
    aliases: ['zolpidem', 'stilnox', 'patz'],
    therapeuticClass: 'Indutor do sono (hipnótico)',
    groups: ['sedative', 'alcohol_ban'],
    whatItIs:
      'O zolpidem é um medicamento controlado utilizado em curto prazo para tratar dificuldade para pegar no sono (insônia).',
    howToTake:
      'Deve ser tomado apenas imediatamente antes de deitar, já na cama, garantindo pelo menos 7 a 8 horas disponíveis para dormir.',
    sideEffects:
      'Pode causar sonolência residual na manhã seguinte, tontura ou episódios de comportamento automático durante a noite (sonambulismo).',
    warnings:
      'Nunca misture com álcool ou outros sedativos e não tome durante a madrugada se tiver que dirigir cedo.'
  },
  {
    id: 'pregabalina',
    canonicalName: 'Pregabalina / Gabapentina',
    aliases: ['pregabalina', 'lyrica', 'gabapentina'],
    therapeuticClass: 'Anticonvulsivante / dor neuropática',
    groups: ['sedative'],
    whatItIs:
      'Atua acalmando sinais nervosos hiperativos, sendo muito usada para dor neuropática (formigamentos, queimação nos nervos, fibromialgia), ansiedade generalizada e epilepsia.',
    howToTake:
      'Tome nos horários prescritos (geralmente 1 a 2 vezes ao dia), com ou sem alimentos, sem interromper bruscamente.',
    sideEffects:
      'Pode causar tontura, sonolência nos primeiros dias e leve inchaço ou ganho de peso.',
    warnings:
      'Tenha cuidado ao dirigir até saber como o corpo reage e evite bebidas alcoólicas.'
  }
];

const BIOMARKERS_DB = [
  {
    id: 'glicose',
    aliases: ['glicose', 'glicemia', 'acucar no sangue', 'açúcar no sangue', 'hba1c', 'glicada'],
    name: 'Glicose em Jejum e Hemoglobina Glicada (HbA1c)',
    explanation:
      'A glicose em jejum mede o açúcar circulando no sangue naquele momento (valor normal geralmente entre 70 e 99 mg/dL; entre 100 e 125 mg/dL indica faixa de atenção ou pré-diabetes). Já a hemoglobina glicada mostra a média do açúcar nos últimos 3 meses (ideal abaixo de 5,7%).',
    tips: 'Evite doces, refrigerantes e farinhas refinadas em excesso, faça atividade física regular e leve o resultado para avaliação do médico.'
  },
  {
    id: 'hemoglobina',
    aliases: ['hemograma', 'hemoglobina', 'hematocrito', 'hemacias', 'anemia', 'eritrocitos'],
    name: 'Hemograma — Hemoglobina e Glóbulos Vermelhos',
    explanation:
      'A hemoglobina é a proteína dentro dos glóbulos vermelhos responsável por levar oxigênio dos pulmões para todo o corpo. Valores abaixo da referência indicam anemia (frequentemente ligada à falta de ferro ou vitamina B12), causando cansaço e palidez.',
    tips: 'Uma alimentação rica em ferro (carnes, feijão, vegetais verde-escuros) e vitamina C ajuda na absorção, mas a causa da anemia deve ser investigada pelo médico.'
  },
  {
    id: 'leucocitos',
    aliases: ['leucocitos', 'leucócitos', 'globulos brancos', 'glóbulos brancos', 'leucopenia', 'leucocitose'],
    name: 'Leucócitos (Glóbulos Brancos)',
    explanation:
      'Os leucócitos são as células de defesa do nosso sistema imunológico. Quando estão elevados (leucocitose), costumam sinalizar que o corpo está combatendo alguma infecção ou inflamação; quando estão baixos (leucopenia), podem ocorrer após infecções virais ou uso de certos medicamentos.',
    tips: 'O resultado deve sempre ser interpretado junto aos sintomas do paciente e à contagem detalhada (neutrófilos, linfócitos).'
  },
  {
    id: 'plaquetas',
    aliases: ['plaquetas', 'plaquetopenia', 'trombocitopenia'],
    name: 'Plaquetas',
    explanation:
      'As plaquetas são fragmentos celulares essenciais para coagular o sangue e estancar sangramentos. Valores muito baixos (como em quadros de dengue) exigem hidratação e atenção redobrada a sangramentos na gengiva, nariz ou manchas roxas.',
    tips: 'Se as plaquetas estiverem baixas, evite anti-inflamatórios como AAS ou ibuprofeno sem ordem médica.'
  },
  {
    id: 'colesterol',
    aliases: ['colesterol', 'ldl', 'hdl', 'triglicerideos', 'triglicérides', 'lipidograma'],
    name: 'Colesterol (LDL, HDL) e Triglicerídeos',
    explanation:
      'O LDL é chamado de "colesterol ruim" porque pode se acumular nas paredes das artérias (ideal desejável abaixo de 130 mg/dL, ou menor dependendo do risco cardíaco). O HDL é o "colesterol bom", que ajuda a limpar os vasos (desejável acima de 40 mg/dL). Os triglicerídeos refletem gorduras ligadas também ao consumo de açúcares e massas.',
    tips: 'Caminhadas regulares, redução de frituras, embutidos e açúcares, além de fibras (aveia, frutas), melhoram bastante o lipidograma.'
  },
  {
    id: 'creatinina',
    aliases: ['creatinina', 'ureia', 'funcao renal', 'rins', 'filtracao glomerular'],
    name: 'Creatinina e Ureia (Função dos Rins)',
    explanation:
      'A creatinina e a ureia avaliam como os rins estão filtrando o sangue e eliminando impurezas. Valores normais de creatinina costumam ficar entre 0,70 e 1,20 mg/dL (variando conforme idade, sexo e massa muscular); valores elevados indicam sobrecarga ou alteração renal.',
    tips: 'Manter boa hidratação e evitar abuso de anti-inflamatórios protege diretamente os rins.'
  },
  {
    id: 'tgo_tgp',
    aliases: ['tgo', 'tgp', 'ast', 'alt', 'transaminases', 'figado', 'fígado', 'hepatico'],
    name: 'TGO (AST) e TGP (ALT) — Função do Fígado',
    explanation:
      'São enzimas presentes dentro das células do fígado. Quando ficam acima do valor de referência, indicam irritação ou inflamação hepática, que pode acontecer por gordura no fígado (esteatose), uso de certos remédios, excesso de álcool ou hepatites.',
    tips: 'Evite álcool e automedicação e mostre o laudo ao médico para investigação adequada.'
  },
  {
    id: 'tsh',
    aliases: ['tsh', 't4 livre', 'tireoide', 'hipotireoidismo', 'hipertireoidismo'],
    name: 'TSH e T4 Livre (Tireoide)',
    explanation:
      'O TSH é o hormônio que regula a glândula tireoide. TSH alto com T4 livre baixo sugere hipotireoidismo (metabolismo mais lento, cansaço, ganho de peso); já o TSH muito baixo com T4 alto sugere hipertireoidismo (metabolismo acelerado, palpitações).',
    tips: 'Quem já toma levotiroxina deve fazer a coleta de sangue antes de tomar o comprimido do dia, ou conforme orientação do laboratório.'
  },
  {
    id: 'pressao',
    aliases: ['pressao arterial', 'pressão arterial', 'pressao alta', 'hipertensao', '12x8', '14x9', '135/85', 'mmhg'],
    name: 'Pressão Arterial (Sistólica e Diastólica)',
    explanation:
      'A pressão arterial é medida em dois números (como 120 por 80 mmHg, popularmente 12 por 8). Valores sustentados a partir de 140 por 90 mmHg (14 por 9) em repouso caracterizam pressão alta; valores entre 130-139 por 85-89 merecem acompanhamento e cuidados com o sal.',
    tips: 'Meça a pressão sentado, após 5 minutos de descanso, sem ter tomado café ou fumado nos 30 minutos anteriores.'
  }
];

const INTERACTION_RULES = [
  {
    match: (groups) => groups.has('aine') && groups.has('antihypertensive'),
    severity: 'Atenção Moderada',
    message:
      'Anti-inflamatórios (como ibuprofeno, diclofenaco ou nimesulida) podem diminuir o efeito de medicamentos de pressão alta (como losartana, enalapril ou diuréticos) e sobrecarregar os rins. Use apenas se o médico autorizar expressamente.'
  },
  {
    match: (groups) => groups.has('aine') && groups.has('anticoagulant'),
    severity: 'Risco Alto',
    message:
      'Combinar anti-inflamatórios com anticoagulantes ou AAS aumenta consideravelmente o risco de sangramento no estômago. Evite essa associação sem aval médico.'
  },
  {
    match: (groups) => groups.has('aine') && groups.has('corticoid'),
    severity: 'Atenção Moderada',
    message:
      'Usar corticoide junto com anti-inflamatório comum eleva muito o risco de gastrite e úlcera no estômago.'
  },
  {
    match: (groups, meds) => meds.filter((m) => m.groups.includes('aine')).length >= 2,
    severity: 'Risco Alto',
    message:
      'Não se deve tomar dois anti-inflamatórios diferentes ao mesmo tempo (como ibuprofeno com nimesulida ou diclofenaco), pois não aumenta o alívio e multiplica os riscos para o estômago e os rins.'
  },
  {
    match: (groups) => groups.has('thyroid') && groups.has('gastric'),
    severity: 'Cuidado com Horário',
    message:
      'Protetores gástricos como o omeprazol podem reduzir a absorção da levotiroxina (Puran T4) se tomados juntos. Tome a levotiroxina em jejum e deixe o outro medicamento com intervalo mínimo recomendado pelo médico.'
  }
];

const GENERAL_TOPICS_DB = [
  {
    keywords: ['esqueci', 'atrasei', 'pulei', 'esquecimento', 'perdi o horario', 'perdi a hora'],
    reply:
      'Se você esqueceu uma dose e ainda falta bastante tempo para o próximo horário, tome assim que lembrar. Porém, se já estiver perto da dose seguinte, pule a dose esquecida e retome o horário normal: nunca tome dois comprimidos juntos para compensar. Em remédios críticos (como insulina ou anticoagulantes), confirme a conduta com seu médico.'
  },
  {
    keywords: ['tomei dois', 'dose dobrada', 'duas vezes', 'tomei dobrado', 'exagerei', 'intoxicacao'],
    reply:
      'Se houve ingestão acidental de dose dobrada, observe como está se sentindo e ligue imediatamente para o serviço de saúde, médico ou para o Disque-Intoxicação da Anvisa (0800 722 6001) informando o nome do remédio e a quantidade ingerida. Em caso de sonolência extrema, falta de ar ou tontura forte, vá direto ao pronto-socorro.'
  },
  {
    keywords: ['partir', 'cortar', 'quebrar', 'abrir capsula', 'macerar', 'amassar', 'mastigar'],
    reply:
      'Nem todo comprimido pode ser partido ou amassado! Comprimidos sulcados (com um risco no meio) às vezes podem ser divididos, mas cápsulas, drágeas e comprimidos de liberação prolongada (XR, SR, retard) ou revestidos (como omeprazol) NÃO devem ser abertos nem esmagados, pois podem perder o efeito ou machucar o estômago. Confirme sempre na bula ou com o farmacêutico.'
  },
  {
    keywords: ['alcool', 'cerveja', 'vinho', 'bebida alcoolica', 'beber', 'cachaca'],
    reply:
      'Como regra de segurança, evite bebidas alcoólicas durante o tratamento com medicamentos. O álcool pode causar reações graves com antibióticos como metronidazol, potencializar a sedação perigosa de calmantes (clonazepam, zolpidem), sobrecarregar o fígado junto ao paracetamol e irritar o estômago com anti-inflamatórios.'
  },
  {
    keywords: ['idoso', 'organizar', 'confusao', 'baixa visao', 'cego', 'porta comprimido', 'esquecer remedio'],
    reply:
      'Para ajudar idosos e pessoas com baixa visão a organizar os remédios sem risco de troca: use um porta-comprimidos semanal com divisórias grandes de manhã, tarde e noite; cole etiquetas com letra ampliada ou relevo tátil; mantenha sempre nas embalagens originais e utilize a Lente Visual (Aba 2) e a Voz Neural do MedLens AI para confirmar a caixa antes de tomar.'
  },
  {
    keywords: ['guardar', 'armazenar', 'geladeira', 'banheiro', 'validade', 'vencido'],
    reply:
      'Guarde os medicamentos em local seco, fresco e protegido da luz — evite deixá-los no armário do banheiro ou na cozinha por causa da umidade e do calor. Remédios vencidos perdem eficácia e nunca devem ser tomados. Itens termolábeis, como insulina fechada, ficam na prateleira interna da geladeira (2°C a 8°C), nunca na porta ou no congelador.'
  },
  {
    keywords: ['falta de ar', 'inchaco nos labios', 'dor no peito', 'desmaio', 'anafilaxia', 'emergencia', 'pronto socorro', 'samu'],
    reply:
      'Atenção: falta de ar intensa, dor ou aperto no peito, inchaço nos lábios ou na língua, confusão mental súbita ou desmaio são sinais de emergência médica. Pare qualquer medicamento suspeito de causar alergia e procure imediatamente o pronto-socorro ou ligue para o SAMU (192).'
  },
  {
    keywords: ['gravida', 'gestante', 'amamentando', 'amamentacao', 'bebe'],
    reply:
      'Durante a gravidez e a amamentação, nenhum medicamento (nem mesmo analgésicos comuns ou chás) deve ser utilizado sem orientação expressa do obstetra ou pediatra, pois diversas substâncias atravessam a placenta ou passam para o leite materno.'
  },
  {
    keywords: ['dor de cabeca', 'enxaqueca', 'cefaleia'],
    reply:
      'A dor de cabeça leve pode estar ligada a estresse, desidratação, falta de sono ou jejum prolongado; descansar em local calmo e beber água ajuda. Se houver dor súbita e muito forte ("a pior da vida"), febre, rigidez no pescoço, alteração na visão ou formigamento, procure atendimento médico imediato.'
  },
  {
    keywords: ['febre', 'calafrio', 'temperatura'],
    reply:
      'Considera-se febre temperatura axilar a partir de 37,8°C. Ela é uma resposta de defesa do corpo contra infecções ou inflamações. Mantenha hidratação com água, roupas leves e só use antitérmico conforme orientação médica. Febre acima de 39°C, persistente por mais de 48-72 horas ou acompanhada de falta de ar e prostração exige avaliação médica.'
  },
  {
    keywords: ['azia', 'queimacao', 'refluxo', 'gastrite', 'dor de estomago'],
    reply:
      'Azia e queimação costumam piorar com alimentos muito gordurosos, frituras, café, álcool, refrigerantes e ao deitar logo após comer. Fazer refeições menores e aguardar cerca de 2 horas antes de deitar ajuda bastante; se for frequente ou houver dor intensa, procure avaliação médica antes de usar protetores gástricos continuamente.'
  },
  {
    keywords: ['tosse', 'garganta', 'gripe', 'resfriado'],
    reply:
      'Quadros leves de gripe, dor de garganta ou tosse melhoram com bastante hidratação, repouso e lavagem nasal com soro fisiológico. Antibióticos não funcionam contra vírus e só devem ser usados se o médico confirmar infecção bacteriana. Falta de ar, febre alta persistente ou chiado no peito pedem consulta médica.'
  }
];

module.exports = {
  MEDICATIONS_DB,
  BIOMARKERS_DB,
  INTERACTION_RULES,
  GENERAL_TOPICS_DB
};
