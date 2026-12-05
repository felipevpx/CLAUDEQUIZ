import {
  getBestScore,
  getNickname,
  getRecentIds,
  pushRecentIds,
  setNickname,
  updateBestScore,
} from './storage'

describe('storage', () => {
  it('recorde: grava só quando é maior', () => {
    expect(getBestScore()).toBe(0)
    expect(updateBestScore(900)).toBe(true)
    expect(updateBestScore(800)).toBe(false)
    expect(getBestScore()).toBe(900)
  })

  it('recentIds: mantém no máximo 20, os mais novos primeiro, sem duplicar', () => {
    pushRecentIds(Array.from({ length: 10 }, (_, i) => `a${i}`))
    pushRecentIds(Array.from({ length: 10 }, (_, i) => `b${i}`))
    pushRecentIds(['c0', 'b0'])
    const ids = getRecentIds()
    expect(ids).toHaveLength(20)
    expect(ids.slice(0, 2)).toEqual(['c0', 'b0'])
    expect(new Set(ids).size).toBe(20)
  })

  it('nickname', () => {
    expect(getNickname()).toBe('')
    setNickname('ana.dev')
    expect(getNickname()).toBe('ana.dev')
  })

  it('ignora dados corrompidos', () => {
    localStorage.setItem('ccquiz:recentIds', '{oops')
    localStorage.setItem('ccquiz:bestScore', 'abc')
    expect(getRecentIds()).toEqual([])
    expect(getBestScore()).toBe(0)
  })

  it('funciona quando o localStorage lança exceção', () => {
    const boom = () => {
      throw new Error('SecurityError')
    }
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(boom)
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(boom)
    expect(() => {
      updateBestScore(100)
      pushRecentIds(['x'])
      setNickname('ana')
    }).not.toThrow()
    expect(getBestScore()).toBe(0)
    expect(getRecentIds()).toEqual([])
    expect(getNickname()).toBe('')
    get.mockRestore()
    set.mockRestore()
  })
})
