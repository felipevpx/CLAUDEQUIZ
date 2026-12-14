import { resolveSiteUrl } from '../../vite.config'

describe('resolveSiteUrl (metatags Open Graph)', () => {
  it('usa VITE_SITE_URL sem barra no final', () => {
    expect(resolveSiteUrl({ VITE_SITE_URL: 'https://quiz.exemplo.com/' })).toBe(
      'https://quiz.exemplo.com',
    )
  })
  it('na Vercel, usa o domínio de produção', () => {
    expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'claudequiz.vercel.app' })).toBe(
      'https://claudequiz.vercel.app',
    )
  })
  it('VITE_SITE_URL tem prioridade sobre a Vercel', () => {
    expect(
      resolveSiteUrl({
        VITE_SITE_URL: 'https://a.com',
        VERCEL_PROJECT_PRODUCTION_URL: 'b.vercel.app',
      }),
    ).toBe('https://a.com')
  })
  it('sem variáveis, devolve vazio (caminhos relativos)', () => {
    expect(resolveSiteUrl({})).toBe('')
  })
})
