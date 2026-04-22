// === NorteImagem — Controle Financeiro v1.0 ===
// Adaptação do PWA da Distribuidora para Clínica de Radiologia Odontológica

let pacientes = [];
let atendimentos = [];
let exames_config = [];
let saidas = [];

let appDb = null;

const LOGO_SRC = 'logo-norte-imagem.png';
const LS_PACIENTES = 'norteImagem_pacientes';
const LS_ATENDIMENTOS = 'norteImagem_atendimentos';
const LS_EXAMES = 'norteImagem_exames';
const LS_SAIDAS = 'norteImagem_saidas';


// Exames padrão iniciais
const EXAMES_PADRAO = [
  { id: 'e1', nome: 'Radiografia Intraoral' },
  { id: 'e2', nome: 'Radiografia Panorâmica' },
  { id: 'e3', nome: 'Tomografia Computadorizada' },
  { id: 'e4', nome: 'Telerradiografia' },
  { id: 'e5', nome: 'Radiografia Oclusal' }
];

// Categorias de saída
const CATEGORIAS_SAIDA = ['Manutenção', 'Insumos', 'Funcionários', 'Radiologista', 'Outros'];

// Formas de pagamento
const FORMAS_PAGAMENTO = ['Dinheiro', 'Pix', 'Cartão'];

// Utility Functions
const byId = (id) => document.getElementById(id);
const fmtMoney = (v) => 'R$ ' + Number(v || 0).toFixed(2);
const todayKey = (ts) => new Date(ts).toISOString().slice(0, 10);
const sameDayISO = (ts, ref) => todayKey(ts) === todayKey(ref);
const sameMonth = (ts, d) => {
  const x = new Date(ts), y = new Date(d);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth();
};

function escapeHtml(s) {
  return String(s || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function toast(msg) {
  const t = byId('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
}

// === LocalStorage Management ===
function carregarDados() {
  try {
    pacientes = JSON.parse(localStorage.getItem(LS_PACIENTES) || '[]');
    atendimentos = JSON.parse(localStorage.getItem(LS_ATENDIMENTOS) || '[]');
    exames_config = JSON.parse(localStorage.getItem(LS_EXAMES) || 'null') || EXAMES_PADRAO;
    saidas = JSON.parse(localStorage.getItem(LS_SAIDAS) || '[]');

  } catch (e) {
    pacientes = [];
    atendimentos = [];
    exames_config = EXAMES_PADRAO;
    saidas = [];

  }
  salvarDados();
}

function salvarDados() {
  localStorage.setItem(LS_PACIENTES, JSON.stringify(pacientes));
  localStorage.setItem(LS_ATENDIMENTOS, JSON.stringify(atendimentos));
  localStorage.setItem(LS_EXAMES, JSON.stringify(exames_config));
  localStorage.setItem(LS_SAIDAS, JSON.stringify(saidas));

}

// === IndexedDB Management ===
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('norteImagem_db', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('atendimentos')) {
        db.createObjectStore('atendimentos', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pacientes')) {
        db.createObjectStore('pacientes', { keyPath: 'id' });
      }
    };
    req.onsuccess = (e) => {
      appDb = e.target.result;
      resolve(appDb);
    };
    req.onerror = () => reject(req.error);
  });
}

function getStore(name, mode = 'readonly') {
  return appDb.transaction(name, mode).objectStore(name);
}

