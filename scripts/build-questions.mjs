// Gera src/data/questions.json a partir de scripts/questions-source.mjs.
import { writeFileSync } from 'node:fs'
import { toQuestions } from './questions-source.mjs'

const questions = toQuestions()
writeFileSync(
  new URL('../src/data/questions.json', import.meta.url),
  JSON.stringify(questions, null, 2) + '\n',
)
console.log(`src/data/questions.json: ${questions.length} perguntas`)
