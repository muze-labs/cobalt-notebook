const element = id => document.getElementById(id)
const budget = element('budget')
const layout = element('layout')
const increase = element('increase')
const basis = element('basis')
const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0
})

function changeLayout() {
  element('proposal').className = layout.value
}

function estimate(percent, rule) {
  const hall = 1800000 * (100 + percent) / 100
  const walk = 420000
  const bases = { hall, both: hall + walk, none: 0 }
  const reserveBase = bases[rule]
  const reserve = reserveBase / 10
  return { hall, walk, reserveBase, reserve, total: hall + walk + reserve }
}

function showEstimate() {
  const valid = increase.validity.valid
  const result = estimate(increase.valueAsNumber, basis.value)
  const money = value => valid ? euros.format(value) : '—'
  for (const key of ['hall', 'walk', 'reserve', 'total']) {
    element(key).textContent = money(result[key])
  }
  element('amount').textContent = valid ? money(result.total) : 'Check input'
  element('hallRule').textContent = valid
    ? '€1,800,000 + ' + increase.valueAsNumber + '%' : ''
  element('reserveRule').textContent = valid && result.reserveBase
    ? '10% of ' + money(result.reserveBase) : ''
  const difference = result.total - 2500000
  const comparison = result.total - estimate(0, 'hall').total
  const position = difference > 0 ? 'over' : 'under'
  const change = comparison > 0 ? 'more' : 'less'
  const margin = difference
    ? money(Math.abs(difference)) + ' ' + position + ' the limit.'
    : 'Exactly at the limit.'
  element('verdict').textContent = valid
    ? margin + (comparison
      ? ' That’s ' + money(Math.abs(comparison)) + ' ' + change + ' than the original €2,400,000.'
      : ' Same total as the original proposal.')
    : 'Enter a whole percentage from 0 to 100.'
  const bar = budget.querySelector('.bar')
  bar.hidden = !valid
  if (valid) {
    bar.style.gridTemplateColumns =
      [result.hall, result.walk, result.reserve].map(cost => cost + 'fr').join(' ')
  }
}

const toggle = element('estimateToggle')

const reveal = element('reveal')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let frame
let returnPosition = 0

function finishReveal() {
  cancelAnimationFrame(frame)
  frame = null
  budget.hidden = budget.inert
  reveal.style.height = ''
}

function showBudget(open) {
  cancelAnimationFrame(frame)
  const startHeight = reveal.offsetHeight
  const startY = window.scrollY
  if (open && !frame) {
    returnPosition = startY
  }

  toggle.setAttribute('aria-expanded', String(open))
  element('hint').textContent = open
    ? 'Hide calculation ↑' : 'How is this calculated? ↓'
  budget.hidden = false
  budget.inert = !open
  reveal.style.height = ''
  const target = open ? element('question') : toggle
  target.focus({ preventScroll: true })

  const endHeight = open ? reveal.offsetHeight : 0
  const targetY = target.getBoundingClientRect().top + startY
  const endY = open
    ? targetY - 24
    : Math.max(targetY + toggle.offsetHeight + 24 - innerHeight,
        Math.min(returnPosition, targetY - 24))

  if (reducedMotion.matches) {
    finishReveal()
    window.scrollTo(0, endY)
    return
  }

  // Grow the page and move the viewport together. A separate smooth
  // scroll would stop at the old end of the document.
  const started = performance.now()
  const duration = open ? 580 : 420
  function move(now) {
    const t = Math.min(1, Math.max(0, (now - started) / duration))
    const progress = t * t * (3 - 2 * t)
    reveal.style.height = startHeight + (endHeight - startHeight) * progress + 'px'
    window.scrollTo(0, startY + (endY - startY) * progress)
    if (t < 1) {
      frame = requestAnimationFrame(move)
    }
    else {
      finishReveal()
    }
  }
  move(started)
}

function interruptReveal() {
  if (frame) {
    finishReveal()
  }
}

for (const event of ['wheel', 'touchstart', 'resize', 'keydown']) {
  window.addEventListener(event, interruptReveal, { passive: true, capture: true })
}
toggle.addEventListener('click', () => showBudget(budget.inert || budget.hidden))
element('closeBudget').addEventListener('click', () => showBudget(false))
budget.addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.target !== basis) {
    showBudget(false)
  }
})
budget.addEventListener('submit', event => event.preventDefault())
layout.addEventListener('change', changeLayout)
budget.addEventListener('input', showEstimate)
budget.addEventListener('reset', () => setTimeout(showEstimate, 0))
changeLayout()
showEstimate()
