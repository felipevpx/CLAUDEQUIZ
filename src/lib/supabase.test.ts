describe('supabase: configuração', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('desabilita o ranking sem variáveis de ambiente', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    const { isLeaderboardEnabled, getSupabase } = await import('./supabase')
    expect(isLeaderboardEnabled()).toBe(false)
    await expect(getSupabase()).rejects.toThrow('leaderboard_disabled')
  })

  it('habilita o ranking com as variáveis e cria um único cliente', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key')
    const { isLeaderboardEnabled, getSupabase } = await import('./supabase')
    expect(isLeaderboardEnabled()).toBe(true)
    const [a, b] = await Promise.all([getSupabase(), getSupabase()])
    expect(a).toBe(b)
  })
})
