// Diagram rendering, full-screen pan/zoom viewer, sortable tables, mobile nav.
(function () {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches
  if (window.mermaid) {
    mermaid.initialize({
      startOnLoad: false, theme: dark ? 'dark' : 'neutral', securityLevel: 'strict',
      flowchart: { useMaxWidth: true, htmlLabels: true, wrappingWidth: 180, nodeSpacing: 30, rankSpacing: 40 },
      sequence: { useMaxWidth: true }, fontSize: 14,
    })
    mermaid.run({ querySelector: '.mermaid' }).catch(e => console.warn('mermaid', e))
  }

  // ---- viewer ----
  const viewer = document.getElementById('viewer'), stage = viewer.querySelector('.vstage'), box = viewer.querySelector('.vcontent')
  let s = 1, x = 0, y = 0
  const apply = () => { box.style.transform = `translate(${x}px,${y}px) scale(${s})` }
  function fit() {
    const r = stage.getBoundingClientRect(), w = box.scrollWidth || 1, h = box.scrollHeight || 1
    s = Math.min(r.width / w, r.height / h) * 0.95; x = (r.width - w * s) / 2; y = (r.height - h * s) / 2; apply()
  }
  function open(fig) {
    const src = fig.querySelector('svg') || fig.querySelector('pre')
    if (!src) return
    box.innerHTML = ''
    const c = src.cloneNode(true)
    if (c.tagName.toLowerCase() === 'svg') {
      const vb = (c.getAttribute('viewBox') || '').split(/\s+/).map(Number)
      if (vb.length === 4) { c.setAttribute('width', vb[2]); c.setAttribute('height', vb[3]) }
      c.removeAttribute('style')
    } else c.style.maxHeight = 'none'
    box.appendChild(c); viewer.hidden = false; document.body.style.overflow = 'hidden'; requestAnimationFrame(fit)
  }
  function close() { viewer.hidden = true; box.innerHTML = ''; document.body.style.overflow = '' }
  document.addEventListener('click', e => {
    const b = e.target.closest('.expand'); if (b) { e.stopPropagation(); return open(document.getElementById(b.dataset.fig)) }
    const f = e.target.closest('figure.diagram'); if (f && !e.target.closest('a')) open(f)
  })
  document.getElementById('vclose').onclick = close
  document.getElementById('vfit').onclick = fit
  addEventListener('keydown', e => { if (viewer.hidden) return; if (e.key === 'Escape') close(); if (e.key === '0') fit() })
  stage.addEventListener('wheel', e => {
    e.preventDefault(); const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
    const k = Math.exp(-e.deltaY * 0.0015), ns = Math.min(8, Math.max(0.05, s * k))
    x = px - (px - x) * (ns / s); y = py - (py - y) * (ns / s); s = ns; apply()
  }, { passive: false })
  const pts = new Map(); let last = null
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); stage.classList.add('drag') })
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, e)
    if (pts.size === 1) { x += e.clientX - prev.clientX; y += e.clientY - prev.clientY; apply() }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (last) { const r = stage.getBoundingClientRect(), cx = (a.clientX + b.clientX) / 2 - r.left, cy = (a.clientY + b.clientY) / 2 - r.top, ns = Math.min(8, Math.max(0.05, s * d / last)); x = cx - (cx - x) * (ns / s); y = cy - (cy - y) * (ns / s); s = ns; apply() }
      last = d
    }
  })
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) last = null; if (!pts.size) stage.classList.remove('drag') }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up)

  // ---- sortable tables ----
  document.querySelectorAll('table.sortable').forEach(t => t.querySelectorAll('th').forEach((th, i) => th.addEventListener('click', () => {
    const tb = t.tBodies[0], asc = th.dataset.asc !== '1'; th.dataset.asc = asc ? '1' : '0'
    const val = r => { const c = r.cells[i]; const v = c.dataset.v; return v !== undefined ? parseFloat(v) : c.textContent.trim().toLowerCase() }
    ;[...tb.rows].sort((a, b) => { const p = val(a), q = val(b); return (p > q ? 1 : p < q ? -1 : 0) * (asc ? 1 : -1) }).forEach(r => tb.appendChild(r))
  })))

  // ---- wide-table cards/table toggle ----
  document.querySelectorAll('.wide-table').forEach(w => {
    const btn = w.querySelector('.wt-toggle'), cards = w.querySelector('.wt-cards'), tbl = w.querySelector('.wt-table')
    btn.addEventListener('click', () => {
      const showTable = w.dataset.view !== 'table'
      w.dataset.view = showTable ? 'table' : 'cards'; tbl.hidden = !showTable; cards.hidden = showTable
      btn.textContent = showTable ? 'Show as cards' : 'Show as table'
    })
  })

  // ---- mobile nav ----
  const nt = document.getElementById('navtoggle'); if (nt) nt.onclick = () => document.body.classList.toggle('navopen')
})()
