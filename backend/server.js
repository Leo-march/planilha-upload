require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { NlpManager } = require('node-nlp');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 4000;

// CORS para Next.js (porta 3000)
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.csv') {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos .xlsx e .csv são permitidos!'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  }
});

app.use(express.static('public'));
app.use(express.json());

// ==================== CONFIGURAÇÃO NLP ====================
let nlpManager = null;
let nlpReady = false;

async function inicializarNLP() {
  console.log('🤖 [ALGORITMO] Configurando modelo NLP...');
  
  const manager = new NlpManager({ languages: ['pt'], forceNER: true });
  const trainingPath = path.join(__dirname, 'training-data.json');
  
  if (!fs.existsSync(trainingPath)) {
    console.error('❌ [ALGORITMO] training-data.json não encontrado!');
    return await treinarPadrao(manager);
  }
  
  try {
    const trainingData = JSON.parse(fs.readFileSync(trainingPath, 'utf-8'));
    console.log('\n📚 [ALGORITMO] Carregando dados de treinamento:');
    
    let totalExemplos = 0;
    
    if (trainingData.preventiva) {
      trainingData.preventiva.forEach(doc => {
        manager.addDocument('pt', doc, 'preventiva');
      });
      console.log(`   ✅ PREVENTIVA: ${trainingData.preventiva.length} exemplos`);
      totalExemplos += trainingData.preventiva.length;
    }
    
    if (trainingData.corretiva_programada) {
      trainingData.corretiva_programada.forEach(doc => {
        manager.addDocument('pt', doc, 'corretiva_programada');
      });
      console.log(`   ✅ CORRETIVA_PROGRAMADA: ${trainingData.corretiva_programada.length} exemplos`);
      totalExemplos += trainingData.corretiva_programada.length;
    }
    
    if (trainingData.preditiva) {
      trainingData.preditiva.forEach(doc => {
        manager.addDocument('pt', doc, 'preditiva');
      });
      console.log(`   ✅ PREDITIVA: ${trainingData.preditiva.length} exemplos`);
      totalExemplos += trainingData.preditiva.length;
    }
    
    await manager.train();
    manager.save();
    
    console.log('\n✅ [ALGORITMO] Modelo NLP treinado com sucesso!');
    console.log(`   📊 Total de exemplos: ${totalExemplos}\n`);
    
    nlpReady = true;
    return manager;
    
  } catch (err) {
    console.error('❌ [ALGORITMO] Erro ao carregar training-data.json:', err.message);
    return await treinarPadrao(manager);
  }
}

async function treinarPadrao(manager) {
  console.log('\n⚠️  [ALGORITMO] Usando treinamento padrão...');
  
  const preventivas = [
    'preventiva manutencao periodica', 'inspecao programada equipamento',
    'verificacao preventiva mensal', 'servico preventivo rotina',
    'manutencao preventiva', 'revisao periodica sistema'
  ];
  
  const programadas = [
    'corretiva programada reparo', 'manutencao corretiva agendada',
    'reparo programado equipamento', 'correcao planejada defeito'
  ];
  
  preventivas.forEach(doc => manager.addDocument('pt', doc, 'preventiva'));
  programadas.forEach(doc => manager.addDocument('pt', doc, 'corretiva_programada'));
  
  await manager.train();
  manager.save();
  
  nlpReady = true;
  return manager;
}

inicializarNLP().then(manager => {
  nlpManager = manager;
}).catch(err => {
  console.error('❌ [ALGORITMO] Erro ao inicializar NLP:', err);
});

// ==================== FUNÇÕES AUXILIARES ====================

