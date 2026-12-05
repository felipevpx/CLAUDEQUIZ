// Gera docs/questions-review.md a partir de src/data/questions.json (para revisão humana).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const LEVELS = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' }
const CATEGORIES = {
  negocio: 'Negócio e conceitos',
  'uso-basico': 'Uso básico',
  avancado: 'Recursos avançados',
  automacao: 'Automação e SDK',
}

const questions = JSON.parse(
  readFileSync(new URL('../src/data/questions.json', import.meta.url), 'utf8'),
)
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ')

const lines = [
  '# Revisão do banco de perguntas',
  '',
  '> Arquivo gerado por `npm run review:questions` a partir de `src/data/questions.json`. Não edite à mão.',
  '>',
  '> Antes do deploy: confira cada afirmação no link da documentação. Marque a coluna "OK" ao revisar.',
  '',
  `Total: **${questions.length}** perguntas.`,
  '',
]

for (const [level, label] of Object.entries(LEVELS)) {
  const qs = questions.filter((q) => q.level === level)
  const trues = qs.filter((q) => q.answer).length
  lines.push(`## ${label} (${qs.length} perguntas, ${trues} V / ${qs.length - trues} F)`, '')
  lines.push('| ID | Categoria | Afirmação | Resposta | Explicação | Fonte | OK |')
  lines.push('|---|---|---|---|---|---|---|')
  for (const q of qs) {
    lines.push(
      `| ${q.id} | ${CATEGORIES[q.category]} | ${cell(q.statement)} | **${q.answer ? 'V' : 'F'}** | ${cell(q.explanation)} | [link](${q.sourceUrl}) | ☐ |`,
    )
  }
  lines.push('')
}

mkdirSync(new URL('../docs/', import.meta.url), { recursive: true })
writeFileSync(new URL('../docs/questions-review.md', import.meta.url), lines.join('\n'))
console.log(`docs/questions-review.md: ${questions.length} perguntas`)
