// studentInfo.ts testleri: TC Kimlik No'nun resmi algoritması (TC-01…13) ve kayıt tarihinin bugünden ileri olmaması.
import { describe, expect, it } from 'vitest'
import { fullNameError, registrationDateError, tcError, todayInTurkey } from './studentInfo'

describe('tcError', () => {
  it('kontrol haneleri tutan numarayı kabul eder', () => {
    expect(tcError('10000000146')).toBeNull()
    expect(tcError('11111111110')).toBeNull()
  })

  it('boş, kısa, uzun, harfli ve ilk hanesi 0 olanı ayrı mesajla reddeder', () => {
    expect(tcError('')).toBe('TC Kimlik No girilmeli')
    expect(tcError('1000000014')).toBe('11 hane olmalı (şu an 10)')
    expect(tcError('100000001460')).toBe('11 hane olmalı (şu an 12)')
    expect(tcError('1000000014a')).toBe('Sadece rakam girilmeli')
    expect(tcError('١٠٠٠٠٠٠٠١٤٦')).toBe('Sadece rakam girilmeli')
    expect(tcError('01234567890')).toBe('İlk hane 0 olamaz')
  })

  it('kontrol hanesi tutmayanı reddeder', () => {
    for (const bad of ['99999999999', '12345678901', '10000000147', '10000000156']) {
      expect(tcError(bad)).toBe('TC Kimlik No geçersiz: kontrol haneleri tutmuyor')
    }
  })
})

describe('registrationDateError', () => {
  it('bugün ve geçmiş kabul, yarın ve ileri tarih red; boş tarih uyarı vermez', () => {
    expect(registrationDateError('2026-11-29', '2026-11-29')).toBeNull()
    expect(registrationDateError('2026-09-15', '2026-11-29')).toBeNull()
    expect(registrationDateError('', '2026-11-29')).toBeNull()
    expect(registrationDateError('2026-11-30', '2026-11-29')).toBe('Kayıt tarihi bugünden ileri olamaz')
    expect(registrationDateError('2030-01-01', '2026-11-29')).toBe('Kayıt tarihi bugünden ileri olamaz')
  })

  it('bugün Türkiye saatine göredir (UTC 22:30 = Türkiye ertesi gün 01:30)', () => {
    expect(todayInTurkey(new Date('2026-11-20T22:30:00Z'))).toBe('2026-11-21')
    expect(todayInTurkey(new Date('2026-11-21T10:00:00Z'))).toBe('2026-11-21')
  })
})

describe('fullNameError', () => {
  it('boş ya da sadece boşluk olan adı reddeder, 200 karakter sınırı', () => {
    expect(fullNameError('Ayşe Yılmaz')).toBeNull()
    expect(fullNameError('   ')).toBe('Ad-soyad girilmeli')
    expect(fullNameError('a'.repeat(200))).toBeNull()
    expect(fullNameError('a'.repeat(201))).toBe('En fazla 200 karakter olabilir')
  })
})
