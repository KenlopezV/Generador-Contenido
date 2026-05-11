// ── ESTADO GLOBAL ──
let selectedTypes = new Set(['Post de Instagram']);
let selectedTone  = 'Profesional';

// ── ICONOS SVG POR TIPO ──
const TYPE_ICONS = {
  'Post de Instagram':
    `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>`,
  'Script para TikTok':
    `<svg viewBox="0 0 24 24"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>`,
  'Anuncio publicitario':
    `<svg viewBox="0 0 24 24"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>`,
  'Caption atractivo':
    `<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6"/></svg>`,
  'Email de marketing':
    `<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  'Mensaje de WhatsApp':
    `<svg viewBox="0 0 24 24"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/></svg>`,
  'Guion para Story o Reels':
    `<svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 22v-4h6v4M3 15h18"/></svg>`,
  'Bio de perfil (máx 150 caracteres)':
    `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`,
  '3 variaciones de llamada a acción':
    `<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`,
  'Pack de 20 hashtags relevantes':
    `<svg viewBox="0 0 24 24"><path d="M4 9h16M4 15h16M10 3l-2 18M16 3l-2 18"/></svg>`
};

// ── INICIALIZAR BOTONES DE TIPO ──
document.querySelectorAll('.type-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.type;
    if (selectedTypes.has(t)) {
      if (selectedTypes.size === 1) return; // al menos uno seleccionado
      selectedTypes.delete(t);
      btn.classList.remove('active');
    } else {
      selectedTypes.add(t);
      btn.classList.add('active');
    }
  });
});

// ── SELECCIONAR TONO ──
function setTone(btn) {
  document.querySelectorAll('.tone-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedTone = btn.textContent.trim();
}

// ── ESCAPAR HTML ──
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ── GENERAR CONTENIDO ──
async function generateContent() {
  const apiKey      = document.getElementById('apiKey').value.trim();
  const bizName     = document.getElementById('bizName').value.trim();
  const bizIndustry = document.getElementById('bizIndustry').value.trim();
  const bizProduct  = document.getElementById('bizProduct').value.trim();
  const bizGoal     = document.getElementById('bizGoal').value;
  const out         = document.getElementById('outputSection');

  // Validaciones
  if (!apiKey) {
    showError(out, '⚠️ Por favor ingresa tu API Key de Anthropic.');
    return;
  }
  if (!bizName || !bizProduct) {
    showError(out, '⚠️ Por favor ingresa el nombre del negocio y el producto/servicio.');
    return;
  }

  // Estado de carga
  const genBtn = document.getElementById('genBtn');
  genBtn.disabled = true;
  out.style.display = 'block';
  out.innerHTML = `
    <div class="loader">
      <div class="dots">
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
      </div>
      Generando contenido con IA, un momento...
    </div>`;

  const typesArr = Array.from(selectedTypes);

  const prompt = `Eres un experto en marketing digital y copywriting para negocios latinoamericanos.

Datos del negocio:
- Nombre: ${bizName}
- Industria: ${bizIndustry || 'no especificada'}
- Producto/servicio: ${bizProduct}
- Tono: ${selectedTone}
- Objetivo: ${bizGoal || 'general'}

Genera el siguiente contenido de marketing. Para cada tipo crea contenido creativo, auténtico y específico para este negocio. Usa emojis donde corresponda.

Tipos a generar: ${typesArr.join(', ')}

Responde ÚNICAMENTE con un objeto JSON válido, sin markdown ni backticks. Usa como claves exactamente los nombres de los tipos. Ejemplo:
{"Post de Instagram": "contenido aquí", "Script para TikTok": "contenido aquí"}`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Error HTTP ${res.status}`);
    }

    const data = await res.json();
    const raw  = (data.content || []).map(b => b.text || '').join('').trim();

    // Extraer JSON de la respuesta
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Respuesta inesperada de la IA');

    const parsed = JSON.parse(jsonMatch[0]);

    // Renderizar resultados
    renderOutput(out, typesArr, parsed);

  } catch (err) {
    showError(out, `❌ Error: ${esc(err.message)}`);
  }

  genBtn.disabled = false;
}

// ── RENDERIZAR RESULTADOS ──
function renderOutput(out, typesArr, parsed) {
  let html = `<p class="section-heading">✨ Contenido generado</p>`;

  typesArr.forEach(type => {
    const content = parsed[type] || '(sin contenido)';
    const icon    = TYPE_ICONS[type] || '';
    const safeId  = type.replace(/[^a-zA-Z0-9]/g, '_');

    html += `
      <div class="out-card">
        <div class="out-header">
          <div class="out-label">${icon} ${esc(type)}</div>
          <button class="copy-btn" id="cb_${safeId}" onclick="copyText('cb_${safeId}', 'ct_${safeId}')">
            <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            Copiar
          </button>
        </div>
        <div class="out-body" id="ct_${safeId}">${esc(content)}</div>
      </div>`;
  });

  out.innerHTML = html;
}

// ── COPIAR AL PORTAPAPELES ──
function copyText(btnId, targetId) {
  const el  = document.getElementById(targetId);
  const btn = document.getElementById(btnId);
  if (!el || !btn) return;

  navigator.clipboard.writeText(el.innerText).then(() => {
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 6L9 17l-5-5"/>
      </svg> Copiado`;
    btn.classList.add('copied');

    setTimeout(() => {
      btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg> Copiar`;
      btn.classList.remove('copied');
    }, 2000);
  });
}

// ── MOSTRAR ERROR ──
function showError(out, msg) {
  out.style.display = 'block';
  out.innerHTML = `<div class="error-box">${msg}</div>`;
}