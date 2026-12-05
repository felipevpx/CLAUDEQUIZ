import { containsBlockedTerm, normalizeNickname, validateNickname } from './nickname'

const ok = (v: string) => expect(validateNickname(v)).toEqual({ ok: true, value: v })
const bad = (v: string) => expect(validateNickname(v).ok).toBe(false)

describe('validateNickname', () => {
  it('aceita nicknames válidos', () => {
    ;['ana.dev', 'João_CC', 'mari-ops', 'dev felino', 'abc', 'a'.repeat(20), 'Zé 2026'].forEach(ok)
  })

  it('rejeita tamanho fora de 3 a 20', () => {
    bad('ab')
    bad('a'.repeat(21))
    bad('')
    bad('   ')
  })

  it('rejeita espaços nas pontas', () => {
    bad(' ana')
    bad('ana ')
  })

  it('rejeita emojis e caracteres fora da lista', () => {
    ;['emoji😀', 'semi;colon', 'a/b/c', 'tab\tx', 'ana×2', '<script>'].forEach(bad)
  })

  it('rejeita termos da blocklist, com acento, caixa e leet variados', () => {
    ;[
      'Porra',
      'P0RR4',
      'MérdA',
      'xFuCkx',
      'puta123',
      'pu7a',
      'dev_fdp',
      'Hitler88',
      'big ass',
    ].forEach(bad)
  })

  it('não bloqueia palavras comuns que contêm termos curtos', () => {
    ;[
      'computador',
      'Carolaine',
      'desviado',
      'Assis',
      'cuca',
      'Picasso',
      'Dickens',
      'nazare',
    ].forEach(ok)
  })
})

describe('normalizeNickname / containsBlockedTerm', () => {
  it('normaliza acento, caixa e leet', () => {
    expect(normalizeNickname('ÉÇ@$0')).toBe('ecaso')
  })
  it('detecta termo composto separado por pontuação', () => {
    expect(containsBlockedTerm('filho.da.puta')).toBe(true)
  })
})
