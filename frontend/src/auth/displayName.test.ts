// displayName.ts testleri: Kullanıcılar ekranındaki görünen ad kutularının anında uyarıları (KU-15, KU-21, KU-11).
import { describe, expect, it } from 'vitest'
import { displayNameErrors } from './displayName'

const saved = { KOMISYON_BASKANI: 'Komisyon Başkanı', UYE_1: 'Üye 1', UYE_2: 'Üye 2', SEKRETER: 'Sekreter' }

describe('displayNameErrors', () => {
  it('kayıtlı adlarda hata yok', () => {
    expect(displayNameErrors(saved, saved)).toEqual({})
  })

  it('boş ya da sadece boşluk olan ad', () => {
    expect(displayNameErrors({ ...saved, UYE_2: '' }, saved)).toEqual({ UYE_2: 'Görünen ad girilmeli' })
    expect(displayNameErrors({ ...saved, UYE_2: '   ' }, saved)).toEqual({ UYE_2: 'Görünen ad girilmeli' })
  })

  it('200 karakteri geçen ad; baştaki ve sondaki boşluk sayılmaz', () => {
    expect(displayNameErrors({ ...saved, UYE_2: 'a'.repeat(201) }, saved)).toEqual({
      UYE_2: 'En fazla 200 karakter olabilir',
    })
    expect(displayNameErrors({ ...saved, UYE_2: `  ${'a'.repeat(200)}  ` }, saved)).toEqual({})
  })

  it('başka rolün adı: büyük-küçük harf ve fazla boşluk fark etmez; sadece değiştirilen satır işaretlenir', () => {
    expect(displayNameErrors({ ...saved, UYE_2: '  üye   1 ' }, saved)).toEqual({
      UYE_2: 'Bu ad başka bir rolde de var',
    })
    expect(displayNameErrors({ ...saved, UYE_2: 'SEKRETER' }, saved)).toEqual({ UYE_2: 'Bu ad başka bir rolde de var' })
  })

  it('iki satır aynı yeni ada değiştirilirse ikisi de işaretlenir', () => {
    const names = { ...saved, UYE_1: 'Dr. Deneme', UYE_2: 'dr. deneme' }
    expect(displayNameErrors(names, saved)).toEqual({
      UYE_1: 'Bu ad başka bir rolde de var',
      UYE_2: 'Bu ad başka bir rolde de var',
    })
  })
})