function idbGetAll(name) {
  return new Promise((resolve, reject) => {
    const req = getStore(name).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(name, value) {
  return new Promise((resolve, reject) => {
    const tx = appDb.transaction(name, 'readwrite');
    const req = tx.objectStore(name).put(value);
    req.onsuccess = () => resolve(value);
    req.onerror = () => reject(req.error);
  });
}

// === UI Functions ===
function renderScreen(title, subtitle, bodyHTML) {
  byId('home').classList.add('hidden');
  const c = byId('conteudo');
  c.classList.remove('hidden');
  byId('page-title').textContent = title;
  byId('page-subtitle').textContent = subtitle || '';
  c.innerHTML = `
    <div class="section-shell">
      <div class="section-head">
        <button class="back-btn" id="btn-back-home">← Voltar</button>
        <h1 class="section-title">${escapeHtml(title)}</h1>
        ${subtitle ? `<div class="section-subtitle">${escapeHtml(subtitle)}</div>` : ''}
      </div>
      ${bodyHTML}
    </div>
  `;
  byId('btn-back-home').onclick = showHome;
  updateNavActive();
}

function showHome() {
  byId('conteudo').classList.add('hidden');
  byId('conteudo').innerHTML = '';
  byId('home').classList.remove('hidden');
  updateNavActive();
  updateHomeStats();
}

function updateNavActive() {
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
}

function setNavActive(btnId) {
  updateNavActive();
  const btn = byId(btnId);
  if (btn) btn.classList.add('active');
}

function updateHomeStats() {
  const today = todayKey(Date.now());
  const todayAtendimentos = atendimentos.filter(a => sameDayISO(a.ts, Date.now()));
  const totalHoje = todayAtendimentos.reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const saldoCaixa = calcularSaldoCaixa();

  byId('stat-atendimentos').textContent = todayAtendimentos.length;
  byId('stat-total').textContent = fmtMoney(totalHoje);
  byId('stat-caixa').textContent = fmtMoney(saldoCaixa);
}

function openModal(title, bodyHTML, onConfirm) {
  byId('modal-title').textContent = title;
  byId('modal-body').innerHTML = bodyHTML;
  byId('modal').classList.remove('hidden');
  byId('modal-close-btn').onclick = () => byId('modal').classList.add('hidden');
  byId('modal-cancel').onclick = () => byId('modal').classList.add('hidden');
  byId('modal-confirm').onclick = async () => {
    const ok = onConfirm ? await onConfirm() : true;
    if (ok !== false) byId('modal').classList.add('hidden');
  };
}

// === Pacientes ===
async function showPacientes() {
  setNavActive('btn-pacientes');
  renderScreen('Pacientes', 'Cadastro e gerenciamento de pacientes', `
    <div class="card">
      <form id="form-paciente" class="form-grid">
        <input type="hidden" id="pac-id">
        <div><label class="lbl">Nome</label><input class="input-big" id="pac-nome" required></div>
        <div class="form-grid two">
          <div><label class="lbl">Telefone</label><input class="input-big" id="pac-telefone"></div>
          <div><label class="lbl">Observação</label><input class="input-big" id="pac-obs"></div>
        </div>
        <button class="btn-primary" type="submit">Salvar Paciente</button>
      </form>
    </div>

    <div class="card">
      <h3>Pacientes Cadastrados</h3>
      <div id="lista-pacientes" class="stack"></div>
    </div>
  `);

  byId('form-paciente').onsubmit = async (e) => {
    e.preventDefault();
    const id = byId('pac-id').value || 'pac_' + Date.now();
    const nome = (byId('pac-nome').value || '').trim();
    if (!nome) { toast('Nome obrigatório'); return; }
    
    const idx = pacientes.findIndex(p => p.id === id);
    const pac = { id, nome, telefone: byId('pac-telefone').value || '', obs: byId('pac-obs').value || '', ts: Date.now() };
    
    if (idx >= 0) pacientes[idx] = pac;
    else pacientes.push(pac);
    
    salvarDados();
    toast(idx >= 0 ? 'Paciente atualizado' : 'Paciente cadastrado');
    byId('form-paciente').reset();
    byId('pac-id').value = '';
    renderListaPacientes();
  };

  renderListaPacientes();
}

function renderListaPacientes() {
  const lista = byId('lista-pacientes');
  if (!pacientes.length) {
    lista.innerHTML = '<p class="report-empty">Nenhum paciente cadastrado</p>';
    return;
  }
  lista.innerHTML = pacientes.map(p => `
    <div class="list-item">
      <div class="li-desc">
        <strong>${escapeHtml(p.nome)}</strong>
        <p class="li-meta">${p.telefone ? 'Tel: ' + escapeHtml(p.telefone) : 'Sem telefone'}</p>
        ${p.obs ? `<p class="li-meta">Obs: ${escapeHtml(p.obs)}</p>` : ''}
      </div>
      <div class="li-actions">
        <button class="btn-small" onclick="editarPaciente('${p.id}')">Editar</button>
        <button class="btn-small" onclick="deletarPaciente('${p.id}')" style="background:#ffe0e0;color:#c62828;">Excluir</button>
      </div>
    </div>
  `).join('');
}

function editarPaciente(id) {
  const pac = pacientes.find(p => p.id === id);
  if (!pac) return;
  byId('pac-id').value = id;
  byId('pac-nome').value = pac.nome;
  byId('pac-telefone').value = pac.telefone || '';
  byId('pac-obs').value = pac.obs || '';
  document.querySelector('#form-paciente input').focus();
}

function deletarPaciente(id) {
  if (!confirm('Excluir este paciente?')) return;
  pacientes = pacientes.filter(p => p.id !== id);
  salvarDados();
  toast('Paciente excluído');
  renderListaPacientes();
}

// === Exames ===
async function showExames() {
  setNavActive('btn-exames');
  renderScreen('Exames', 'Cadastro dinâmico de tipos de exames', `
    <div class="card">
      <form id="form-exame" class="form-grid">
        <input type="hidden" id="exam-id">
        <div><label class="lbl">Nome do Exame</label><input class="input-big" id="exam-nome" required></div>
        <button class="btn-primary" type="submit">Salvar Exame</button>
      </form>
    </div>

    <div class="card">
      <h3>Exames Disponíveis</h3>
      <div id="lista-exames" class="stack"></div>
    </div>
  `);

  byId('form-exame').onsubmit = (e) => {
    e.preventDefault();
    const id = byId('exam-id').value || 'exam_' + Date.now();
    const nome = (byId('exam-nome').value || '').trim();
    if (!nome) { toast('Nome obrigatório'); return; }
    
    const idx = exames_config.findIndex(ex => ex.id === id);
    const exam = { id, nome };
    
    if (idx >= 0) exames_config[idx] = exam;
    else exames_config.push(exam);
    
    salvarDados();
    toast(idx >= 0 ? 'Exame atualizado' : 'Exame cadastrado');
    byId('form-exame').reset();
    byId('exam-id').value = '';
    renderListaExames();
  };

  renderListaExames();
}

function renderListaExames() {
  const lista = byId('lista-exames');
  if (!exames_config.length) {
    lista.innerHTML = '<p class="report-empty">Nenhum exame cadastrado</p>';
    return;
  }
  lista.innerHTML = exames_config.map(ex => `
    <div class="list-item">
      <div class="li-desc">${escapeHtml(ex.nome)}</div>
      <div class="li-actions">
        <button class="btn-small" onclick="editarExame('${ex.id}')">Editar</button>
        <button class="btn-small" onclick="deletarExame('${ex.id}')" style="background:#ffe0e0;color:#c62828;">Excluir</button>
      </div>
    </div>
  `).join('');
}

function editarExame(id) {
  const exam = exames_config.find(ex => ex.id === id);
  if (!exam) return;
  byId('exam-id').value = id;
  byId('exam-nome').value = exam.nome;
  byId('exam-nome').focus();
}

function deletarExame(id) {
  if (!confirm('Excluir este exame?')) return;
  exames_config = exames_config.filter(ex => ex.id !== id);
  salvarDados();
  toast('Exame excluído');
  renderListaExames();
}

// === Atendimentos ===
async function showAtendimento() {
  setNavActive('btn-atendimento');
  renderScreen('Registrar Atendimento', 'Novo atendimento com paciente, exame e pagamento', `
    <div class="card">
      <form id="form-atendimento" class="form-grid">
        <input type="hidden" id="atend-id">
        
        <div>
          <label class="lbl">Paciente *</label>
          <select class="input-big" id="atend-paciente" required>
            <option value="">Selecionar paciente...</option>
            ${pacientes.map(p => `<option value="${p.id}">${escapeHtml(p.nome)}</option>`).join('')}
          </select>
          <button type="button" class="btn-small" style="margin-top:6px;" onclick="openNewPacienteModal()">+ Novo Paciente</button>
        </div>

        <div>
          <label class="lbl">Exame *</label>
          <select class="input-big" id="atend-exame" required>
            <option value="">Selecionar exame...</option>
            ${exames_config.map(ex => `<option value="${ex.id}">${escapeHtml(ex.nome)}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="lbl">Forma de Pagamento *</label>
          <select class="input-big" id="atend-pagamento" required>
            <option value="">Selecionar...</option>
            ${FORMAS_PAGAMENTO.map(f => `<option value="${f}">${f}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="lbl">Valor (R$) *</label>
          <input type="number" class="input-big" id="atend-valor" step="0.01" min="0" required>
        </div>

        <div>
          <label class="lbl">Observação</label>
          <textarea class="input-big" id="atend-obs"></textarea>
        </div>

        <button class="btn-primary" type="submit">Registrar Atendimento</button>
      </form>
    </div>

    <div class="card">
      <h3>Atendimentos de Hoje</h3>
      <div id="lista-atendimentos-hoje" class="stack"></div>
    </div>
  `);

  byId('form-atendimento').onsubmit = (e) => {
    e.preventDefault();
    const pacId = byId('atend-paciente').value;
    const examId = byId('atend-exame').value;
    const pagto = byId('atend-pagamento').value;
    const valor = Number(byId('atend-valor').value || 0);

    if (!pacId || !examId || !pagto || valor <= 0) {
      toast('Preencha todos os campos obrigatórios');
      return;
    }

    const atend = {
      id: byId('atend-id').value || 'atend_' + Date.now(),
      paciente_id: pacId,
      exame_id: examId,
      pagamento: pagto,
      valor: valor,
      obs: byId('atend-obs').value || '',
      ts: Date.now()
    };

    atendimentos.push(atend);
    salvarDados();
    toast('Atendimento registrado com sucesso');
    byId('form-atendimento').reset();
    renderAtendimentosHoje();
    updateHomeStats();
  };

  renderAtendimentosHoje();
}

function renderAtendimentosHoje() {
  const lista = byId('lista-atendimentos-hoje');
  const hoje = atendimentos.filter(a => sameDayISO(a.ts, Date.now()));
  
  if (!hoje.length) {
    lista.innerHTML = '<p class="report-empty">Nenhum atendimento registrado hoje</p>';
    return;
  }

  lista.innerHTML = hoje.map(a => {
    const pac = pacientes.find(p => p.id === a.paciente_id);
    const exam = exames_config.find(ex => ex.id === a.exame_id);
    return `
      <div class="list-item">
        <div class="li-desc">
          <strong>${escapeHtml(pac?.nome || 'Paciente desconhecido')}</strong>
          <p class="li-meta">${exam?.nome || 'Exame desconhecido'} • ${a.pagamento}</p>
          <p class="li-meta" style="color:#ff9500;font-weight:600;">${fmtMoney(a.valor)}</p>
        </div>
        <div class="li-actions">
          <button class="btn-small" onclick="deletarAtendimento('${a.id}')" style="background:#ffe0e0;color:#c62828;">Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

function deletarAtendimento(id) {
  if (!confirm('Excluir este atendimento?')) return;
  atendimentos = atendimentos.filter(a => a.id !== id);
  salvarDados();
  toast('Atendimento excluído');
  renderAtendimentosHoje();
  updateHomeStats();
}

function openNewPacienteModal() {
  openModal('Novo Paciente', `
    <label>Nome</label>
    <input type="text" id="modal-pac-nome" placeholder="Nome do paciente" required>
    <label>Telefone</label>
    <input type="text" id="modal-pac-tel" placeholder="Telefone (opcional)">
    <label>Observação</label>
    <input type="text" id="modal-pac-obs" placeholder="Observação (opcional)">
  `, () => {
    const nome = (byId('modal-pac-nome').value || '').trim();
    if (!nome) { toast('Nome obrigatório'); return false; }
    
    const pac = {
      id: 'pac_' + Date.now(),
      nome,
      telefone: byId('modal-pac-tel').value || '',
      obs: byId('modal-pac-obs').value || '',
      ts: Date.now()
    };
    
    pacientes.push(pac);
    salvarDados();
    toast('Paciente cadastrado');
    
    // Atualizar select
    const select = byId('atend-paciente');
    const option = document.createElement('option');
    option.value = pac.id;
    option.textContent = pac.nome;
    select.appendChild(option);
    select.value = pac.id;
    
    return true;
  });
}

// === Saídas ===
async function showSaidas() {
  setNavActive('btn-saidas');
  renderScreen('Saídas', 'Registrar despesas e saídas', `
    <div class="card">
      <form id="form-saida" class="form-grid">
        <input type="hidden" id="saida-id">
        
        <div>
          <label class="lbl">Categoria *</label>
          <select class="input-big" id="saida-categoria" required>
            <option value="">Selecionar categoria...</option>
            ${CATEGORIAS_SAIDA.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="lbl">Descrição</label>
          <input class="input-big" id="saida-desc">
        </div>

        <div>
          <label class="lbl">Valor (R$) *</label>
          <input type="number" class="input-big" id="saida-valor" step="0.01" min="0" required>
        </div>

        <div>
          <label class="lbl">Forma de Pagamento *</label>
          <select class="input-big" id="saida-pagamento" required>
            <option value="">Selecionar...</option>
            <option value="Dinheiro">Dinheiro</option>
            <option value="Pix">Pix</option>
          </select>
        </div>

        <button class="btn-primary" type="submit">Registrar Saída</button>
      </form>
    </div>

    <div class="card">
      <h3>Saídas de Hoje</h3>
      <div id="lista-saidas-hoje" class="stack"></div>
    </div>
  `);

  byId('form-saida').onsubmit = (e) => {
    e.preventDefault();
    const categoria = byId('saida-categoria').value;
    const valor = Number(byId('saida-valor').value || 0);
    const pagto = byId('saida-pagamento').value;

    if (!categoria || !pagto || valor <= 0) {
      toast('Preencha todos os campos obrigatórios');
      return;
    }

    const saida = {
      id: byId('saida-id').value || 'saida_' + Date.now(),
      categoria,
      descricao: byId('saida-desc').value || '',
      valor,
      pagamento: pagto,
      ts: Date.now()
    };

    saidas.push(saida);
    salvarDados();
    toast('Saída registrada');
    byId('form-saida').reset();
    renderSaidasHoje();
    updateHomeStats();
  };

  renderSaidasHoje();
}

function renderSaidasHoje() {
  const lista = byId('lista-saidas-hoje');
  const hoje = saidas.filter(s => sameDayISO(s.ts, Date.now()));
  
  if (!hoje.length) {
    lista.innerHTML = '<p class="report-empty">Nenhuma saída registrada hoje</p>';
    return;
  }

  lista.innerHTML = hoje.map(s => `
    <div class="list-item">
      <div class="li-desc">
        <strong>${escapeHtml(s.categoria)}</strong>
        ${s.descricao ? `<p class="li-meta">${escapeHtml(s.descricao)}</p>` : ''}
        <p class="li-meta">${s.pagamento}</p>
      </div>
      <div style="text-align:right;">
        <p style="margin:0;color:#e74c3c;font-weight:600;">-${fmtMoney(s.valor)}</p>
        <button class="btn-small" onclick="deletarSaida('${s.id}')" style="background:#ffe0e0;color:#c62828;margin-top:4px;">Excluir</button>
      </div>
    </div>
  `).join('');
}

function deletarSaida(id) {
  if (!confirm('Excluir esta saída?')) return;
  saidas = saidas.filter(s => s.id !== id);
  salvarDados();
  toast('Saída excluída');
  renderSaidasHoje();
  updateHomeStats();
}

// === Caixa ===
async function showCaixa() {
  setNavActive('btn-caixa');
  
  // Get today's data
  const atendHoje = atendimentos.filter(a => sameDayISO(a.ts, Date.now()));
  const saidasHoje = saidas.filter(s => sameDayISO(s.ts, Date.now()));
  
  // Calculate totals by payment method
  const totalDinheiro = atendHoje.filter(a => a.pagamento === 'Dinheiro').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalPix = atendHoje.filter(a => a.pagamento === 'Pix').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalCartao = atendHoje.filter(a => a.pagamento === 'Cartão').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalEntradas = totalDinheiro + totalPix + totalCartao;
  
  const saidasDinheiro = saidasHoje.filter(s => s.pagamento === 'Dinheiro').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const saidasPix = saidasHoje.filter(s => s.pagamento === 'Pix').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const totalSaidas = saidasDinheiro + saidasPix;
  
  // Calculate balances
  const saldoDinheiro = totalDinheiro - saidasDinheiro;
  const saldoPix = totalPix - saidasPix;
  const saldoTotal = saldoDinheiro + saldoPix;
  
  // Combine all movements (atendimentos + saidas) and sort by date (newest first)
  const movimentacoes = [
    ...atendHoje.map(a => ({
      tipo: 'entrada',
      descricao: a.exame,
      paciente: a.paciente,
      pagamento: a.pagamento,
      valor: Number(a.valor || 0),
      ts: a.ts
    })),
    ...saidasHoje.map(s => ({
      tipo: 'saida',
      descricao: s.categoria,
      paciente: s.descricao,
      pagamento: s.pagamento,
      valor: Number(s.valor || 0),
      ts: s.ts
    }))
  ].sort((a, b) => b.ts - a.ts);
  
  renderScreen('Caixa', 'Movimentações e saldo do dia', `
    <div class="card">
      <h3>Resumo do Dia</h3>
      <div class="report-kpi">
        <div class="kpi-line">
          <strong>Total de Atendimentos:</strong>
          <span class="value">${atendHoje.length}</span>
        </div>
        <div class="kpi-line">
          <strong>Total em Dinheiro:</strong>
          <span class="value" style="color:#2ecc71;">${fmtMoney(totalDinheiro)}</span>
        </div>
        <div class="kpi-line">
          <strong>Total em Pix:</strong>
          <span class="value" style="color:#2ecc71;">${fmtMoney(totalPix)}</span>
        </div>
        <div class="kpi-line">
          <strong>Total em Cartão:</strong>
          <span class="value" style="color:#2ecc71;">${fmtMoney(totalCartao)}</span>
        </div>
        <div class="sep"></div>
        <div class="kpi-line" style="font-weight:700;">
          <strong>Total Entradas:</strong>
          <span class="value" style="color:#2ecc71;">${fmtMoney(totalEntradas)}</span>
        </div>
      </div>
    </div>
    
    <div class="card">
      <h3>Saías do Dia</h3>
      <div class="report-kpi">
        <div class="kpi-line">
          <strong>Saías (Dinheiro):</strong>
          <span class="value" style="color:#e74c3c;">-${fmtMoney(saidasDinheiro)}</span>
        </div>
        <div class="kpi-line">
          <strong>Saías (Pix):</strong>
          <span class="value" style="color:#e74c3c;">-${fmtMoney(saidasPix)}</span>
        </div>
        <div class="sep"></div>
        <div class="kpi-line" style="font-weight:700;">
          <strong>Total Saías:</strong>
          <span class="value" style="color:#e74c3c;">-${fmtMoney(totalSaidas)}</span>
        </div>
      </div>
    </div>
    
    <div class="card" style="background:#f0f8ff;border-left:4px solid #ff9500;">
      <h3 style="color:#ff9500;">Fechamento do Dia</h3>
      <div class="report-kpi">
        <div class="kpi-line">
          <strong>Saldo Dinheiro:</strong>
          <span class="value" style="color:${saldoDinheiro >= 0 ? '#2ecc71' : '#e74c3c'};font-weight:700;">${fmtMoney(saldoDinheiro)}</span>
        </div>
        <div class="kpi-line">
          <strong>Saldo Pix:</strong>
          <span class="value" style="color:${saldoPix >= 0 ? '#2ecc71' : '#e74c3c'};font-weight:700;">${fmtMoney(saldoPix)}</span>
        </div>
        <div class="sep"></div>
        <div class="kpi-line" style="font-weight:700;font-size:18px;color:#ff9500;">
          <strong>Saldo Total:</strong>
          <span class="value" style="color:${saldoTotal >= 0 ? '#2ecc71' : '#e74c3c'};">${fmtMoney(saldoTotal)}</span>
        </div>
      </div>
    </div>
    
    <div class="card">
      <h3>Movimentações do Dia</h3>
      ${movimentacoes.length ? `
        <div class="stack">
          ${movimentacoes.map((mov, idx) => `
            <div class="list-item" style="border-left:4px solid ${mov.tipo === 'entrada' ? '#2ecc71' : '#e74c3c'};">
              <div class="li-desc">
                <strong>${mov.tipo === 'entrada' ? '+ Entrada' : '- Saída'}</strong>
                <p class="li-meta">${escapeHtml(mov.descricao)}</p>
                ${mov.paciente ? `<p class="li-meta" style="font-size:12px;color:#666;">${escapeHtml(mov.paciente)}</p>` : ''}
                <p class="li-meta" style="font-size:11px;color:#999;">${mov.pagamento}</p>
              </div>
              <div style="text-align:right;">
                <p style="margin:0;font-weight:600;color:${mov.tipo === 'entrada' ? '#2ecc71' : '#e74c3c'};">${mov.tipo === 'entrada' ? '+' : '-'}${fmtMoney(mov.valor)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="report-empty">Nenhuma movimentação registrada hoje</p>'}
    </div>
  `);
}

// === Cálculos Financeiros ===
function calcularSaldoCaixa() {
  const entradas = atendimentos.reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const saidasDinheiro = saidas.filter(s => s.pagamento === 'Dinheiro').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  return entradas - saidasDinheiro;
}

// === Relatórios ===
async function showRelatorios() {
  setNavActive('btn-relatorios');
  renderScreen('Relatórios', 'Relatórios diários e mensais', `
    <div class="card">
      <div class="btn-row">
        <button class="btn-primary" onclick="gerarRelatorioDiario()">Relatório Diário</button>
        <button class="btn-primary" onclick="gerarRelatorioMensal()">Relatório Mensal</button>
      </div>
    </div>

    <div id="relatorio-container" class="card hidden"></div>
  `);
}

function gerarRelatorioDiario() {
  const hoje = todayKey(Date.now());
  const atendHoje = atendimentos.filter(a => sameDayISO(a.ts, Date.now()));
  const saidasHoje = saidas.filter(s => sameDayISO(s.ts, Date.now()));


  const totalDinheiro = atendHoje.filter(a => a.pagamento === 'Dinheiro').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalPix = atendHoje.filter(a => a.pagamento === 'Pix').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalCartao = atendHoje.filter(a => a.pagamento === 'Cartão').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalGeral = totalDinheiro + totalPix + totalCartao;

  const saidasDinheiro = saidasHoje.filter(s => s.pagamento === 'Dinheiro').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const saidasPix = saidasHoje.filter(s => s.pagamento === 'Pix').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const saldoCaixa = totalDinheiro - saidasDinheiro;
  const saldoPix = totalPix - saidasPix;

  const container = byId('relatorio-container');
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="report-wrap">
      <div class="report-header">
        <img src="${LOGO_SRC}" alt="NorteImagem" class="report-logo">
        <h2 class="report-title">Relatório Diário</h2>
        <div class="report-date">${new Date().toLocaleDateString('pt-BR')}</div>
      </div>

      <div class="report-section">
        <h4>Resumo de Atendimentos</h4>
        <div class="report-kpi">
          <div class="kpi-line">
            <strong>Total de Atendimentos:</strong>
            <span class="value">${atendHoje.length}</span>
          </div>
          <div class="sep"></div>
          <div class="kpi-line">
            <strong>Total em Dinheiro:</strong>
            <span class="value">${fmtMoney(totalDinheiro)}</span>
          </div>
          <div class="kpi-line">
            <strong>Total em Pix:</strong>
            <span class="value">${fmtMoney(totalPix)}</span>
          </div>
          <div class="kpi-line">
            <strong>Total em Cartão:</strong>
            <span class="value">${fmtMoney(totalCartao)}</span>
          </div>
          <div class="sep"></div>
          <div class="kpi-line" style="font-weight:700;font-size:16px;">
            <strong>Total Geral:</strong>
            <span class="value">${fmtMoney(totalGeral)}</span>
          </div>
        </div>
      </div>

      <div class="report-section">
        <h4>Saídas</h4>
        ${saidasHoje.length ? `
          <table class="report-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Descrição</th>
                <th>Pagamento</th>
                <th class="report-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${saidasHoje.map(s => `
                <tr>
                  <td>${escapeHtml(s.categoria)}</td>
                  <td>${escapeHtml(s.descricao || '-')}</td>
                  <td>${s.pagamento}</td>
                  <td class="report-right">${fmtMoney(s.valor)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="report-kpi" style="margin-top:12px;">
            <div class="kpi-line">
              <strong>Total Saídas (Dinheiro):</strong>
              <span class="value" style="color:#e74c3c;">-${fmtMoney(saidasDinheiro)}</span>
            </div>
            <div class="kpi-line">
              <strong>Total Saídas (Pix):</strong>
              <span class="value" style="color:#e74c3c;">-${fmtMoney(saidasPix)}</span>
            </div>
          </div>
        ` : '<p class="report-empty">Nenhuma saída registrada</p>'}
      </div>



      <div class="report-section">
        <h4>Saldo de Caixa</h4>
        <div class="report-kpi">
          <div class="kpi-line">
            <strong>Saldo Dinheiro:</strong>
            <span class="value" style="color:${saldoCaixa >= 0 ? '#2ecc71' : '#e74c3c'};">${fmtMoney(saldoCaixa)}</span>
          </div>
          <div class="kpi-line">
            <strong>Saldo Pix:</strong>
            <span class="value" style="color:${saldoPix >= 0 ? '#2ecc71' : '#e74c3c'};">${fmtMoney(saldoPix)}</span>
          </div>
          <div class="sep"></div>
          <div class="kpi-line" style="font-weight:700;font-size:16px;">
            <strong>Saldo Total:</strong>
            <span class="value" style="color:${(saldoCaixa + saldoPix) >= 0 ? '#2ecc71' : '#e74c3c'};">${fmtMoney(saldoCaixa + saldoPix)}</span>
          </div>
        </div>
      </div>

      <div class="report-actions">
        <button class="btn-primary" onclick="imprimirRelatorio()">Imprimir</button>
        <button class="btn-secondary" onclick="compartilharRelatorio()">Compartilhar</button>
      </div>
    </div>
  `;
}

function gerarRelatorioMensal() {
  const agora = new Date();
  const atendMes = atendimentos.filter(a => sameMonth(a.ts, agora));
  const saidasMes = saidas.filter(s => sameMonth(s.ts, agora));

  // Agrupar por exame
  const porExame = {};
  exames_config.forEach(ex => {
    porExame[ex.id] = { nome: ex.nome, qtd: 0, valor: 0 };
  });
  atendMes.forEach(a => {
    if (porExame[a.exame_id]) {
      porExame[a.exame_id].qtd++;
      porExame[a.exame_id].valor += Number(a.valor || 0);
    }
  });

  // Agrupar saídas por categoria
  const porCategoria = {};
  CATEGORIAS_SAIDA.forEach(cat => {
    porCategoria[cat] = 0;
  });
  saidasMes.forEach(s => {
    porCategoria[s.categoria] = (porCategoria[s.categoria] || 0) + Number(s.valor || 0);
  });

  const totalEntrada = atendMes.reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalSaida = saidasMes.reduce((sum, s) => sum + Number(s.valor || 0), 0);

  const container = byId('relatorio-container');
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="report-wrap">
      <div class="report-header">
        <img src="${LOGO_SRC}" alt="NorteImagem" class="report-logo">
        <h2 class="report-title">Relatório Mensal</h2>
        <div class="report-date">${agora.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</div>
      </div>

      <div class="report-section">
        <h4>Atendimentos por Exame</h4>
        ${Object.values(porExame).some(e => e.qtd > 0) ? `
          <table class="report-table">
            <thead>
              <tr>
                <th>Exame</th>
                <th class="report-right">Quantidade</th>
                <th class="report-right">Valor Total</th>
              </tr>
            </thead>
            <tbody>
              ${Object.values(porExame).filter(e => e.qtd > 0).map(e => `
                <tr>
                  <td>${escapeHtml(e.nome)}</td>
                  <td class="report-right">${e.qtd}</td>
                  <td class="report-right">${fmtMoney(e.valor)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="report-empty">Nenhum atendimento registrado</p>'}
      </div>

      <div class="report-section">
        <h4>Saídas por Categoria</h4>
        ${Object.values(porCategoria).some(v => v > 0) ? `
          <table class="report-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th class="report-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(porCategoria).filter(([_, v]) => v > 0).map(([cat, val]) => `
                <tr>
                  <td>${cat}</td>
                  <td class="report-right">${fmtMoney(val)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="report-empty">Nenhuma saída registrada</p>'}
      </div>

      <div class="report-section">
        <h4>Resumo Financeiro</h4>
        <div class="report-kpi">
          <div class="kpi-line">
            <strong>Total de Atendimentos:</strong>
            <span class="value">${atendMes.length}</span>
          </div>
          <div class="kpi-line">
            <strong>Total Entradas:</strong>
            <span class="value" style="color:#2ecc71;">${fmtMoney(totalEntrada)}</span>
          </div>
          <div class="kpi-line">
            <strong>Total Saídas:</strong>
            <span class="value" style="color:#e74c3c;">-${fmtMoney(totalSaida)}</span>
          </div>
          <div class="sep"></div>
          <div class="kpi-line" style="font-weight:700;font-size:16px;">
            <strong>Resultado:</strong>
            <span class="value" style="color:${(totalEntrada - totalSaida) >= 0 ? '#2ecc71' : '#e74c3c'};">${fmtMoney(totalEntrada - totalSaida)}</span>
          </div>
        </div>
      </div>

      <div class="report-actions">
        <button class="btn-primary" onclick="imprimirRelatorio()">Imprimir</button>
        <button class="btn-secondary" onclick="compartilharRelatorio()">Compartilhar</button>
      </div>
    </div>
  `;
}

function imprimirRelatorio() {
  window.print();
}

async function compartilharRelatorio() {
  try {
    toast('Gerando imagem do relatório...');
    const canvas = await gerarImagemRelatorio();
    canvas.toBlob(async (blob) => {
      const file = new File([blob], 'relatorio-norte-imagem.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Relatório NorteImagem',
          text: 'Relatório Diário - NorteImagem',
          files: [file]
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `relatorio-norte-imagem-${todayKey(Date.now())}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast('Imagem baixada com sucesso');
      }
    });
  } catch (err) {
    toast('Erro ao gerar imagem: ' + err.message);
  }
}

async function gerarImagemRelatorio() {
  const atendHoje = atendimentos.filter(a => sameDayISO(a.ts, Date.now()));
  const saidasHoje = saidas.filter(s => sameDayISO(s.ts, Date.now()));
  const totalDinheiro = atendHoje.filter(a => a.pagamento === 'Dinheiro').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalPix = atendHoje.filter(a => a.pagamento === 'Pix').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalCartao = atendHoje.filter(a => a.pagamento === 'Cartão').reduce((sum, a) => sum + Number(a.valor || 0), 0);
  const totalGeral = totalDinheiro + totalPix + totalCartao;
  const saidasDinheiro = saidasHoje.filter(s => s.pagamento === 'Dinheiro').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const saidasPix = saidasHoje.filter(s => s.pagamento === 'Pix').reduce((sum, s) => sum + Number(s.valor || 0), 0);
  const saldoCaixa = totalDinheiro - saidasDinheiro;
  const saldoPix = totalPix - saidasPix;
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(20, 20, canvas.width - 40, canvas.height - 40);
  ctx.strokeStyle = '#ff9500';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
  const logoImg = new Image();
  await new Promise((resolve) => {
    logoImg.onload = resolve;
    logoImg.onerror = resolve;
    logoImg.src = LOGO_SRC;
  });
  if (logoImg.complete && logoImg.naturalHeight > 0) {
    ctx.drawImage(logoImg, 50, 40, 100, 60);
  }
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 28px Arial';
  ctx.fillText('Relatório Diário', 180, 75);
  ctx.font = '14px Arial';
  ctx.fillStyle = '#666666';
  ctx.fillText(new Date().toLocaleDateString('pt-BR'), 180, 100);
  let y = 150;
  const lineHeight = 28;
  ctx.fillStyle = '#ff9500';
  ctx.font = 'bold 16px Arial';
  ctx.fillText('RESUMO DO DIA', 50, y);
  y += lineHeight + 10;
  ctx.fillStyle = '#000000';
  ctx.font = '14px Arial';
  const items = [
    `Total de Atendimentos: ${atendHoje.length}`,
    `Total em Dinheiro: ${fmtMoney(totalDinheiro)}`,
    `Total em Pix: ${fmtMoney(totalPix)}`,
    `Total em Cartão: ${fmtMoney(totalCartao)}`,
    `Total Geral: ${fmtMoney(totalGeral)}`,
    ``,
    `Total de Saídas: ${fmtMoney(saidasDinheiro + saidasPix)}`,
    ``,
    `Saldo Dinheiro: ${fmtMoney(saldoCaixa)}`,
    `Saldo Pix: ${fmtMoney(saldoPix)}`,
    `Saldo Total: ${fmtMoney(saldoCaixa + saldoPix)}`
  ];
  items.forEach(item => {
    if (item === '') {
      y += 10;
    } else {
      ctx.fillText(item, 70, y);
      y += lineHeight;
    }
  });
  ctx.fillStyle = '#cccccc';
  ctx.fillRect(50, y + 10, canvas.width - 100, 1);
  y += 30;
  ctx.fillStyle = '#999999';
  ctx.font = '12px Arial';
  ctx.fillText('NorteImagem — Controle Financeiro', 50, canvas.height - 30);
  ctx.fillText(new Date().toLocaleTimeString('pt-BR'), canvas.width - 200, canvas.height - 30);
  return canvas;
}

// === Configurações ===
async function showConfiguracoes() {
  setNavActive('btn-config');
  renderScreen('Configurações', 'Gerenciar configurações do sistema', `
    <div class="card">
      <h3>Sobre o Sistema</h3>
      <p>NorteImagem — Controle Financeiro v1.0</p>
      <p>Sistema PWA para gerenciamento financeiro de clínica de radiologia odontológica.</p>
      <p style="font-size:12px;color:#999;">Desenvolvido com tecnologias web modernas. Funciona offline.</p>
    </div>

    <div class="card">
      <h3>Dados</h3>
      <div class="btn-row">
        <button class="btn-secondary" onclick="exportarDados()">Exportar Dados</button>
        <button class="btn-secondary" onclick="importarDados()">Importar Dados</button>
      </div>
    </div>
  `);
}

function exportarDados() {
  const dados = {
    pacientes,
    atendimentos,
    exames_config,
    saidas,

    exportado_em: new Date().toISOString()
  };
  const json = JSON.stringify(dados, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `norteImagem_backup_${todayKey(Date.now())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Dados exportados com sucesso');
}

function importarDados() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const dados = JSON.parse(event.target.result);
        if (!dados.pacientes || !dados.atendimentos || !dados.exames_config || !dados.saidas) {
          throw new Error('Arquivo JSON inválido ou estrutura incompleta');
        }
        pacientes = Array.isArray(dados.pacientes) ? dados.pacientes : [];
        atendimentos = Array.isArray(dados.atendimentos) ? dados.atendimentos : [];
        exames_config = Array.isArray(dados.exames_config) ? dados.exames_config : [...EXAMES_PADRAO];
        saidas = Array.isArray(dados.saidas) ? dados.saidas : [];
        salvarDados();
        toast('Dados importados com sucesso!');
        showHome();
      } catch (err) {
        toast('Erro ao importar: ' + err.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

// === Initialization ===
window.addEventListener('DOMContentLoaded', async () => {
  carregarDados();
  try {
    await openDb();
  } catch (e) {
    console.error('IndexedDB error:', e);
  }

  // Setup navigation
  byId('btn-atendimento').onclick = showAtendimento;
  byId('btn-pacientes').onclick = showPacientes;
  byId('btn-exames').onclick = showExames;
  byId('btn-saidas').onclick = showSaidas;
  byId('btn-caixa').onclick = showCaixa;
  byId('btn-relatorios').onclick = showRelatorios;
  byId('btn-config').onclick = showConfiguracoes;

  showHome();
  updateHomeStats();
});

// Update stats when page becomes visible
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    updateHomeStats();
  }
});