function normalizarTexto(texto) {
  if (!texto) return '';
  return texto
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function calcularDiasAntecedencia(dtInicio, previstoInicio) {
  try {
    const parseData = (data) => {
      if (!data) return new Date();
      if (typeof data === 'number') {
        const date = XLSX.SSF.parse_date_code(data);
        return new Date(date.y, date.m - 1, date.d);
      }
      if (typeof data === 'string') {
        const partes = data.split('/');
        if (partes.length === 3) {
          return new Date(partes[2], partes[1] - 1, partes[0]);
        }
      }
      return new Date(data);
    };

    const dt1 = parseData(dtInicio);
    const dt2 = parseData(previstoInicio);
    return Math.floor((dt2 - dt1) / (1000 * 60 * 60 * 24));
  } catch (err) {
    return -1;
  }
}

// ==================== CLASSIFICAÇÃO ====================

async function classificarOS(os, index) {
  const servicoRaw = os['SERVICO'] || os['Servico'] || os['DESCRIÇÃO'] || os['Descrição'] || os['Serviço'] || '';
  const nomeBem = os['Nome do Bem'] || os['NOME DO BEM'] || '';
  const linha = os['Linha'] || os['LINHA'] || '';
  const area = os['area de manutenção'] || os['Area'] || os['AREA'] || '';
  
  if (!servicoRaw || servicoRaw.toString().trim().length < 3) {
    return { tipo: 'REVISAR', confianca: 0, metodo: 'texto_vazio' };
  }
  
  const servicoStr = servicoRaw.toString();
  const temPreventiva = /preventiv/i.test(servicoStr);
  const temCorretiva = /corretiv/i.test(servicoStr);
  
  if (temPreventiva) {
    return { tipo: 'PREVENTIVA', confianca: 99, metodo: 'regra_palavra_chave' };
  }
  
  const diasAntecedencia = calcularDiasAntecedencia(
    os['Dt. Inicio'] || os['Dt. Início'] || os['DT. INICIO'],
    os['Previsto Inicio'] || os['Previsto Início'] || os['PREVISTO INICIO']
  );
  
  if (temCorretiva && diasAntecedencia > 0) {
    return { tipo: 'CORRETIVA_PROGRAMADA', confianca: 90, metodo: 'regra_dias' };
  }
  
  if (!nlpManager || !nlpReady) {
    return { tipo: 'REVISAR', confianca: 0, metodo: 'nlp_indisponivel' };
  }
  
  const textoCompleto = normalizarTexto(`${nomeBem} ${servicoStr} ${linha} ${area}`);
  
  try {
    const resultado = await nlpManager.process('pt', textoCompleto);
    
    const mapeamento = {
      'preventiva': 'PREVENTIVA',
      'corretiva_programada': 'CORRETIVA_PROGRAMADA',
      'preditiva': 'PREDITIVA'
    };
    
    const tipo = mapeamento[resultado.intent] || 'REVISAR';
    const confianca = Math.round((resultado.score || 0) * 100);
    
    if (confianca < 35 || !resultado.intent || resultado.intent === 'None') {
      return { tipo: 'REVISAR', confianca, metodo: 'nlp_baixa_confianca' };
    }
    
    return { tipo, confianca, metodo: 'nlp' };
    
  } catch (err) {
    return { tipo: 'REVISAR', confianca: 0, metodo: 'nlp_erro' };
  }
}

// ==================== ENDPOINT PRINCIPAL ====================

app.post('/api/processar', upload.single('arquivo'), async (req, res) => {
  const processId = Date.now();
  console.log('\n' + '='.repeat(80));
  console.log(`📥 [${processId}] PROCESSAMENTO INICIADO`);
  console.log('='.repeat(80));
  
  try {
    if (!req.file) {
      return res.status(400).json({ 
        erro: 'Nenhum arquivo enviado',
        etapa: 'upload'
      });
    }

    console.log(`📄 [${processId}] Arquivo: ${req.file.originalname}`);

    if (!nlpManager || !nlpReady) {
      return res.status(503).json({ 
        erro: 'Sistema ainda inicializando. Aguarde alguns segundos.',
        etapa: 'inicializacao'
      });
    }

    // ========== LER PLANILHA ==========
    console.log(`📖 [${processId}] Lendo planilha...`);
    
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    let dados = XLSX.utils.sheet_to_json(sheet);

    console.log(`✅ [${processId}] ${dados.length} linhas encontradas`);

    if (dados.length === 0) {
      throw new Error('Planilha vazia ou formato inválido');
    }

    // Corrigir cabeçalho
    const primeiraLinha = dados[0];
    const colunasDetectadas = Object.keys(primeiraLinha);
    
    if (colunasDetectadas.some(col => col.includes('__EMPTY'))) {
      const novoCabecalho = Object.values(primeiraLinha);
      dados = dados.slice(1).map(linha => {
        const novaLinha = {};
        Object.keys(linha).forEach((chave, index) => {
          const novoNome = novoCabecalho[index] || chave;
          novaLinha[novoNome] = linha[chave];
        });
        return novaLinha;
      });
    }

    // ========== PROCESSAR ==========
    console.log(`🔄 [${processId}] Classificando...`);
    const resultados = [];
    const resumo = {};
    let somaConfianca = 0;

    for (let i = 0; i < dados.length; i++) {
      const os = dados[i];
      const classificacao = await classificarOS(os, i);

      resultados.push({
        ...os,
        Classificacao: classificacao.tipo,
        Confianca: classificacao.confianca + '%',
        Metodo: classificacao.metodo
      });

      resumo[classificacao.tipo] = (resumo[classificacao.tipo] || 0) + 1;
      somaConfianca += classificacao.confianca;
    }

    const confiancaMedia = Math.round(somaConfianca / dados.length);

    // ========== SALVAR ==========
    const ws = XLSX.utils.json_to_sheet(resultados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Resultado');

    if (!fs.existsSync('downloads')) {
      fs.mkdirSync('downloads');
    }
    
    const nomeArquivo = `resultado_${processId}.xlsx`;
    const caminho = path.join(__dirname, 'downloads', nomeArquivo);
    XLSX.writeFile(wb, caminho);

    // Limpar upload
    fs.unlinkSync(req.file.path);

    console.log(`✅ [${processId}] CONCLUÍDO! Confiança: ${confiancaMedia}%`);
    console.log('='.repeat(80) + '\n');

    // ========== RESPOSTA ==========
    res.json({
      sucesso: true,
      processo_id: processId,
      total: dados.length,
      confianca_media: confiancaMedia,
      resumo,
      arquivo_download: nomeArquivo,
      preview: resultados.slice(0, 5), // Primeiras 5 linhas
      timestamp: new Date().toISOString()
    });

  } catch (erro) {
    console.error(`❌ [${processId}] ERRO:`, erro.message);
    
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      erro: erro.message,
      processo_id: processId
    });
  }
});

// ==================== DOWNLOAD ====================

app.get('/api/download/:arquivo', (req, res) => {
  const caminho = path.join(__dirname, 'downloads', req.params.arquivo);
  if (fs.existsSync(caminho)) {
    return res.download(caminho, 'resultado_classificado.xlsx');
  }
  res.status(404).json({ erro: 'Arquivo não encontrado' });
});

// ==================== HEALTH CHECK ====================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    nlp: nlpReady ? 'pronto' : 'inicializando',
    timestamp: new Date().toISOString()
  });
});

// ==================== INICIAR ====================

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 SERVIDOR BACKEND INICIADO');
  console.log('='.repeat(80));
  console.log(`🌐 API: http://localhost:${PORT}`);
  console.log(`🤖 NLP: ${nlpReady ? '✅ Pronto' : '⏳ Inicializando...'}`);
  console.log(`📡 Endpoints:`);
  console.log(`   POST /api/processar - Upload e processamento`);
  console.log(`   GET  /api/download/:arquivo - Download do resultado`);
  console.log(`   GET  /api/health - Status do sistema`);
  console.log('='.repeat(80) + '\n');
});